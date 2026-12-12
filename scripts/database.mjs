import postgres from "postgres";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { resolve4, resolve6 } from "node:dns/promises";

const env = process.env;
const url = new URL(env.SUPABASE_URL);
if (url.protocol !== "https:" || !/^\w{20}\.supabase\.co$/.test(url.hostname))
  throw Error("Use the staging Supabase project URL");
const ref = url.hostname.split(".")[0];
const direct = "db." + url.hostname;
const host = env.SUPABASE_POOLER_HOST || direct;
if (host !== direct && !/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(host))
  throw Error("Invalid pooler host");
const root = new URL("../supabase/migrations/", import.meta.url);
const files = (await readdir(root))
  .filter((name) => /^\d+_\w+\.sql$/.test(name))
  .sort();
const migrations = await Promise.all(
  files.map(async (name) => {
    const body = (await readFile(new URL(name, root), "utf8")).replaceAll(
      "\r\n",
      "\n",
    );
    return {
      name,
      body,
      hash: createHash("sha256").update(body).digest("hex"),
    };
  }),
);
console.log("Target", host, "Migrations", files.length);
const resolved = await Promise.allSettled([resolve4(host), resolve6(host)]);
console.log(
  "Database DNS",
  resolved.some((r) => r.status === "fulfilled") ? "resolved" : "unavailable",
);
if (!env.SUPABASE_DB_PASSWORD) {
  console.error("Database password is not configured. No changes applied.");
  process.exitCode = 2;
} else {
  const sql = postgres({
    host,
    port: 5432,
    username: host === direct ? "postgres" : "postgres." + ref,
    password: env.SUPABASE_DB_PASSWORD,
    database: "postgres",
    max: 1,
    ssl: {
      rejectUnauthorized: true,
      ca: env.SUPABASE_DB_CA_FILE
        ? await readFile(env.SUPABASE_DB_CA_FILE, "utf8")
        : undefined,
    },
    connect_timeout: 12,
    prepare: false,
  });
  try {
    const [status] =
      await sql`select to_regclass('auth.users') is not null as auth, to_regclass('public.bookings') is not null as bookings`;
    if (!status.auth) throw Error("Wrong target");
    console.log(
      "Supabase Auth schema found. Booking table exists:",
      status.bookings,
    );
    if (process.argv.includes("--apply")) {
      await sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(584112)`;
        await tx`create schema if not exists chefetry_internal`;
        await tx`create table if not exists chefetry_internal.migrations(name text primary key,hash text not null,applied_at timestamptz default now())`;
        for (const m of migrations) {
          const [prior] =
            await tx`select hash from chefetry_internal.migrations where name=${m.name}`;
          if (prior && prior.hash !== m.hash) throw Error("Drift");
          if (!prior) {
            await tx.unsafe(m.body).simple();
            await tx`insert into chefetry_internal.migrations(name,hash) values(${m.name},${m.hash})`;
          }
        }
      });
      console.log("Migration transaction committed");
    }
  } catch (error) {
    console.error(
      "Database operation failed. Check TLS, project access and migration history.",
      error.code || error.name,
    );
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

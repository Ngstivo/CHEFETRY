import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { minor, total, money } from "../app/pricing";
test("integer pricing", () => {
  assert.equal(minor("19,99"), 1999n);
  assert.equal(money(total(1999, true, 3, [101]), "PLN"), "60.98 PLN");
  assert.equal(total(100, false, 4, []), 100n);
  assert.throws(() => minor("2.004"));
});
test("booking, tenant boundaries, settlement, duplicate events and commission", async () => {
  const db = new PGlite();
  await db.exec(
    "create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;",
  );
  await db.exec(
    readFileSync("supabase/migrations/202612120001_market.sql", "utf8"),
  );
  const [owner, buyer, other, admin] = Array.from({ length: 4 }, () =>
    crypto.randomUUID(),
  );
  for (const u of [owner, buyer, other, admin])
    await db.query("insert into auth.users values($1)", [u]);
  const act = (
    u: string,
    op: string,
    target: string | null = null,
    p: object = {},
  ) => db.query("select act($1,$2,$3,$4)", [u, op, target, JSON.stringify(p)]);
  const one = async (sql: string) =>
    (await db.query<Record<string, string>>(sql)).rows[0];
  await db.query("insert into admins values($1)", [admin]);
  await act(owner, "apply", null, { name: "Fixture", city: "Test" });
  const r = (await one("select id from restaurants")).id;
  await assert.rejects(act(owner, "verify", r, { status: "approved" }));
  await act(admin, "verify", r, { status: "approved" });
  await act(owner, "publish", null, {
    title: "Test",
    category: "Birthdays",
    capacity: 6,
    price: 10000,
    currency: "PLN",
    per: "on",
    extras: [{ price: 200 }],
  });
  const e = (await one("select id from experiences")).id;
  const slot = { starts: "2040-01-01T18:00", duration: 120 };
  await act(owner, "slot", e, slot);
  await assert.rejects(act(owner, "slot", e, slot));
  const s = (await one("select id from slots")).id;
  const form = { address: "Test", guests: 2, selected: ["1"] };
  await act(buyer, "book", s, form);
  await assert.rejects(act(other, "book", s, form));
  const b = (await one("select id from bookings")).id;
  await db.exec("set app.uid='" + other + "';set role authenticated");
  assert.equal(await one("select * from bookings"), undefined);
  await assert.rejects(db.exec("select act(null,null,null,null)"));
  await db.exec("reset role");
  await assert.rejects(act(other, "quote", b, { price: 20000 }));
  await act(owner, "quote", b, { price: 20000, offer: "all" });
  await act(buyer, "accept", b, { amount: 20000, offer: "all" });
  await db.exec("update restaurants set account='test'");
  await act(buyer, "pay", b);
  const settle = () =>
    db.query("select settle('evt',$1,'paid','pi',20000,'pln')", [b]);
  await settle();
  await settle();
  await act(admin, "commission", null, { bps: 2000 });
  await act(owner, "prepare", b);
  await db.exec(
    "update slots set starts=now()-interval '3 hours',ends=now()-interval '1 hour'",
  );
  await act(owner, "start", b);
  await act(owner, "complete", b);
  await assert.rejects(act(owner, "complete", b));
  assert.equal(
    Number(
      (await one("select amount from ledger where kind='commission'")).amount,
    ),
    3000,
  );
  assert.equal(Number((await one("select count(*) as n from ledger")).n), 3);
  await db.close();
});

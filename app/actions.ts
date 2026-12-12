"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { database, ready, origin } from "./db";
import { checkout, connect, outflow } from "./stripe";
import { privileged } from "./db";
import { minor } from "./pricing";
const str = z.string().trim().min(1).max(4000),
  opt = z.string().max(2000).optional(),
  flag = z.literal("on").optional(),
  int = z.coerce.number().int().positive(),
  price = str.transform((x) => Number(minor(x)));
const rules = {
  apply: z.object({
    name: str,
    city: str,
    description: str,
    chef: opt,
    bio: opt,
    cuisine: str,
    business: str,
  }),
  profile: z.object({ name: str, phone: opt, preferences: opt, request: opt }),
  verify: z.object({
    status: z.enum([
      "approved",
      "rejected",
      "suspended",
      "under review",
      "additional information required",
    ]),
  }),
  commission: z.object({
    bps: z.coerce.number().int().min(0).max(10000),
    include: flag,
  }),
  category: z.object({ name: str, position: int, enabled: flag }),
  publish: z.object({
    title: str,
    category: str,
    menu: str,
    policy: str,
    capacity: int,
    price,
    currency: z.enum(["PLN", "EUR"]),
    per: flag,
    instant: flag,
    extras: z
      .string()
      .max(2000)
      .transform((t) =>
        t.trim()
          ? t
              .trim()
              .split("\n")
              .map((line) => {
                const [label, v] = line.split("|");
                return { label: str.parse(label), price: price.parse(v) };
              })
          : [],
      ),
  }),
  slot: z.object({ starts: str, duration: int }),
  book: z.object({
    guests: int,
    address: str,
    allergies: opt,
    diet: opt,
    custom: flag,
    selected: z.array(z.string().regex(/^\d+$/)),
  }),
  message: z.object({ body: str }),
  quote: z.object({ price, offer: str }),
  accept: z.object({ amount: z.string().regex(/^\d+$/), offer: str }),
  assign: z.object({ staff: z.uuid() }),
  review: z.object({ rating: int.max(5), body: str }),
  ...Object.fromEntries(
    [
      "save",
      "moderate",
      "toggle",
      "decline",
      "prepare",
      "start",
      "complete",
      "cancel",
    ].map((x) => [x, z.object({})]),
  ),
} as Record<string, z.ZodType>;
export async function submit(f: FormData) {
  const op = String(f.get("op")),
    v = String(f.get("view")),
    view = ["studio", "admin", "account", "staff"].includes(v) ? v : "account";
  if (op === "language") {
    (await cookies()).set("lang", f.get("lang") === "pl" ? "pl" : "en");
    redirect("/");
  }
  const authPage = view === "studio" ? "/?view=studio" : "/?view=login";
  if (!ready) redirect(authPage + "&notice=offline");
  let path = "/?view=" + view;
  try {
    const db = await database();
    if (["signup", "login", "reset"].includes(op)) {
      const email = z.email().parse(f.get("email")),
        password = String(f.get("password") || "");
      if (op === "signup" && password.length < 10) {
        path = authPage + "&notice=short";
      } else {
        const emailRedirectTo = origin + "/auth";
        const result =
          op === "reset"
            ? await db.auth.resetPasswordForEmail(email, {
                redirectTo: emailRedirectTo,
              })
            : op === "signup"
              ? await db.auth.signUp({
                  email,
                  password: z.string().min(10).parse(password),
                  options: { emailRedirectTo },
                })
              : await db.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        if (
          op === "reset" ||
          (op === "signup" &&
            !("session" in result.data && result.data.session))
        ) {
          const jar = await cookies();
          jar.set(
            "auth_destination",
            op === "signup" && view === "studio" ? "studio" : "account",
            {
              path: "/auth",
              httpOnly: true,
              sameSite: "lax",
              secure: origin.startsWith("https:"),
              maxAge: 86400,
            },
          );
          path = authPage + "&notice=email";
        }
      }
    } else if (op === "logout") {
      await db.auth.signOut();
      path = "/";
    } else {
      const {
        data: { user },
      } = await db.auth.getUser();
      if (!user) path = authPage;
      else if (op === "password") {
        if (
          (
            await db.auth.updateUser({
              password: z.string().min(10).parse(f.get("password")),
            })
          ).error
        )
          throw Error();
      } else if (op === "connect") path = await connect(user.id);
      else {
        const target = z
          .uuid()
          .nullable()
          .parse(f.get("target") || null);
        if ((op === "refund" || op === "transfer") && target)
          await outflow(
            user.id,
            target,
            op,
            op === "refund" ? price.parse(f.get("price")) : 0,
          );
        else if (op === "pay" && target) path = await checkout(user.id, target);
        else {
          if (!Object.hasOwn(rules, op)) throw Error();
          const p = rules[op].parse({
            ...Object.fromEntries(f),
            selected: f.getAll("selected"),
          });
          const { error } = await privileged().rpc("act", {
            u: user.id,
            op,
            target,
            p,
          });
          if (error) throw error;
        }
      }
    }
  } catch {
    const auth = ["login", "signup", "reset"].includes(op);
    path =
      (auth ? authPage : "/?view=" + view) +
      "&notice=" +
      (auth ? op : "failed");
  }
  redirect(path);
}

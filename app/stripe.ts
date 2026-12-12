import Stripe from "stripe";
import { origin, privileged } from "./db";
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_") || !process.env.STRIPE_WEBHOOK_SECRET)
    throw Error("Stripe sandbox unavailable");
  return new Stripe(key);
}
export async function connect(u: string) {
  const api = stripe(),
    db = privileged();
  const { data: r } = await db
    .from("restaurants")
    .select()
    .eq("owner", u)
    .eq("status", "approved")
    .single();
  if (!r) throw Error();
  const account =
    r.account ||
    (
      await api.accounts.create(
        {
          type: "express",
          country: "PL",
          capabilities: { transfers: { requested: true } },
        },
        { idempotencyKey: "onboard-" + r.id },
      )
    ).id;
  const { error } = await db
    .from("restaurants")
    .update({ account })
    .eq("id", r.id);
  if (error) throw error;
  return (
    await api.accountLinks.create({
      account,
      type: "account_onboarding",
      refresh_url: origin + "/?view=studio",
      return_url: origin + "/?view=studio",
    })
  ).url;
}
export async function checkout(u: string, id: string) {
  const api = stripe(),
    db = privileged();
  const { data: b } = await db
    .from("bookings")
    .select("*,restaurants(account)")
    .eq("customer", u)
    .eq("id", id)
    .single();
  if (
    !b?.restaurants.account ||
    !(await api.accounts.retrieve(b.restaurants.account)).payouts_enabled
  )
    throw Error();
  const attempt = b.state === "processing" ? b.attempt : crypto.randomUUID();
  if (b.state === "processing" && b.checkout_url) return b.checkout_url;
  const { error } =
    b.state === "processing"
      ? { error: null }
      : await db.rpc("act", { u, op: "pay", target: id, p: { attempt } });
  if (error) throw error;
  const session = await api.checkout.sessions.create(
    {
      mode: "payment",
      metadata: { booking: id, attempt },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: b.currency.toLowerCase(),
            unit_amount: b.amount,
            product_data: { name: b.terms.title },
          },
        },
      ],
      payment_intent_data: { transfer_group: id },
      success_url: origin + "/?view=account",
      cancel_url: origin + "/?view=account",
    },
    { idempotencyKey: attempt },
  );
  await db
    .from("bookings")
    .update({ checkout_url: session.url })
    .eq("id", id)
    .eq("attempt", attempt);
  return session.url!;
}
export async function outflow(
  u: string,
  target: string,
  operation: string,
  cents: number,
) {
  const api = stripe(),
    db = privileged();
  const { data: job, error } = await db.rpc("authorize_outflow", {
    u,
    target,
    operation,
    cents,
  });
  if (error) throw error;
  const { data: d } = await db
    .from("disbursements")
    .select("*,bookings(payment,restaurants(account))")
    .eq("id", job)
    .single();
  if (!d) throw Error();
  const args = { amount: d.amount, metadata: { job } },
    options = { idempotencyKey: job };
  if (operation === "refund") {
    await api.refunds.create(
      { ...args, payment_intent: d.bookings.payment },
      options,
    );
  } else {
    const intent = await api.paymentIntents.retrieve(d.bookings.payment);
    if (typeof intent.latest_charge !== "string") throw Error();
    await api.transfers.create(
      {
        ...args,
        currency: d.currency.toLowerCase(),
        destination: d.bookings.restaurants.account,
        source_transaction: intent.latest_charge,
        transfer_group: target,
      },
      options,
    );
  }
}

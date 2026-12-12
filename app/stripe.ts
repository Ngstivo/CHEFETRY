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
  const { error } = await db.rpc("act", { u, op: "pay", target: id, p: {} });
  if (error) throw error;
  const methods: Stripe.Checkout.SessionCreateParams.PaymentMethodType[] = [
    "card",
  ];
  if (process.env.STRIPE_P24 === "true") methods.push("p24");
  if (process.env.STRIPE_BLIK === "true" && b.currency === "PLN")
    methods.push("blik");
  const session = await api.checkout.sessions.create(
    {
      mode: "payment",
      metadata: { booking: id },
      payment_method_types: methods,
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
    { idempotencyKey: crypto.randomUUID() },
  );
  return session.url!;
}

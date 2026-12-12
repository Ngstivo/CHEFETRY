import { stripe } from "../stripe";
import { privileged } from "../db";
export async function POST(req: Request) {
  let event;
  try {
    event = stripe().webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return new Response(null, { status: 400 });
  }
  if (event.livemode) return new Response(null, { status: 400 });
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded" ||
    event.type === "checkout.session.async_payment_failed" ||
    event.type === "checkout.session.expired"
  ) {
    const s = event.data.object;
    if (
      s.metadata?.booking &&
      (s.payment_status === "paid" ||
        event.type.endsWith("failed") ||
        event.type.endsWith("expired"))
    ) {
      const { error } = await privileged().rpc("settle", {
        event_id: event.id,
        target: s.metadata.booking,
        kind: s.payment_status === "paid" ? "paid" : "failed",
        intent: s.payment_intent,
        cents: s.amount_total,
        iso: s.currency,
      });
      if (error) return new Response(null, { status: 500 });
    }
  }
  return Response.json({ received: true });
}

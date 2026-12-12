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
        attempt_id: s.metadata.attempt,
      });
      if (error) return new Response(null, { status: 500 });
    }
  }
  if (
    event.type === "transfer.created" ||
    event.type === "refund.created" ||
    event.type === "refund.updated"
  ) {
    const x = event.data.object;
    if (
      x.metadata?.job &&
      (x.object === "transfer" || x.status === "succeeded")
    ) {
      const { error } = await privileged().rpc("record_outflow", {
        job: x.metadata.job,
        reference: x.id,
        cents: x.amount,
        iso: x.currency,
        operation: x.object,
      });
      if (error) return new Response(null, { status: 500 });
    }
  }
  return Response.json({ received: true });
}

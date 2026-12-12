# Stripe sandbox only

Use a test secret and the signing secret for POST /webhook. Subscribe to checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired, refund.created, refund.updated and transfer.created. Enable cards and eligible Przelewy24 through [Stripe payment settings](https://docs.stripe.com/payments/payment-methods/dynamic-payment-methods). Check BLIK separately. Verify actual methods in a Polish sandbox Checkout session.

The owner opens Express onboarding from the studio. Checkout charges the platform. Signed events confirm a matching attempt, amount and currency. Completion books the fee and proceeds. Admin can request a separate transfer against the originating charge. A transfer is not confirmation of a bank payout. Admin can approve a full or partial refund on a pre-service cancellation request. The current model permits one outflow per booking.

Before live development obtain Stripe approval for Connect, separate charges and transfers, timing, KYC, cross-border restrictions, liability, fees and refund handling. No live keys are accepted. Dispute handling, reversals, failure recovery, reconciliation and bank payout tracking are incomplete.

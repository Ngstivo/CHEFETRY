# Operations

GET /health probes the public category query. A 503 indicates missing configuration or database failure. Check project availability, migrations and environment scope. This probe does not test Stripe.

For a stuck payment, compare the booking ID, attempt and payment intent with the Stripe test dashboard. Check endpoint signatures, delivery history, receipts and ledger. Replay verified events only after resolving errors. Never confirm from the browser return URL. For a pending outflow, locate the disbursement ID in Stripe metadata and investigate before retrying. Do not send a second transfer or rewrite historical amounts. Escalate discrepancies to finance.

For a release incident restrict preview access, restore the previous build and assess database compatibility. Restore snapshots in isolation first. Record impact and timeline without secrets.

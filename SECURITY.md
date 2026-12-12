# Security model

Supabase Auth verifies sessions server-side. The service key is restricted to server modules. act receives an actor ID from getUser, never a client role. Only service_role may execute mutations. Public views project approved catalogue fields. Base table RLS separates customers, owners and administrators. Staff receive assignments without pricing via an explicit view. Views rely on their database owner and need review whenever fields change.

Do not collect real addresses, allergy details or verification documents during testing. The application lacks full abuse throttling, MFA enforcement, document intake, retention automation and an independent hosted RLS review. Rotate exposed keys through provider dashboards and redeploy affected environments. Never attach credentials or raw booking records to bug reports.

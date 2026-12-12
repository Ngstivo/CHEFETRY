# Environment variables

Set NEXT_PUBLIC_APP_URL to the exact origin without a trailing slash. This is the only public setting. Set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY server-side for the same isolated project. The service key bypasses RLS and must never reach browser code. Stripe sandbox actions require STRIPE_SECRET_KEY starting with sk_test_ and STRIPE_WEBHOOK_SECRET from the matching endpoint. Keep separate values per environment in ignored .env.local or Vercel settings. Never commit secrets.
Local migration tooling alone uses SUPABASE_DB_PASSWORD and the optional SUPABASE_POOLER_HOST. Keep these out of the web runtime.

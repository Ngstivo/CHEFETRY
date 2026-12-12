# Staging setup

1. Use a fresh non-production Supabase project. Review and apply supabase/migrations/202612120001_market.sql once in the SQL editor. Never apply the local test bootstrap to Supabase.
2. Enable email confirmation and allow exact callback URLs ending in /auth for localhost and the staging origin. Register test accounts. In the SQL editor insert a trusted operator's auth.users UUID into public.admins(id). Use a separate account to apply as a restaurant.
3. Set the server variables in .env.local. Verify /health and register an application. Approve it as the separate operator. Publish a menu and create an open slot.
4. Import this repository into Vercel using Next.js, Node 24 and a protected preview environment. Use a stable staging URL and separate preview secrets. Set the origin and Stripe webhook as documented. Run npm run build before promoting.
5. Keep production disabled. A separate production database, tested backups, domain, monitoring, transactional email and approved payment configuration are outstanding. Promote only after the launch checklist passes.

## Command-line alternative to SQL editor

For a fresh staging project, set SUPABASE_URL and SUPABASE_DB_PASSWORD in ignored .env.local. Use Node 24. Run `npm run db:check` for connectivity, then `npm run db:migrate` to apply the SQL files in one transaction. Run db:check again and verify the booking table exists. Choose either this migration runner or the SQL editor for initial provisioning. Do not mix migration histories. The runner records SHA-256 hashes and refuses altered migrations.

Direct database access may need IPv6. If unavailable, copy the session pooler hostname from Supabase Connect into SUPABASE_POOLER_HOST. The script derives the scoped username and uses port 5432. For a private certificate chain, use SUPABASE_DB_CA_FILE with the trusted Supabase root certificate file before starting Node. Keep certificate verification enabled. Never put the DB password in Vercel or Git. API keys can be supplied later.


# Database

Supabase Postgres stores auth-linked profiles, admins, restaurants, categories, experiences, slots, favourites, bookings, messages, reviews, settings, receipts, events, ledger and disbursements. Public views are directory, listings, openings and feedback. assignments limits staff access. SQL functions use a fixed search path and restricted grants.

act locks the restaurant for slot creation and the target slot for reservations. A partial unique index rejects competing active bookings. Subsequent transitions lock bookings and write events. settle deduplicates webhook IDs and ledger references. authorize_outflow and record_outflow separate approval from provider confirmation. The ledger is an operational journal, not a fully reconciled general ledger. No automatic migration rollback exists. Snapshot before changes.

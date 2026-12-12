# CHEFETRY

Private dining marketplace for Poland. Closed development build. Keep all data synthetic.

Use Node 24, run `npm ci`, copy .env.example to .env.local, then run `npm run dev`. The public home page works without credentials. Account and directory features require Supabase. See [deployment](DEPLOYMENT.md), [testing](TESTING.md) and [launch status](LAUNCH_CHECKLIST.md).

The Next.js App Router entry is app/page.tsx. Query parameter view selects explore, experience, restaurant, account, studio, staff or admin. Forms call server actions. PostgreSQL handles authorization, reservations and money. The original generated food images illustrate categories only. No commercial listings are seeded.

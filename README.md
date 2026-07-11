# loom — handmade business finance

A premium dark-mode React/Vite workspace for handmade businesses. It combines simple finance tracking with a live product price studio so makers can price materials, time and margin with confidence.

## Included

- Responsive dashboard with animated KPI cards, performance chart, studio pulse and recent activity
- Income and expense capture with search, filters, duplicate/delete actions and payment methods
- Product library with grid/list controls and reusable product cards
- Live price studio with unlimited materials, labor controls, other costs, margin slider, price ladder, rounding and a profit simulator
- Reports with animated revenue/expense bars, expense mix donut, product profit chart and a live insight card
- All charts and metric cards derive from stored transactions/products, with empty states instead of fake chart values
- Dashboard and reports support All time, today, week, month, year, and custom date ranges
- Transaction timeline and settings workspace
- Dark premium UI with desktop sidebar, mobile drawer and native-feeling bottom navigation
- Local demo mode out of the box: no credentials required
- Supabase Auth gate (email/password, Google OAuth, persistent sessions, reset password) when env vars are configured
- Supabase SQL schema with user-scoped relationships and RLS policies for profiles, settings, categories, transactions, products, product materials, receipts and activity logs

## Run locally

```bash
npm install
npm run dev
```

`npm run dev` opens a local demo mode. Demo data is intentionally present so the interface is useful immediately, and is stored only in localStorage. It is never inserted into Supabase.

When Supabase env vars are present, demo mode is disabled automatically: the app starts with empty state, loads only the signed-in user's rows, and writes transaction/product changes to Supabase. Deleting a record removes the database row instead of allowing it to reappear from a demo fallback.

Production builds fail closed if Supabase variables are missing instead of showing demo records. This prevents accidentally deploying sample data as a real workspace.

## Connect Supabase

1. Use an existing Supabase project or create a new one.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL editor.
3. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. In Supabase Authentication → Providers, enable Email and Google. Set the site URL and redirect URL to your deployed Vercel URL.
5. Restart Vite. The app will show the production auth shell and a persistent Supabase session.

### Sharing a Supabase project with another app

Loom is namespaced to avoid collisions with existing tables. Its tables are prefixed with `loom_` (`loom_transactions`, `loom_products`, `loom_categories`, etc.) and its storage bucket is `loom_receipts`. It does not use or modify an existing `items` or `categories` table. Both apps can safely share Supabase Auth while RLS keeps each user's Loom data isolated.

Receipt images should be uploaded under the authenticated user's folder in the private `receipts` bucket, for example `${user.id}/${receiptId}.jpg`. The storage policies in the schema enforce that folder boundary.

## Deploy to Vercel

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Add the two `VITE_SUPABASE_*` environment variables in the Vercel project settings.

## Quality checks

```bash
npm run build
```

The build runs strict TypeScript before Vite production bundling.

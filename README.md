# Makhzanko (مخزنكو)

Inventory, sales and accounting for small and medium businesses, built for the Egyptian market. Arabic and English, RTL and LTR, light and dark.

**Live:** https://makhzanko.vercel.app (Arabic by default, English at `/en`)

![Makhzanko landing page](docs/screenshots/makhzanko-landing-en.png)

![Makhzanko landing page in Arabic](docs/screenshots/makhzanko-landing-ar.png)

![Sign in](docs/screenshots/makhzanko-login-ar.png)

## What it covers

- **Inventory:** products with barcodes, multiple warehouses, stock levels, stock audits.
- **Sales:** invoices, returns, customer statements, a sale built from the warehouse it ships from.
- **Finance:** purchases, expenses, debts, installments, payment methods, analytics.
- **Reports:** sales and stock reporting on the shop's own numbers.
- **People:** customers, suppliers, and staff accounts with three roles (OWNER, MANAGER, STAFF) enforced on the server, not just hidden in the sidebar.
- **Two languages:** every screen in Arabic or English, with the direction switched at the layout level.

## Stack

| Layer | What it is |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS, shadcn/ui on Radix primitives, recharts for charts, next-themes |
| Auth | NextAuth v5 (Credentials provider) in front of the API. The session is a JWT cookie; the API token travels inside it, never in the browser |
| Forms and money | react-hook-form + zod; `decimal.js` for every amount, so no float drift on prices or refunds |
| API | [makhzanko-api](https://github.com/Azmov7H/makhzanko-api), Rust (axum + sqlx) on PostgreSQL, with its own migrations and integration tests |

The frontend never talks to the database. It calls the Rust API and renders what comes back.

## Running it locally

The API has to be running first.

```bash
# 1. the API, in a sibling folder
git clone https://github.com/Azmov7H/makhzanko-api.git
cd makhzanko-api
# set DATABASE_URL in .env, then run the migrations and start it
cargo run            # listens on :8080
```

```bash
# 2. this repo
npm install
```

Create `.env.local` (there is no `.env.example` in the repo yet, these are the variables the code reads):

```bash
API_URL=http://localhost:8080            # server side, used by the NextAuth callback
NEXT_PUBLIC_API_URL=http://localhost:8080 # browser side, for data calls
NEXT_PUBLIC_SITE_URL=http://localhost:3000
AUTH_SECRET=any-long-random-string       # NextAuth v5 session secret
```

```bash
npm run dev          # http://localhost:3000
npm run build        # production build
npm test             # vitest
npm run lint         # eslint
```

## Tests and CI

`tests/` holds the invoice math (discounts, tax, proportional refunds on partial returns), run with Vitest. CI on every push to main and every pull request runs `tsc --noEmit`, `vitest run` and `next build`. The integration tests for the API itself live in the Rust repo.

## Structure

```
app/
  (auth)/              sign in, register, password reset
  dashboard/           inventory, sales-flow, finance, customers, suppliers, reports, users, settings
  api/                 route handlers that proxy to the Rust API
components/            UI primitives, layout, feature components
lib/                   api client, invoice math, formatting, permissions
messages/              ar.json and en.json
tests/                 vitest
types/                 shared types
```

`DESIGN_SYSTEM.md` documents the tokens and component rules the UI follows.

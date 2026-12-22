# Expense — private groups

Next.js App Router, Clerk authentication and PostgreSQL. Use Node 22 or 24 and npm ci.

## Setup

1. Configure Clerk sign-in and sign-up. Group membership is managed by PostgreSQL.
2. Set these variables in .env.local and in your host's environment.

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
DATABASE_URL=
```

3. Use a server-only PostgreSQL connection string with TLS. Rotate any previously public database credential and retire old deployments. Back up existing data first. With DATABASE_URL exported in the shell, run the following against a fresh database or a staging copy.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f schema.sql
npm test
npm run build
npm run dev
```

The schema initializes missing tables and applies additive changes. For an existing Neon database that already has the app schema, apply `migrations/paisa-expense-category.sql` with `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f migrations/paisa-expense-category.sql` before deploying the Paisa workspace update. Existing expenses use their original category labels. Drizzle tooling covers only the two legacy tables. For the expanded Paisa tool reviews, also apply `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f migrations/paisa-tool-reviews.sql` before deploying. This creates the short-lived review queue. Apply `migrations/paisa-budget-periods.sql` for custom Personal budget dates before deploying the period-budget upgrade.

## Existing accounts

Personal budgets now use Clerk user IDs. Email-based rows stay hidden until migrated. Verify each historical owner against trusted account records, including past email changes. Never assign records solely based on a current email. After backup, use a parameterized query in a transaction per verified mapping and confirm the affected IDs before committing.

```sql
UPDATE budgets SET "createdBy" = $1 WHERE "createdBy" = $2 AND id = ANY($3::int[]) RETURNING id;
```

Bind the verified Clerk ID, former email and verified budget IDs. Expenses remain linked by budget ID. Keep unmatched rows for manual review.

## Acceptance check

Open /dashboard/groups. Create Family and Friends with different members. In Family, generate a one-use invite, send it privately and have a second account join with a unique nickname. Only the creator can issue codes and remove members. Codes expire after 24 hours or when replaced. Anyone with the code can join and see all prior group history.

Share a small expense as each account. Refresh to see updates from other devices. Verify member and overall INR totals, then check that Friends has no Family entries. Only the author can delete a shared entry. Removing a member leaves their previous entries in the group. Personal records stay private. Sharing records spending only and creates no debts.

Run npm test for disposable PGlite tests. Browser sign-in and live connectivity require Clerk and PostgreSQL. The company approvals version remains on saas-foundation. Use a separate database for each deployment.

## Spending assistant

The local intent classifier runs on the server by default. It uses personal spending aggregates for the chart period and all-time budget limits. The assistant_usage table stores a daily request count per Clerk user, reset at midnight IST. The app role requires SELECT, INSERT and UPDATE on this table.

Set GEMINI_API_KEY as a sensitive Production variable for optional generic Gemini tips. npm run build generates bilingual tips from a fixed prompt. No questions or account data are passed to Gemini. The local assistant selects relevant tips and answers using personal totals. Without the key or on API errors the build uses local answers only. Use an unbilled free-tier project to avoid paid usage.

Chat with Gemini uses the browser Prompt API on devices with Gemini Nano. It includes the current chart totals, up to 50 entries, lifetime budgets and four previous exchanges. Closing the dialog clears history. Unsupported devices offer a reviewed clipboard summary for manual use in the Gemini app.

### Website QR sign-in

Apply `migrations/website-qr-links.sql` before deploying the website QR sign-in flow. The website database role needs SELECT, INSERT, UPDATE and DELETE on `website_qr_links`. An already-connected Expense Android app can scan the QR on the website sign-in page and approve after comparing the displayed number. Password and Google sign-in remain available. QR sign-in opens the phone account's ordinary Clerk web session, so both clients continue to use the existing shared ledger.

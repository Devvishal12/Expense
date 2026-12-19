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

schema.sql initializes missing tables. It does not alter existing columns. Drizzle tooling covers only the two legacy tables.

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

Optional generative summaries require a funded or credit-enabled Vercel AI Gateway account and runtime OIDC. Set NEXT_PUBLIC_EXPENSE_CLOUD_AI=enabled and redeploy to enable these requests and the corresponding UI notice. This switch contains no credentials. Questions and anonymized category totals are sent to Google via Vercel. Free text can still contain personal information. No ledger writes are exposed to the model.

# Expense — team approvals

Next.js App Router, Clerk Organizations and PostgreSQL. Use Node 22 or 24 and npm ci.

## Setup

1. Enable Organizations and verified email in Clerk. Allow organization creation for team owners. Use the default org:admin and org:member roles. Configure the invitation redirect for your deployed domain and test it with a separate account.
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

Open /dashboard/team. Create a team and invite a member from the organization menu. Submit an INR expense as the member. Refresh as admin, reject with a reason, then approve a second claim. Refresh as member to check both outcomes. Switch teams to check separation. Admin claims require a second admin. Decisions are final and store reviewer ID and time. Personal data stays under /dashboard and /dashboard/budgets.

Automated tests use disposable PGlite. Live Clerk invitations, database connectivity and browser sessions require a configured deployment. No receipt storage, payouts or subscription billing are included.

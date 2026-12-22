CREATE TABLE IF NOT EXISTS budgets (
 id serial PRIMARY KEY, name varchar NOT NULL, amount varchar NOT NULL,
 "Icon" varchar, "createdBy" varchar NOT NULL
);
CREATE TABLE IF NOT EXISTS expenses (
 id serial PRIMARY KEY, name varchar NOT NULL, amount numeric NOT NULL DEFAULT 0,
 "budgetId" integer REFERENCES budgets(id), "createdAt" varchar NOT NULL
);
CREATE TABLE IF NOT EXISTS circles (
 id serial PRIMARY KEY, title varchar(60) NOT NULL, owner_id text NOT NULL,
 invite uuid UNIQUE, expires timestamptz
);
CREATE TABLE IF NOT EXISTS circle_members (
 circle_id integer REFERENCES circles(id), member_id text, nickname varchar(40) NOT NULL,
 PRIMARY KEY(circle_id,member_id), UNIQUE(circle_id,nickname)
);
CREATE TABLE IF NOT EXISTS shared_expenses (
 id serial PRIMARY KEY, circle_id integer NOT NULL REFERENCES circles(id),
 author text NOT NULL, nickname varchar(40) NOT NULL, purpose varchar(100) NOT NULL,
 amount numeric(12,2) NOT NULL CHECK(amount>0), posted timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shared_feed ON shared_expenses(circle_id,posted DESC);

ALTER TABLE shared_expenses ADD COLUMN IF NOT EXISTS source_expense_id integer
 REFERENCES expenses(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS shared_once ON shared_expenses(source_expense_id,circle_id);

CREATE TABLE IF NOT EXISTS invoice_links (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL,
  issued timestamptz NOT NULL DEFAULT now(),
  expires timestamptz NOT NULL DEFAULT now() + interval '7 days',
  entries jsonb NOT NULL CHECK (jsonb_array_length(entries)>0)
);
CREATE INDEX IF NOT EXISTS invoice_owner ON invoice_links(owner_id,expires);

CREATE TABLE IF NOT EXISTS assistant_usage (
  owner_id text PRIMARY KEY,
  usage_day date NOT NULL,
  requests integer NOT NULL
);
ALTER TABLE circle_members ADD COLUMN IF NOT EXISTS city varchar(60);

CREATE TABLE IF NOT EXISTS mobile_ledgers (
 owner_id text PRIMARY KEY, version bigint NOT NULL DEFAULT 0, data jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS mobile_access (
 digest text PRIMARY KEY, owner_id text NOT NULL, sid text NOT NULL,
 pairing boolean NOT NULL, expires timestamptz NOT NULL, checked timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mobile_expiry ON mobile_access(expires);

CREATE TABLE IF NOT EXISTS website_paisa (
 owner_id text PRIMARY KEY,
 payload jsonb NOT NULL DEFAULT '{"notes":[],"limits":{},"imported":[]}',
 revision bigint NOT NULL DEFAULT 0
);

-- Optional structured review metadata. Existing manual entries stay unchanged.
ALTER TABLE shared_expenses ADD COLUMN IF NOT EXISTS review jsonb;

-- Each deletion has a separate review token. Removal or source deletion clears it.
CREATE TABLE IF NOT EXISTS group_expense_undo (
 circle_id integer NOT NULL, author text NOT NULL,
 token uuid NOT NULL DEFAULT gen_random_uuid(), removed_at timestamptz NOT NULL DEFAULT now(),
 expense_id integer NOT NULL, nickname varchar(40) NOT NULL, purpose varchar(100) NOT NULL,
 amount numeric(12,2) NOT NULL, posted timestamptz NOT NULL, review jsonb,
 source_expense_id integer REFERENCES expenses(id) ON DELETE CASCADE,
 PRIMARY KEY(token),
 FOREIGN KEY(circle_id,author) REFERENCES circle_members(circle_id,member_id) ON DELETE CASCADE
);

-- Preserve existing undo rows when upgrading from one row per group.
DO $history$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='group_expense_undo'::regclass
            AND conname='group_expense_undo_pkey' AND array_length(conkey,1)=2) THEN
  ALTER TABLE group_expense_undo DROP CONSTRAINT group_expense_undo_pkey,
   ADD PRIMARY KEY(token);
 END IF;
END
$history$;
CREATE INDEX IF NOT EXISTS undo_author_time ON group_expense_undo(author,removed_at DESC);
CREATE INDEX IF NOT EXISTS undo_expiry ON group_expense_undo(removed_at);

CREATE TABLE IF NOT EXISTS personal_expense_undo (
 token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id text NOT NULL, expense_id integer NOT NULL,
 budget_id integer NOT NULL, budget_name text NOT NULL,
 purpose text NOT NULL, amount numeric NOT NULL, created_at text NOT NULL,
 removed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS personal_undo_owner_time ON personal_expense_undo(owner_id,removed_at DESC);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paisa_category text;
ALTER TABLE shared_expenses ADD COLUMN IF NOT EXISTS paisa_category text;
ALTER TABLE personal_expense_undo ADD COLUMN IF NOT EXISTS paisa_category text;
ALTER TABLE group_expense_undo ADD COLUMN IF NOT EXISTS paisa_category text;
CREATE TABLE IF NOT EXISTS paisa_tool_reviews (
 token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id text NOT NULL,
 tool text NOT NULL,
 payload jsonb NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes')
);
CREATE INDEX IF NOT EXISTS paisa_tool_reviews_expiry ON paisa_tool_reviews(expires_at);
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS end_date date;
CREATE TABLE IF NOT EXISTS website_qr_links (
 id uuid PRIMARY KEY,
 browser_digest text NOT NULL,
 match_code text NOT NULL,
 expires timestamptz NOT NULL,
 owner_id text,
 phone_sid text,
 phone_digest text,
 redeemed_at timestamptz
);
CREATE INDEX IF NOT EXISTS website_qr_links_expiry ON website_qr_links(expires);

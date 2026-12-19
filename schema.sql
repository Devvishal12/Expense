CREATE TABLE IF NOT EXISTS budgets (
 id serial PRIMARY KEY, name varchar NOT NULL, amount varchar NOT NULL,
 "Icon" varchar, "createdBy" varchar NOT NULL
);
CREATE TABLE IF NOT EXISTS expenses (
 id serial PRIMARY KEY, name varchar NOT NULL, amount numeric NOT NULL DEFAULT 0,
 "budgetId" integer REFERENCES budgets(id), "createdAt" varchar NOT NULL
);
CREATE TABLE IF NOT EXISTS claims (
 id serial PRIMARY KEY, org text NOT NULL, author text NOT NULL, email text NOT NULL,
 purpose varchar(100) NOT NULL, amount numeric(12,2) NOT NULL CHECK(amount>0),
 submitted timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewer text CHECK(reviewer<>author), decided timestamptz, note varchar(300),
 CHECK ((status='pending' AND reviewer IS NULL AND decided IS NULL)
 OR (status<>'pending' AND reviewer IS NOT NULL AND decided IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS claims_by_org ON claims(org,submitted DESC);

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

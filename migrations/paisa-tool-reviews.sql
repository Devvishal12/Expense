CREATE TABLE IF NOT EXISTS paisa_tool_reviews (
 token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id text NOT NULL,
 tool text NOT NULL,
 payload jsonb NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes')
);
CREATE INDEX IF NOT EXISTS paisa_tool_reviews_expiry ON paisa_tool_reviews(expires_at);

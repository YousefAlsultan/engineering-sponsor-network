-- Discovery URLs can identify a useful source without identifying a sponsor company.
CREATE TABLE IF NOT EXISTS sve_source_leads(
 id TEXT PRIMARY KEY,
 source_url TEXT NOT NULL UNIQUE,
 source_title TEXT NOT NULL,
 snippet TEXT NOT NULL CHECK(length(snippet)<=1000),
 query_id TEXT REFERENCES sve_queries(id),
 reason TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','dismissed','converted')),
 opportunity_id TEXT REFERENCES sponsorship_opportunities(id),
 created_at TEXT NOT NULL,
 reviewed_by TEXT,
 reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS sve_source_lead_queue ON sve_source_leads(status,created_at);

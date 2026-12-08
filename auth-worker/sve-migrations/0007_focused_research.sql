CREATE TABLE IF NOT EXISTS sve_search_cache (
 query_key TEXT PRIMARY KEY,
 query TEXT NOT NULL,
 results_json TEXT NOT NULL CHECK(json_valid(results_json)),
 expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sve_search_cache_expiry ON sve_search_cache(expires_at);
CREATE TABLE IF NOT EXISTS sve_source_failures (
 source_url TEXT PRIMARY KEY,
 kind TEXT NOT NULL,
 retry INTEGER NOT NULL CHECK(retry IN(0,1)),
 blocked_until TEXT NOT NULL
);

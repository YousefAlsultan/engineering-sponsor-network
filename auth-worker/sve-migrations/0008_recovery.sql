CREATE TABLE IF NOT EXISTS sve_recovery (
 id INTEGER PRIMARY KEY CHECK(id=1),status TEXT NOT NULL DEFAULT 'prepared',started_at TEXT NOT NULL,baseline_credits REAL NOT NULL,budget REAL NOT NULL DEFAULT 50 CHECK(budget BETWEEN 0 AND 50),candidate_ids TEXT NOT NULL CHECK(json_valid(candidate_ids)),diagnostic TEXT,next_action TEXT NOT NULL DEFAULT 'Complete First Five',updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sve_research_plans (
 opportunity_id TEXT PRIMARY KEY REFERENCES sponsorship_opportunities(id),facts TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(facts)),missing TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(missing)),status TEXT NOT NULL DEFAULT 'researching',priority REAL NOT NULL DEFAULT 0,next_action TEXT,updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sve_research_queries (
 opportunity_id TEXT NOT NULL REFERENCES sponsorship_opportunities(id),purpose TEXT NOT NULL,query_key TEXT NOT NULL,query TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(opportunity_id,purpose,query_key)
);
CREATE TABLE IF NOT EXISTS sve_ai_usage(day TEXT PRIMARY KEY,reserved_neurons INTEGER NOT NULL DEFAULT 0,calls INTEGER NOT NULL DEFAULT 0,input_tokens INTEGER NOT NULL DEFAULT 0,output_tokens INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sve_ai_cache(content_key TEXT PRIMARY KEY,result_json TEXT NOT NULL CHECK(json_valid(result_json)),created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sve_extraction_cache(source_url TEXT PRIMARY KEY,content TEXT NOT NULL,retrieved_at TEXT NOT NULL,expires_at TEXT NOT NULL);
ALTER TABLE sve_search_requests ADD COLUMN operation TEXT NOT NULL DEFAULT 'search';
CREATE INDEX IF NOT EXISTS sve_requests_job ON sve_search_requests(job_id,created_at);
CREATE TABLE IF NOT EXISTS sve_research_sources(opportunity_id TEXT NOT NULL REFERENCES sponsorship_opportunities(id),source_url TEXT NOT NULL,priority INTEGER NOT NULL DEFAULT 0,attempted_at TEXT,PRIMARY KEY(opportunity_id,source_url));

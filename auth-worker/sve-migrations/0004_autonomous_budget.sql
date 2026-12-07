-- Conservative account-wide reconciliation; no API credentials are stored here.
CREATE TABLE IF NOT EXISTS sve_provider_budget (
 month TEXT PRIMARY KEY,
 provider_used INTEGER NOT NULL CHECK(provider_used>=0),
 internal_at_sync INTEGER NOT NULL CHECK(internal_at_sync>=0),
 free_limit INTEGER NOT NULL CHECK(free_limit BETWEEN 0 AND 1000),
 checked_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sve_research_state (
 opportunity_id TEXT PRIMARY KEY REFERENCES sponsorship_opportunities(id),
 rounds INTEGER NOT NULL DEFAULT 0,
 next_attempt TEXT NOT NULL,
 last_query TEXT,
 last_attempt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sve_scheduler_health (
 id INTEGER PRIMARY KEY CHECK(id=1),
 last_started TEXT NOT NULL,
 last_completed TEXT
);

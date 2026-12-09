-- Bounded published-directory pass; does not change the regular 14-day schedule.
CREATE TABLE IF NOT EXISTS sve_priority_pass (
 id INTEGER PRIMARY KEY CHECK(id=1),
 started_at TEXT NOT NULL,
 deadline TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN('running','completed','deadline')),
 targets TEXT NOT NULL CHECK(json_valid(targets)),
 completed_at TEXT,
 summary TEXT CHECK(summary IS NULL OR json_valid(summary))
);

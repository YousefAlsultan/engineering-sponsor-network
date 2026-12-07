CREATE TABLE IF NOT EXISTS sve_report_email_schedule (
 id INTEGER PRIMARY KEY CHECK(id=1),
 next_due TEXT NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1))
);
CREATE TABLE IF NOT EXISTS sve_report_email_deliveries (
 slot TEXT PRIMARY KEY,
 status TEXT NOT NULL CHECK(status IN('sending','sent','empty','failed')),
 report_keys TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(report_keys)),
 report_count INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,
 sent_at TEXT,
 message_id TEXT
);

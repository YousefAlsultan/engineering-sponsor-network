CREATE TABLE IF NOT EXISTS sve_completed_reports (
 id TEXT PRIMARY KEY,
 opportunity_id TEXT NOT NULL REFERENCES sponsorship_opportunities(id),
 change_id TEXT,
 report_json TEXT NOT NULL CHECK(json_valid(report_json)),
 content_key TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'ready' CHECK(status IN('ready','accepted','rejected')),
 ready_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 decided_at TEXT
);
CREATE INDEX IF NOT EXISTS sve_completed_reports_ready ON sve_completed_reports(status,ready_at);
CREATE TABLE IF NOT EXISTS sve_notification_batches (
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN('reports','summary')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','leased','sent','retry','uncertain','failed','cancelled')),
 due_at TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 lease_token TEXT,
 lease_until TEXT,
 created_at TEXT NOT NULL,
 sent_at TEXT,
 message_id TEXT,
 error_code TEXT,
 summary_json TEXT CHECK(summary_json IS NULL OR json_valid(summary_json))
);
CREATE INDEX IF NOT EXISTS sve_notification_batch_due ON sve_notification_batches(status,due_at);
CREATE TABLE IF NOT EXISTS sve_notification_items (
 content_key TEXT PRIMARY KEY,
 report_id TEXT NOT NULL REFERENCES sve_completed_reports(id),
 batch_id TEXT NOT NULL REFERENCES sve_notification_batches(id),
 report_json TEXT NOT NULL CHECK(json_valid(report_json))
);
CREATE INDEX IF NOT EXISTS sve_notification_items_batch ON sve_notification_items(batch_id);
CREATE TABLE IF NOT EXISTS sve_notification_window (
 id INTEGER PRIMARY KEY CHECK(id=1),
 batch_id TEXT NOT NULL,
 due_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sve_delivery_config (
 id INTEGER PRIMARY KEY CHECK(id=1),
 backfill_completed INTEGER NOT NULL DEFAULT 0 CHECK(backfill_completed IN(0,1))
);
INSERT OR IGNORE INTO sve_delivery_config(id) VALUES(1);
CREATE TABLE IF NOT EXISTS sve_delivery_health (
 id INTEGER PRIMARY KEY CHECK(id=1),
 last_started TEXT NOT NULL,
 last_completed TEXT
);
CREATE TABLE IF NOT EXISTS sve_report_capture_queue (
 opportunity_id TEXT PRIMARY KEY REFERENCES sponsorship_opportunities(id),
 available_at TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0
);

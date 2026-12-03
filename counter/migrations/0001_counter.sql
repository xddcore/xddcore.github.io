CREATE TABLE counters (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  visits INTEGER NOT NULL DEFAULT 0 CHECK (visits >= 0),
  footprints INTEGER NOT NULL DEFAULT 0 CHECK (footprints >= 0)
);
INSERT INTO counters (id) VALUES (1);

CREATE TABLE browser_sessions (
  browser_hash TEXT PRIMARY KEY NOT NULL,
  last_visit_ms INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX sessions_by_last_visit ON browser_sessions (last_visit_ms);

CREATE TRIGGER count_first_visit AFTER INSERT ON browser_sessions
BEGIN
  UPDATE counters SET visits = visits + 1 WHERE id = 1;
END;

-- A returning browser starts a new visit after 30 minutes of inactivity.
CREATE TRIGGER count_return_visit AFTER UPDATE ON browser_sessions
WHEN NEW.last_visit_ms - OLD.last_visit_ms >= 1800000
BEGIN
  UPDATE counters SET visits = visits + 1 WHERE id = 1;
END;

CREATE TABLE daily_footprints (
  shanghai_day TEXT NOT NULL,
  browser_hash TEXT NOT NULL,
  ordinal INTEGER NOT NULL UNIQUE CHECK (ordinal > 0),
  PRIMARY KEY (shanghai_day, browser_hash)
) WITHOUT ROWID;

CREATE TRIGGER count_footprint AFTER INSERT ON daily_footprints
BEGIN
  UPDATE counters SET footprints = NEW.ordinal WHERE id = 1;
END;

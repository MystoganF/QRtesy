CREATE INDEX IF NOT EXISTS idx_events_starts_at
    ON events (starts_at DESC);

CREATE INDEX IF NOT EXISTS idx_events_status_ends_at_starts_at
    ON events (status, ends_at, starts_at ASC);

CREATE INDEX IF NOT EXISTS idx_registrations_event_id_status
    ON registrations (event_id, status);
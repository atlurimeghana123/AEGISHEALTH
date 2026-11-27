-- Back up the database before applying. This migration adds persistent retry,
-- lease, SMTP submission, and scheduled-run tracking for Phase 3.
ALTER TABLE doctor_daily_email_deliveries
    ADD COLUMN recipient_email VARCHAR(254) NULL,
    ADD COLUMN appointment_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN last_attempt_at DATETIME NULL,
    ADD COLUMN smtp_submission_status VARCHAR(30) NULL,
    ADD COLUMN message_id VARCHAR(998) NULL,
    ADD COLUMN lease_token VARCHAR(36) NULL,
    ADD COLUMN lease_expires_at DATETIME NULL,
    ADD COLUMN next_attempt_at DATETIME NULL;

UPDATE doctor_daily_email_deliveries
SET smtp_submission_status = CASE
        WHEN status = 'SENT' THEN 'ACCEPTED'
        WHEN status = 'FAILED' THEN 'FAILED'
        ELSE 'NOT_ATTEMPTED'
    END,
    last_attempt_at = COALESCE(last_attempt_at, updated_at),
    lease_expires_at = CASE
        WHEN status = 'PENDING' THEN created_at
        ELSE lease_expires_at
    END;

CREATE INDEX idx_daily_email_retry
    ON doctor_daily_email_deliveries (appointment_date, status, next_attempt_at);

CREATE INDEX idx_daily_email_lease
    ON doctor_daily_email_deliveries (appointment_date, status, lease_expires_at);

CREATE TABLE doctor_daily_email_runs (
    appointment_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    execution_source VARCHAR(20) NOT NULL,
    appointment_count INTEGER NOT NULL DEFAULT 0,
    doctor_count INTEGER NOT NULL DEFAULT 0,
    started_at DATETIME NOT NULL,
    completed_at DATETIME NULL,
    failure_reason VARCHAR(500) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (appointment_date)
);

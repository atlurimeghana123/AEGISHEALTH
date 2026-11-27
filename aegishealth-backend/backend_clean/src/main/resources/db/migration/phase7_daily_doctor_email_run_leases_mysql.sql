-- Apply after Phase 5 and Phase 6 to an existing MySQL database.
-- Back up the database first. This migration adds atomic run-level ownership;
-- delivery-level claims remain independently protected by their own lease.
ALTER TABLE doctor_daily_email_runs
    ADD COLUMN lease_token VARCHAR(36) NULL,
    ADD COLUMN lease_expires_at DATETIME NULL;

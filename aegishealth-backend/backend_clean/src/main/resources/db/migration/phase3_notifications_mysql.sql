-- Apply once to an existing MySQL database before deploying Phase 3.
-- Back up the database first. The new consent fields are opt-in and default off.

ALTER TABLE patients
    ADD COLUMN appointment_sms_consent TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN appointment_sms_consent_updated_at DATETIME NULL,
    ADD COLUMN appointment_voice_consent TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN appointment_voice_consent_updated_at DATETIME NULL,
    ADD COLUMN appointment_whatsapp_consent TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN appointment_whatsapp_consent_updated_at DATETIME NULL,
    ADD COLUMN hospital_announcement_consent TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN hospital_announcement_consent_updated_at DATETIME NULL;

ALTER TABLE notifications
    ADD COLUMN idempotency_key VARCHAR(160) NULL,
    ADD COLUMN provider_sid VARCHAR(80) NULL,
    ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN last_attempt_at DATETIME NULL,
    ADD COLUMN completed_at DATETIME NULL,
    ADD COLUMN simulated TINYINT(1) NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX uk_notifications_idempotency_key
    ON notifications (idempotency_key);

CREATE INDEX ix_notifications_provider_sid
    ON notifications (provider_sid);

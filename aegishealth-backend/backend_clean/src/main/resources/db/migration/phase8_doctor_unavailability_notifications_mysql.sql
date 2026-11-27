-- Back up the database before applying. This migration adds audit records
-- and outbox references for doctor unavailability events.
ALTER TABLE doctor_availability_rules
    ADD COLUMN unavailability_type VARCHAR(20) NULL;

CREATE TABLE doctor_unavailability_events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    availability_rule_id BIGINT NOT NULL,
    hospital_id VARCHAR(50) NOT NULL,
    doctor_id VARCHAR(100) NOT NULL,
    doctor_name VARCHAR(150) NOT NULL,
    reported_by_user_id BIGINT NOT NULL,
    unavailable_date DATE NOT NULL,
    start_date_time DATETIME NOT NULL,
    end_date_time DATETIME NOT NULL,
    full_day TINYINT(1) NOT NULL,
    unavailability_type VARCHAR(20) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    affected_appointment_count INTEGER NOT NULL DEFAULT 0,
    reported_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    INDEX idx_unavailability_hospital_doctor_date
        (hospital_id, doctor_id, unavailable_date)
);

ALTER TABLE notifications
    ADD COLUMN doctor_unavailability_event_id BIGINT NULL;

CREATE INDEX idx_notifications_unavailability_event
    ON notifications (doctor_unavailability_event_id);

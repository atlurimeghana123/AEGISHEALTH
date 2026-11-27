-- Apply once to an existing MySQL database before deploying Phase 5.
-- Back up the database first. Doctor email addresses are intentionally nullable
-- so existing profiles remain valid until a hospital administrator adds them.
-- Apply only after doctor_profiles exists and its hospital/doctor unique key
-- is present (as declared by the existing JPA schema).

ALTER TABLE doctor_profiles
    ADD COLUMN email VARCHAR(254) NULL,
    ADD CONSTRAINT uk_doctor_profile_email UNIQUE (email);

CREATE TABLE doctor_daily_email_deliveries (
    id BIGINT NOT NULL AUTO_INCREMENT,
    hospital_id VARCHAR(50) NOT NULL,
    doctor_id VARCHAR(100) NOT NULL,
    appointment_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    attempt_count INTEGER NOT NULL DEFAULT 1,
    failure_reason VARCHAR(500) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_doctor_daily_email_delivery
        UNIQUE (hospital_id, doctor_id, appointment_date),
    CONSTRAINT fk_daily_email_doctor_profile
        FOREIGN KEY (hospital_id, doctor_id)
        REFERENCES doctor_profiles (hospital_id, doctor_id)
);

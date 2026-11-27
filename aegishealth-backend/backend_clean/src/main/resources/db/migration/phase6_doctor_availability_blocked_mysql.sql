-- Manual, versioned schema migration. Back up the database before applying.
-- Preserves existing rule values and rows while enabling the Java BLOCKED rule.
-- Apply once to a schema whose current rule_type is
-- ENUM('WORKING_HOURS','OFF_DUTY','SURGERY').

ALTER TABLE doctor_availability_rules
    MODIFY COLUMN rule_type
        ENUM('WORKING_HOURS', 'OFF_DUTY', 'SURGERY', 'BLOCKED') NOT NULL;

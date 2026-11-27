package org.aegishealth.backend.dto;

import org.aegishealth.backend.entity.DoctorAvailabilityRule;
import org.aegishealth.backend.entity.DoctorUnavailabilityType;

import java.time.LocalDate;
import java.time.LocalTime;

public record DoctorAvailabilityRuleRequest(
        Long ruleId,
        String doctorName,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        DoctorAvailabilityRule.RuleType ruleType,
        Boolean active,
        Boolean fullDay,
        DoctorUnavailabilityType unavailabilityType,
        String reason
) {
    public DoctorAvailabilityRuleRequest(
            String doctorName,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime,
            DoctorAvailabilityRule.RuleType ruleType
    ) {
        this(null, doctorName, date, startTime, endTime, ruleType, null, false,
                ruleType == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        ? DoctorUnavailabilityType.PLANNED : null,
                ruleType == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        ? "Unavailability reported" : null);
    }

    public DoctorAvailabilityRuleRequest(
            Long ruleId,
            String doctorName,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime,
            DoctorAvailabilityRule.RuleType ruleType
    ) {
        this(ruleId, doctorName, date, startTime, endTime, ruleType, null, false,
                ruleType == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        ? DoctorUnavailabilityType.PLANNED : null,
                ruleType == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        ? "Unavailability reported" : null);
    }

    public DoctorAvailabilityRuleRequest(
            Long ruleId,
            String doctorName,
            LocalDate date,
            LocalTime startTime,
            LocalTime endTime,
            DoctorAvailabilityRule.RuleType ruleType,
            Boolean active
    ) {
        this(ruleId, doctorName, date, startTime, endTime, ruleType, active, false,
                ruleType == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        ? DoctorUnavailabilityType.PLANNED : null,
                ruleType == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        ? "Unavailability reported" : null);
    }
}

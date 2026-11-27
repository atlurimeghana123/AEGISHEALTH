package org.aegishealth.backend.dto;

import org.aegishealth.backend.entity.DoctorAvailabilityRule;
import org.aegishealth.backend.entity.DoctorUnavailabilityType;

import java.time.LocalDate;
import java.time.LocalTime;

public record DoctorAvailabilityRuleResponse(
        Long ruleId,
        String doctorName,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        DoctorAvailabilityRule.RuleType ruleType,
        boolean active,
        String notes,
        DoctorUnavailabilityType unavailabilityType
) {
}

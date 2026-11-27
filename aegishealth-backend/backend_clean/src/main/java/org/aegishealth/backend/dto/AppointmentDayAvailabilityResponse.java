package org.aegishealth.backend.dto;

import java.util.List;

public record AppointmentDayAvailabilityResponse(
        String date,
        String dayOfWeek,
        String dutyStatus,
        List<AvailabilityPeriod> workingPeriods,
        List<AvailabilityPeriod> unavailablePeriods,
        List<AppointmentSlot> slots
) {
    public record AvailabilityPeriod(
            String startTime,
            String endTime,
            String ruleType,
            String notes
    ) {
    }

    public record AppointmentSlot(String time, boolean available, String message) {
    }
}

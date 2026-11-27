package org.aegishealth.backend.dto;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

public record DoctorWeeklyScheduleResponse(
        String doctorName,
        boolean configured,
        List<WeeklyPeriod> periods
) {
    public record WeeklyPeriod(
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime
    ) {
    }
}

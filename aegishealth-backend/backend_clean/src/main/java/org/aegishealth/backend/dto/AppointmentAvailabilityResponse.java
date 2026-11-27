package org.aegishealth.backend.dto;

public record AppointmentAvailabilityResponse(
        boolean available,
        boolean patientConflict,
        boolean doctorConflict,
        String message
) {
}

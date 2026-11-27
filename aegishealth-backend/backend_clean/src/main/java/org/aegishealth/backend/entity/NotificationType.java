package org.aegishealth.backend.entity;

public enum NotificationType {
    // Sent immediately when the booking request is created
    BOOKING_RECEIVED,

    // Sent immediately after the event-driven orchestration decides the outcome
    APPOINTMENT_CONFIRMED,
    APPOINTMENT_PENDING,
    APPOINTMENT_REJECTED,
    APPOINTMENT_CANCELLED,

    // Sent by the scheduled reminder job ahead of the appointment time
    REMINDER_24H,
    REMINDER_12H,
    REMINDER_5H,

    // Sent immediately when a hospital/doctor issues a prescription
    PRESCRIPTION_ISSUED,

    // Sent immediately when a doctor becomes unavailable for a booked period
    DOCTOR_UNAVAILABLE
}

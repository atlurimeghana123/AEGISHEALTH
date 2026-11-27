package org.aegishealth.backend.entity;

public enum NotificationStatus {
    QUEUED,
    PROCESSING,

    // Successfully sent using SMTP; Twilio uses ACCEPTED and callbacks.
    SENT,

    // Accepted by the communications provider; delivery has not been confirmed
    ACCEPTED,

    DELIVERED,
    COMPLETED,
    NO_ANSWER,
    BUSY,

    // Recorded without contacting a provider (safe demo mode)
    SIMULATED,

    // Attempted but the provider rejected it or the network call failed
    FAILED,

    // Channel wasn't configured (blank credentials), so sending was skipped on purpose
    SKIPPED
}

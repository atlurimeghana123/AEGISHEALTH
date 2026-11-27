package org.aegishealth.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

/**
 * Appointment communication attempts are recorded here, one row per
 * channel and event. New message bodies are not persisted; API responses
 * mask recipient details and expose only delivery metadata.
 *
 * Stored in MySQL table: notifications
 */
@Entity
@Table(
        name = "notifications",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_notifications_idempotency_key",
                columnNames = "idempotency_key"
        )
)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The appointment this notification relates to (nullable for
    // non-appointment notifications in the future)
    @Column(name = "appointment_id")
    private Long appointmentId;

    @Column(name = "doctor_unavailability_event_id")
    private Long doctorUnavailabilityEventId;

    // The patient (app_users.id) this notification was sent to
    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationChannel channel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationType type;

    // Needed by queued provider delivery; never returned unmasked by APIs.
    @Column(length = 150)
    private String recipient;

    @Column(length = 200)
    private String subject;

    @Column(length = 2000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationStatus status;

    // Contains a sanitized delivery outcome, not raw provider response data.
    @Column(name = "failure_reason", length = 500)
    private String failureReason;

    @Column(name = "idempotency_key", length = 160)
    private String idempotencyKey;

    @Column(name = "provider_sid", length = 80)
    private String providerSid;

    @Column(name = "attempt_count", nullable = false, columnDefinition = "INTEGER DEFAULT 0")
    private int attemptCount;

    @Column(name = "last_attempt_at")
    private LocalDateTime lastAttemptAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "simulated", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private boolean simulated;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Notification() {
    }

    public Notification(Long appointmentId, Long patientId, NotificationChannel channel,
                         NotificationType type, String recipient, String subject,
                         String message, NotificationStatus status, String failureReason) {
        this.appointmentId = appointmentId;
        this.patientId = patientId;
        this.channel = channel;
        this.type = type;
        this.recipient = recipient;
        this.subject = subject;
        this.message = message;
        this.status = status;
        this.failureReason = failureReason;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public Long getDoctorUnavailabilityEventId() { return doctorUnavailabilityEventId; }
    public void setDoctorUnavailabilityEventId(Long doctorUnavailabilityEventId) {
        this.doctorUnavailabilityEventId = doctorUnavailabilityEventId;
    }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public NotificationChannel getChannel() { return channel; }
    public void setChannel(NotificationChannel channel) { this.channel = channel; }

    public NotificationType getType() { return type; }
    public void setType(NotificationType type) { this.type = type; }

    public String getRecipient() { return recipient; }
    public void setRecipient(String recipient) { this.recipient = recipient; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public NotificationStatus getStatus() { return status; }
    public void setStatus(NotificationStatus status) { this.status = status; }

    public String getFailureReason() { return failureReason; }
    public void setFailureReason(String failureReason) { this.failureReason = failureReason; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public String getProviderSid() { return providerSid; }
    public void setProviderSid(String providerSid) { this.providerSid = providerSid; }

    public int getAttemptCount() { return attemptCount; }
    public void setAttemptCount(int attemptCount) { this.attemptCount = attemptCount; }

    public LocalDateTime getLastAttemptAt() { return lastAttemptAt; }
    public void setLastAttemptAt(LocalDateTime lastAttemptAt) { this.lastAttemptAt = lastAttemptAt; }

    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }

    public boolean isSimulated() { return simulated; }
    public void setSimulated(boolean simulated) { this.simulated = simulated; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

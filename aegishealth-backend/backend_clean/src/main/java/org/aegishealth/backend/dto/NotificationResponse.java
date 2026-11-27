package org.aegishealth.backend.dto;

import org.aegishealth.backend.entity.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Long appointmentId,
        String channel,
        String type,
        String status,
        String recipient,
        int attemptCount,
        LocalDateTime createdAt,
        LocalDateTime lastAttemptAt,
        LocalDateTime completedAt,
        String failureReason,
        boolean simulated
) {
    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getAppointmentId(),
                notification.getChannel().name(),
                notification.getType().name(),
                notification.getStatus().name(),
                maskRecipient(notification.getRecipient()),
                notification.getAttemptCount(),
                notification.getCreatedAt(),
                notification.getLastAttemptAt(),
                notification.getCompletedAt(),
                notification.getFailureReason(),
                notification.isSimulated()
        );
    }

    private static String maskRecipient(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        int at = value.indexOf('@');
        if (at > 0) {
            return value.charAt(0) + "***" + value.substring(at);
        }
        String digits = value.replaceAll("\\D", "");
        if (digits.length() < 4) {
            return "***";
        }
        return "***" + digits.substring(digits.length() - 4);
    }
}

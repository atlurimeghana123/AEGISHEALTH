package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.NotificationType;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

/**
 * Runs on a fixed interval (default every 5 minutes, see
 * aegis.reminders.check-interval-ms) and looks for CONFIRMED
 * appointments entering the 24h / 12h / 5h reminder windows.
 *
 * For appointments in a reminder window it asks NotificationService
 * to add channel-specific entries to the persistent, idempotent outbox:
 *   - 24h before: SMS + WhatsApp + voice call
 *   - 12h before: SMS + WhatsApp + voice call
 *   -  5h before: SMS only
 */
@Component
public class AppointmentReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(AppointmentReminderScheduler.class);

    private final AppointmentRepository appointmentRepository;
    private final NotificationService notificationService;

    @Value("${aegis.reminders.enabled:true}")
    private boolean enabled;

    // How wide a net to cast around each exact milestone (in minutes),
    // to comfortably cover the gap between scheduler runs.
    @Value("${aegis.reminders.window-minutes:10}")
    private int windowMinutes;

    @Value("${aegis.appointments.time-zone:Asia/Kolkata}")
    private String appointmentTimeZone;

    public AppointmentReminderScheduler(
            AppointmentRepository appointmentRepository,
            NotificationService notificationService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelayString = "${aegis.reminders.check-interval-ms:300000}")
    public void checkReminders() {
        if (!enabled) {
            return;
        }

        LocalDateTime now = LocalDateTime.now(ZoneId.of(appointmentTimeZone));

        processWindow(now, 24, NotificationType.REMINDER_24H, "24 hours");
        processWindow(now, 12, NotificationType.REMINDER_12H, "12 hours");
        processWindow(now, 5, NotificationType.REMINDER_5H, "5 hours");
    }

    private void processWindow(LocalDateTime now, int hoursBefore, NotificationType type, String label) {
        LocalDateTime target = now.plusHours(hoursBefore);
        LocalDateTime windowStart = target.minusMinutes(windowMinutes);
        LocalDateTime windowEnd = target.plusMinutes(windowMinutes);

        List<Appointment> candidates = appointmentRepository
                .findByStatusAndAppointmentDateTimeBetween(
                        AppointmentStatus.CONFIRMED,
                        windowStart,
                        windowEnd
                );

        for (Appointment appointment : candidates) {
            log.info("Queueing {} reminder for appointment {}", type, appointment.getId());
            notificationService.sendReminder(appointment, type, label);
        }
    }
}

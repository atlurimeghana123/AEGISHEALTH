package org.aegishealth.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class NotificationOutboxScheduler {

    private final NotificationService notificationService;

    @Value("${aegis.notifications.dispatch-enabled:true}")
    private boolean dispatchEnabled;

    public NotificationOutboxScheduler(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelayString = "${aegis.notifications.dispatch-interval-ms:5000}")
    public void processOutbox() {
        if (!dispatchEnabled) {
            return;
        }
        notificationService.requeueRetries();
        notificationService.dispatchQueuedNotifications();
    }
}

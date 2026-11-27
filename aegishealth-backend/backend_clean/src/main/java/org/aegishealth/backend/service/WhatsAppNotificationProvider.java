package org.aegishealth.backend.service;

public interface WhatsAppNotificationProvider {
    boolean isConfigured();

    String sendWhatsApp(String toE164, String body) throws Exception;
}

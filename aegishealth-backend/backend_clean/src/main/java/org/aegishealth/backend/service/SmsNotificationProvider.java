package org.aegishealth.backend.service;

public interface SmsNotificationProvider {
    boolean isConfigured();

    String sendSms(String toE164, String body) throws Exception;
}

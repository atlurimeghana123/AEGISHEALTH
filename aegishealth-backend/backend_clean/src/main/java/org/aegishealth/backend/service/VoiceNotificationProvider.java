package org.aegishealth.backend.service;

public interface VoiceNotificationProvider {
    boolean isConfigured();

    String makeVoiceCall(String toE164, String spokenMessage) throws Exception;
}

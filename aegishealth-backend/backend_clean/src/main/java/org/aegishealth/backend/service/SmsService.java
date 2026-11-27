package org.aegishealth.backend.service;

import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.aegishealth.backend.config.TwilioConfig;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;

/**
 * Sends plain SMS via Twilio. "to" and the configured from-number
 * must be in E.164 format, e.g. +919876543210.
 */
@Service
public class SmsService implements SmsNotificationProvider {

    private final TwilioConfig twilioConfig;

    @Value("${aegis.twilio.sms-from:}")
    private String fromNumber;

    @Value("${aegis.twilio.callback-base-url:}")
    private String callbackBaseUrl;

    public SmsService(TwilioConfig twilioConfig) {
        this.twilioConfig = twilioConfig;
    }

    public boolean isConfigured() {
        return twilioConfig.isConfigured() && fromNumber != null && !fromNumber.isBlank();
    }

    /**
     * Returns the Twilio message SID on success. Throws on failure -
     * callers are responsible for catching this and logging it.
     */
    public String sendSms(String toE164, String body) throws Exception {
        var creator = Message.creator(
                new PhoneNumber(toE164),
                new PhoneNumber(fromNumber),
                body
        );
        if (callbackBaseUrl != null && !callbackBaseUrl.isBlank()) {
            creator.setStatusCallback(URI.create(callbackBaseUrl + "/api/notifications/webhooks/twilio/sms"));
        }
        Message message = creator.create();
        return message.getSid();
    }
}

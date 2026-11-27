package org.aegishealth.backend.service;

import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import org.aegishealth.backend.config.TwilioConfig;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;

/**
 * Sends WhatsApp messages via Twilio's WhatsApp API. Both numbers must
 * be prefixed with "whatsapp:", e.g. whatsapp:+14155238886 (Twilio's
 * sandbox number while testing) and whatsapp:+919876543210 for the patient.
 * The patient's phone number must have joined your Twilio WhatsApp
 * sandbox (or you're on a fully approved WhatsApp Business sender)
 * before Twilio will deliver to it.
 */
@Service
public class WhatsAppService implements WhatsAppNotificationProvider {

    private final TwilioConfig twilioConfig;

    @Value("${aegis.twilio.whatsapp-from:}")
    private String fromNumber; // e.g. whatsapp:+14155238886

    @Value("${aegis.twilio.callback-base-url:}")
    private String callbackBaseUrl;

    public WhatsAppService(TwilioConfig twilioConfig) {
        this.twilioConfig = twilioConfig;
    }

    public boolean isConfigured() {
        return twilioConfig.isConfigured() && fromNumber != null && !fromNumber.isBlank();
    }

    /**
     * toE164 should be a plain E.164 number, e.g. +919876543210;
     * this method adds the "whatsapp:" prefix for you.
     */
    public String sendWhatsApp(String toE164, String body) throws Exception {
        var creator = Message.creator(
                new PhoneNumber("whatsapp:" + toE164),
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

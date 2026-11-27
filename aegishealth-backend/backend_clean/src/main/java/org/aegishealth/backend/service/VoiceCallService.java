package org.aegishealth.backend.service;

import com.twilio.rest.api.v2010.account.Call;
import com.twilio.type.PhoneNumber;
import com.twilio.type.Twiml;
import org.aegishealth.backend.config.TwilioConfig;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;

/**
 * Places an automated voice call via Twilio that reads out the reminder
 * text using text-to-speech (TwiML <Say>). No separate webhook/TwiML
 * Bin is needed - the TwiML is generated inline here.
 */
@Service
public class VoiceCallService implements VoiceNotificationProvider {

    private final TwilioConfig twilioConfig;

    @Value("${aegis.twilio.voice-from:}")
    private String fromNumber;

    @Value("${aegis.twilio.callback-base-url:}")
    private String callbackBaseUrl;

    public VoiceCallService(TwilioConfig twilioConfig) {
        this.twilioConfig = twilioConfig;
    }

    public boolean isConfigured() {
        return twilioConfig.isConfigured() && fromNumber != null && !fromNumber.isBlank();
    }

    /**
     * Returns the Twilio call SID on success. Throws on failure -
     * callers are responsible for catching this and logging it.
     */
    public String makeVoiceCall(String toE164, String spokenMessage) throws Exception {
        String escaped = spokenMessage
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;");

        String twiml = "<Response><Say voice=\"alice\">" + escaped + "</Say></Response>";

        var creator = Call.creator(
                new PhoneNumber(toE164),
                new PhoneNumber(fromNumber),
                new Twiml(twiml)
        );
        if (callbackBaseUrl != null && !callbackBaseUrl.isBlank()) {
            creator.setStatusCallback(URI.create(callbackBaseUrl + "/api/notifications/webhooks/twilio/voice"));
            creator.setStatusCallbackMethod(com.twilio.http.HttpMethod.POST);
            creator.setStatusCallbackEvent(java.util.List.of("initiated", "ringing", "answered", "completed"));
        }
        Call call = creator.create();

        return call.getSid();
    }
}

package org.aegishealth.backend.config;

import com.twilio.Twilio;
import com.twilio.security.RequestValidator;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import java.util.Map;

/**
 * Initializes the Twilio SDK once at application startup, using whatever
 * account-sid / auth-token are set in application.properties.
 *
 * If they're left blank (the default), Twilio.init() is simply never called -
 * SmsService / WhatsAppService / VoiceCallService detect this and skip sending
 * (logging a SKIPPED notification) instead of crashing.
 */
@Configuration
public class TwilioConfig {

	private static final Logger log = LoggerFactory.getLogger(TwilioConfig.class);

	@Value("${aegis.twilio.account-sid:}")
	private String accountSid;

	@Value("${aegis.twilio.auth-token:}")
	private String authToken;

	@Value("${aegis.twilio.callback-base-url:}")
	private String callbackBaseUrl;

	@PostConstruct
	public void init() {
		if (isConfigured()) {
			Twilio.init(accountSid, authToken);
			log.info("Twilio SDK initialized - SMS/WhatsApp/Voice reminders are active.");
		} else {
			log.warn("Twilio account-sid / auth-token not set. SMS, WhatsApp and voice-call "
					+ "reminders will be skipped and logged as SKIPPED until you fill them in "
					+ "under aegis.twilio.* in application.properties.");
		}
	}

	public boolean isConfigured() {
		return accountSid != null && !accountSid.isBlank() && authToken != null && !authToken.isBlank();
	}

	public boolean isValidSignature(String path, Map<String, String> parameters, String signature) {
		if (!isConfigured() || callbackBaseUrl == null || callbackBaseUrl.isBlank() || signature == null
				|| signature.isBlank()) {
			return false;
		}
		String url = callbackBaseUrl.replaceAll("/+$", "") + path;
		return new RequestValidator(authToken).validate(url, parameters, signature);
	}
}

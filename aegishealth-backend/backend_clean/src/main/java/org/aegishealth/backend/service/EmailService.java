package org.aegishealth.backend.service;

import jakarta.mail.internet.MimeMessage;
import jakarta.mail.MessagingException;
import jakarta.mail.SendFailedException;
import jakarta.mail.internet.AddressException;
import org.aegishealth.backend.exception.EmailDeliveryException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailParseException;
import org.springframework.mail.MailPreparationException;
import org.springframework.core.env.Environment;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Set;

/**
 * Sends SMTP notifications and patient signup verification emails through Brevo's API.
 *
 * If real SMTP configuration hasn't been filled in yet, this deliberately does NOT
 * attempt a real connection - Gmail (and most providers) reject bad
 * credentials with a slow, ugly AuthenticationFailedException every time,
 * which is unnecessary noise during development.
 *
 * Instead it returns LOGGED_ONLY without writing the email content or
 * recipient to application logs. Once credentials are configured, sending
 * switches on automatically.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final String BREVO_EMAIL_API_URL = "https://api.brevo.com/v3/smtp/email";
    private static final String BREVO_API_KEY_ENV = "BREVO_API_KEY";

    // These values in spring.mail.username mean "not really configured yet".
    private static final Set<String> PLACEHOLDER_USERNAMES = Set.of(
            "",
            "your-gmail-address@gmail.com"
    );

    private final JavaMailSender mailSender;
    private final RestClient restClient;
    private final Environment environment;

    @Value("${spring.mail.username:}")
    private String configuredUsername;

    @Value("${spring.mail.password:}")
    private String configuredPassword;

    @Value("${aegis.notifications.from-email:no-reply@aegishealth.org}")
    private String fromEmail;

    @Value("${aegis.notifications.from-name:AegisHealth}")
    private String fromName;

    @Value("${aegis.signup-email.brevo-api-key:${BREVO_API_KEY:}}")
    private String brevoApiKey;

    @Value("${aegis.signup-email.from-email:${FROM_EMAIL:}}")
    private String signupFromEmail;

    @Autowired
    public EmailService(
            JavaMailSender mailSender,
            RestClient.Builder restClientBuilder,
            Environment environment
    ) {
        this.mailSender = mailSender;
        this.restClient = restClientBuilder.build();
        this.environment = environment;
    }

    public EmailService(JavaMailSender mailSender, RestClient.Builder restClientBuilder) {
        this(mailSender, restClientBuilder, new StandardEnvironment());
    }

    public EmailService(JavaMailSender mailSender) {
        this(mailSender, RestClient.builder());
    }

    public enum EmailOutcome {
        // JavaMailSender.send returned successfully; inbox receipt is not verified.
        SENT,
        LOGGED_ONLY
    }

    public record EmailResult(EmailOutcome outcome, String messageId) {
    }

    public boolean isConfigured() {
        return configuredUsername != null
                && !configuredUsername.isBlank()
                && !PLACEHOLDER_USERNAMES.contains(configuredUsername.trim())
                && configuredPassword != null
                && !configuredPassword.isBlank()
                && fromEmail != null
                && !fromEmail.isBlank();
    }

    /**
     * Sends an HTML email if real credentials are configured; otherwise logs
     * it and returns LOGGED_ONLY. Throws only for genuine send failures once
     * configuration IS complete (bad recipient, network issue, etc.) -
     * callers (NotificationService) are responsible for catching that and
     * recording it as FAILED instead of letting it break the caller's flow.
     */
    public EmailOutcome sendHtmlEmail(String to, String subject, String htmlBody) throws Exception {
        return sendHtmlEmailWithResult(to, subject, htmlBody).outcome();
    }

    public EmailResult sendHtmlEmailWithResult(String to, String subject, String htmlBody) throws Exception {
        if (!isConfigured()) {
            log.error(
                    "Email delivery is disabled: set SMTP_USERNAME, SMTP_PASSWORD, and SMTP_FROM_EMAIL in the backend environment"
            );
            return new EmailResult(EmailOutcome.LOGGED_ONLY, null);
        }

        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(fromEmail, fromName);
        helper.setTo(to);
        helper.setSubject(subject);
        helper.setText(htmlBody, true);
        mailSender.send(message);
        String messageId;
        try {
            messageId = message.getMessageID();
        } catch (MessagingException exception) {
            messageId = null;
        }
        log.info(
                "SMTP submission accepted; messageId={} (mailbox delivery is not verified)",
                messageId == null ? "unavailable" : messageId
        );
        return new EmailResult(EmailOutcome.SENT, messageId);
    }

    public void sendSignupVerificationEmail(String to, String subject, String htmlBody) {
        if (brevoApiKey == null || brevoApiKey.isBlank()) {
            if (environment.getProperty(BREVO_API_KEY_ENV) == null) {
                log.error("Signup email was not sent: BREVO_API_KEY is missing");
            } else {
                log.error("Signup email was not sent: BREVO_API_KEY is blank");
            }
            throw new EmailDeliveryException("Signup email delivery is not configured");
        }
        if (signupFromEmail == null || signupFromEmail.isBlank()) {
            log.error("Signup email was not sent: FROM_EMAIL is not configured");
            throw new EmailDeliveryException("Signup email delivery is not configured");
        }

        BrevoEmailRequest request = new BrevoEmailRequest(
                new BrevoSender(fromName, signupFromEmail),
                List.of(new BrevoRecipient(to)),
                subject,
                htmlBody
        );

        try {
            HttpStatusCode status = restClient.post()
                    .uri(BREVO_EMAIL_API_URL)
                    .header("api-key", brevoApiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .toBodilessEntity()
                    .getStatusCode();
            if (!status.is2xxSuccessful()) {
                logBrevoRejection(status.value());
                throw new EmailDeliveryException("Signup email delivery failed");
            }
            log.info("Brevo accepted signup email request (HTTP {})", status.value());
        } catch (RestClientResponseException exception) {
            logBrevoRejection(exception.getStatusCode().value());
            throw new EmailDeliveryException("Signup email delivery failed");
        } catch (RestClientException exception) {
            log.error(
                    "Brevo signup email request failed before acceptance ({})",
                    exception.getClass().getSimpleName()
            );
            throw new EmailDeliveryException("Signup email delivery failed");
        }
    }

    private void logBrevoRejection(int statusCode) {
        if (statusCode == 401) {
            log.error(
                    "Brevo rejected signup email request (HTTP 401); BREVO_API_KEY is present but was not accepted. "
                            + "Verify it is a current Brevo API key for this account, not an SMTP credential."
            );
        } else {
            log.error("Brevo rejected signup email request (HTTP {})", statusCode);
        }
    }

    public boolean isPermanentFailure(Exception exception) {
        Throwable cause = exception;
        while (cause != null) {
            if (cause instanceof MailAuthenticationException
                    || cause instanceof MailParseException
                    || cause instanceof MailPreparationException
                    || cause instanceof AddressException
                    || cause instanceof SendFailedException
                    || cause instanceof IllegalArgumentException) {
                return true;
            }
            cause = cause.getCause();
        }
        return false;
    }

    private record BrevoEmailRequest(
            BrevoSender sender,
            List<BrevoRecipient> to,
            String subject,
            String htmlContent
    ) {
    }

    private record BrevoSender(String name, String email) {
    }

    private record BrevoRecipient(String email) {
    }
}

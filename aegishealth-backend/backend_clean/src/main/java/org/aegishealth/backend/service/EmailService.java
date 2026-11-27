package org.aegishealth.backend.service;

import jakarta.mail.internet.MimeMessage;
import jakarta.mail.MessagingException;
import jakarta.mail.SendFailedException;
import jakarta.mail.internet.AddressException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.MailParseException;
import org.springframework.mail.MailPreparationException;
import org.springframework.stereotype.Service;

import java.util.Set;

/**
 * Thin wrapper around Spring's JavaMailSender, configured via spring.mail.*
 * in application.properties.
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

    // These values in spring.mail.username mean "not really configured yet".
    private static final Set<String> PLACEHOLDER_USERNAMES = Set.of(
            "",
            "your-gmail-address@gmail.com"
    );

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String configuredUsername;

    @Value("${spring.mail.password:}")
    private String configuredPassword;

    @Value("${aegis.notifications.from-email:no-reply@aegishealth.org}")
    private String fromEmail;

    @Value("${aegis.notifications.from-name:AegisHealth}")
    private String fromName;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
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
}

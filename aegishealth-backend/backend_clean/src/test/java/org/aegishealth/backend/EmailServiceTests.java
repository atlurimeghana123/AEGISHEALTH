package org.aegishealth.backend;

import org.aegishealth.backend.service.EmailService;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class EmailServiceTests {

    @Test
    void emailSendingRequiresBothSmtpUsernameAndPassword() {
        EmailService emailService = new EmailService(mock(JavaMailSender.class));
        ReflectionTestUtils.setField(emailService, "configuredUsername", "mailer@example.com");
        ReflectionTestUtils.setField(emailService, "configuredPassword", "");

        assertFalse(emailService.isConfigured());

        ReflectionTestUtils.setField(emailService, "configuredPassword", "smtp-secret");
        ReflectionTestUtils.setField(emailService, "fromEmail", "verified@example.test");

        assertTrue(emailService.isConfigured());
    }

    @Test
    void blankSmtpUsernameIsNotConfiguredEvenWhenPasswordExists() {
        EmailService emailService = new EmailService(mock(JavaMailSender.class));
        ReflectionTestUtils.setField(emailService, "configuredUsername", " ");
        ReflectionTestUtils.setField(emailService, "configuredPassword", "smtp-secret");

        assertFalse(emailService.isConfigured());
    }

    @Test
    void missingSmtpCredentialsDoNotAttemptToSend() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        EmailService emailService = new EmailService(mailSender);
        ReflectionTestUtils.setField(emailService, "configuredUsername", "");
        ReflectionTestUtils.setField(emailService, "configuredPassword", "");
        ReflectionTestUtils.setField(emailService, "fromEmail", "");

        assertEquals(
                EmailService.EmailOutcome.LOGGED_ONLY,
                emailService.sendHtmlEmail(
                        "doctor@example.test",
                        "Daily appointments",
                        "<p>test</p>"
                )
        );
        verify(mailSender, never()).createMimeMessage();
        verify(mailSender, never()).send(org.mockito.ArgumentMatchers.any(
                jakarta.mail.internet.MimeMessage.class
        ));
    }

    @Test
    void missingVerifiedSenderIsNotTreatedAsConfigured() {
        EmailService emailService = new EmailService(mock(JavaMailSender.class));
        ReflectionTestUtils.setField(emailService, "configuredUsername", "mailer@example.test");
        ReflectionTestUtils.setField(emailService, "configuredPassword", "test-password");
        ReflectionTestUtils.setField(emailService, "fromEmail", " ");

        assertFalse(emailService.isConfigured());
    }

    @Test
    void placeholderSmtpUsernameIsNotTreatedAsConfigured() {
        EmailService emailService = new EmailService(mock(JavaMailSender.class));
        ReflectionTestUtils.setField(emailService, "configuredUsername", "your-gmail-address@gmail.com");
        ReflectionTestUtils.setField(emailService, "configuredPassword", "test-password");
        ReflectionTestUtils.setField(emailService, "fromEmail", "verified@example.test");

        assertFalse(emailService.isConfigured());
    }

    @Test
    void invalidRecipientFailuresArePermanent() {
        EmailService emailService = new EmailService(mock(JavaMailSender.class));

        assertTrue(emailService.isPermanentFailure(
                new jakarta.mail.internet.AddressException("invalid recipient")
        ));
        assertTrue(emailService.isPermanentFailure(
                new jakarta.mail.SendFailedException("recipient rejected")
        ));
    }
}

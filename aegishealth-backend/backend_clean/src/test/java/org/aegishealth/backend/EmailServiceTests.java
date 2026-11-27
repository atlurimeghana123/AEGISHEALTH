package org.aegishealth.backend;

import org.aegishealth.backend.service.EmailService;
import org.aegishealth.backend.exception.EmailDeliveryException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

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

    @Test
    void signupEmailUsesBrevoTransactionalApiAndPreservesMessageContent() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        JavaMailSender mailSender = mock(JavaMailSender.class);
        EmailService emailService = new EmailService(mailSender, builder);
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-api-key");
        ReflectionTestUtils.setField(emailService, "signupFromEmail", "verified@example.test");
        ReflectionTestUtils.setField(emailService, "fromName", "AegisHealth");

        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("api-key", "test-api-key"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(content().json(
                        "{\"sender\":{\"name\":\"AegisHealth\",\"email\":\"verified@example.test\"},"
                                + "\"to\":[{\"email\":\"patient@example.test\"}],"
                                + "\"subject\":\"Your AegisHealth verification code\","
                                + "\"htmlContent\":\"<p>Code: 123456</p>\"}"
                ))
                .andRespond(withStatus(HttpStatus.CREATED));

        emailService.sendSignupVerificationEmail(
                "patient@example.test",
                "Your AegisHealth verification code",
                "<p>Code: 123456</p>"
        );

        server.verify();
        verify(mailSender, never()).send(org.mockito.ArgumentMatchers.any(
                jakarta.mail.internet.MimeMessage.class
        ));
    }

    @Test
    void signupEmailUnauthorizedResponseIsReported() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        EmailService emailService = new EmailService(mock(JavaMailSender.class), builder);
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-api-key");
        ReflectionTestUtils.setField(emailService, "signupFromEmail", "verified@example.test");
        ReflectionTestUtils.setField(emailService, "fromName", "AegisHealth");

        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED).body("unauthorized"));

        assertThrows(
                EmailDeliveryException.class,
                () -> emailService.sendSignupVerificationEmail(
                        "patient@example.test",
                        "Your AegisHealth verification code",
                        "<p>Code: 123456</p>"
                )
        );
        server.verify();
    }

    @Test
    void signupEmailRedirectIsNotReportedAsAccepted() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        EmailService emailService = new EmailService(mock(JavaMailSender.class), builder);
        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-api-key");
        ReflectionTestUtils.setField(emailService, "signupFromEmail", "verified@example.test");
        ReflectionTestUtils.setField(emailService, "fromName", "AegisHealth");

        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andRespond(withStatus(HttpStatus.FOUND));

        assertThrows(
                EmailDeliveryException.class,
                () -> emailService.sendSignupVerificationEmail(
                        "patient@example.test",
                        "Your AegisHealth verification code",
                        "<p>Code: 123456</p>"
                )
        );
        server.verify();
    }

    @Test
    void signupEmailRequiresBrevoKeyAndSender() {
        EmailService emailService = new EmailService(mock(JavaMailSender.class));

        assertThrows(
                EmailDeliveryException.class,
                () -> emailService.sendSignupVerificationEmail(
                        "patient@example.test",
                        "Verification",
                        "<p>Code</p>"
                )
        );

        ReflectionTestUtils.setField(emailService, "brevoApiKey", "test-api-key");
        assertThrows(
                EmailDeliveryException.class,
                () -> emailService.sendSignupVerificationEmail(
                        "patient@example.test",
                        "Verification",
                        "<p>Code</p>"
                )
        );
    }
}

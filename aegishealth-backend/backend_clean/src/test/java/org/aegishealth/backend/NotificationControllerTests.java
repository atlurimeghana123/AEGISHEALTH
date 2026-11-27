package org.aegishealth.backend;

import org.aegishealth.backend.config.TwilioConfig;
import org.aegishealth.backend.controller.NotificationController;
import org.aegishealth.backend.dto.CommunicationPreferencesRequest;
import org.aegishealth.backend.dto.NotificationResponse;
import org.aegishealth.backend.entity.Notification;
import org.aegishealth.backend.entity.NotificationChannel;
import org.aegishealth.backend.entity.NotificationStatus;
import org.aegishealth.backend.entity.NotificationType;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.NotificationRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.aegishealth.backend.service.NotificationService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationControllerTests {

    @Mock private NotificationRepository notificationRepository;
    @Mock private UserRepository userRepository;
    @Mock private AppointmentService appointmentService;
    @Mock private PatientRepository patientRepository;
    @Mock private NotificationService notificationService;
    @Mock private TwilioConfig twilioConfig;

    private NotificationController controller;

    @BeforeEach
    void setUp() {
        controller = new NotificationController(
                notificationRepository,
                userRepository,
                appointmentService,
                patientRepository,
                notificationService,
                twilioConfig
        );
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void preferencesAreUpdatedForAuthenticatedPatientOnly() {
        authenticate("patient@example.test");
        User user = new User();
        user.setId(23L);
        user.setEmail("patient@example.test");
        user.setRole(Role.PATIENT);
        Patient patient = new Patient();
        when(userRepository.findByEmailIgnoreCase("patient@example.test")).thenReturn(Optional.of(user));
        when(patientRepository.findByUserId(23L)).thenReturn(Optional.of(patient));
        when(patientRepository.save(patient)).thenReturn(patient);

        var response = controller.updatePreferences(new CommunicationPreferencesRequest(
                true, true, false, false));

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(patient.isAppointmentSmsConsent());
        assertTrue(patient.isAppointmentVoiceConsent());
        assertNotNull(patient.getAppointmentSmsConsentUpdatedAt());
        assertNotNull(patient.getAppointmentVoiceConsentUpdatedAt());
        verify(patientRepository).save(patient);
        verify(patientRepository).findByUserId(23L);
    }

    @Test
    void nonPatientCannotChangeCommunicationPreferences() {
        authenticate("hospital@example.test");
        User user = new User();
        user.setId(29L);
        user.setRole(Role.HOSPITAL);
        when(userRepository.findByEmailIgnoreCase("hospital@example.test")).thenReturn(Optional.of(user));

        var response = controller.updatePreferences(new CommunicationPreferencesRequest(
                true, true, true, true));

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        verify(patientRepository, never()).findByUserId(any());
    }

    @Test
    void forgedTwilioCallbackIsRejectedBeforeStatusUpdate() {
        when(twilioConfig.isValidSignature(
                org.mockito.ArgumentMatchers.eq("/api/notifications/webhooks/twilio/sms"),
                any(),
                org.mockito.ArgumentMatchers.eq("forged")))
                .thenReturn(false);

        var response = controller.smsStatusCallback(
                "forged", Map.of("MessageSid", "SM-forged", "MessageStatus", "delivered"));

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        verify(notificationService, never()).updateProviderStatus(
                any(), any(), any());
    }

    @Test
    void patientHistoryUsesAuthenticatedUserAndMasksRecipient() {
        authenticate("patient@example.test");
        User user = new User();
        user.setId(23L);
        user.setRole(Role.PATIENT);
        Notification notification = new Notification();
        notification.setId(70L);
        notification.setPatientId(23L);
        notification.setChannel(NotificationChannel.SMS);
        notification.setType(NotificationType.REMINDER_24H);
        notification.setStatus(NotificationStatus.DELIVERED);
        notification.setRecipient("+14155550123");
        notification.setMessage("must not be exposed");
        when(userRepository.findByEmailIgnoreCase("patient@example.test")).thenReturn(Optional.of(user));
        when(notificationRepository.findByPatientIdOrderByCreatedAtDesc(23L))
                .thenReturn(List.of(notification));

        var response = controller.getMyNotifications();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        NotificationResponse item = (NotificationResponse) ((List<?>) response.getBody()).get(0);
        assertEquals("***0123", item.recipient());
        assertEquals(NotificationStatus.DELIVERED.name(), item.status());
        verify(notificationRepository).findByPatientIdOrderByCreatedAtDesc(23L);
    }

    private void authenticate(String email) {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(email, null, List.of()));
    }
}

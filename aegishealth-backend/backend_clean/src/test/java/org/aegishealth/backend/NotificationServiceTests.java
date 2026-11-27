package org.aegishealth.backend;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.Notification;
import org.aegishealth.backend.entity.NotificationChannel;
import org.aegishealth.backend.entity.NotificationStatus;
import org.aegishealth.backend.entity.NotificationType;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.DoctorUnavailabilityEvent;
import org.aegishealth.backend.entity.DoctorUnavailabilityType;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.aegishealth.backend.repository.DoctorUnavailabilityEventRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.NotificationRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.EmailService;
import org.aegishealth.backend.service.NotificationService;
import org.aegishealth.backend.service.SmsNotificationProvider;
import org.aegishealth.backend.service.VoiceNotificationProvider;
import org.aegishealth.backend.service.WhatsAppNotificationProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import org.aegishealth.backend.config.TwilioConfig;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTests {

    @Mock private EmailService emailService;
    @Mock private SmsNotificationProvider smsProvider;
    @Mock private WhatsAppNotificationProvider whatsAppProvider;
    @Mock private VoiceNotificationProvider voiceProvider;
    @Mock private NotificationRepository notificationRepository;
    @Mock private UserRepository userRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private HospitalRepository hospitalRepository;
    @Mock private AppointmentRepository appointmentRepository;
    @Mock private DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository;
    @Mock private ApplicationEventPublisher eventPublisher;

    private NotificationService notificationService;

    @BeforeEach
    void createService() {
        notificationService = new NotificationService(
                emailService,
                smsProvider,
                whatsAppProvider,
                voiceProvider,
                notificationRepository,
                userRepository,
                patientRepository,
                hospitalRepository,
                appointmentRepository,
                doctorUnavailabilityEventRepository,
                eventPublisher
        );
    }

    @Test
    void appointmentCommunicationDefaultsToSkippedWithoutConsent() {
        Appointment appointment = appointment();
        Patient patient = new Patient();
        patient.setPhone("+14155550123");
        when(patientRepository.findByUserId(17L)).thenReturn(Optional.of(patient));
        when(notificationRepository.existsByIdempotencyKey(anyString())).thenReturn(false);

        notificationService.enqueueChannel(
                appointment, NotificationType.APPOINTMENT_CONFIRMED, NotificationChannel.SMS);

        ArgumentCaptor<Notification> saved = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(saved.capture());
        assertEquals(NotificationStatus.SKIPPED, saved.getValue().getStatus());
        assertEquals("Patient consent not granted", saved.getValue().getFailureReason());
    }

    @Test
    void invalidPhoneIsNotQueuedEvenWhenConsentIsGranted() {
        Appointment appointment = appointment();
        Patient patient = new Patient();
        patient.setPhone("555-0123");
        patient.setAppointmentSmsConsent(true);
        when(patientRepository.findByUserId(17L)).thenReturn(Optional.of(patient));
        when(notificationRepository.existsByIdempotencyKey(anyString())).thenReturn(false);

        notificationService.enqueueChannel(
                appointment, NotificationType.APPOINTMENT_CONFIRMED, NotificationChannel.SMS);

        ArgumentCaptor<Notification> saved = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(saved.capture());
        assertEquals(NotificationStatus.SKIPPED, saved.getValue().getStatus());
        assertEquals("Patient phone is not a valid E.164 number", saved.getValue().getFailureReason());
    }

    @Test
    void demoModeRecordsSimulationWithoutCallingProvider() throws Exception {
        Notification notification = new Notification();
        notification.setId(41L);
        notification.setAppointmentId(52L);
        notification.setPatientId(17L);
        notification.setChannel(NotificationChannel.SMS);
        notification.setType(NotificationType.REMINDER_24H);
        notification.setStatus(NotificationStatus.QUEUED);

        Appointment appointment = appointment();
        appointment.setId(52L);
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        Patient patient = new Patient();
        patient.setPhone("+14155550123");
        patient.setAppointmentSmsConsent(true);

        ReflectionTestUtils.setField(notificationService, "demoMode", true);
        when(notificationRepository.findByIdForUpdate(41L)).thenReturn(Optional.of(notification));
        when(appointmentRepository.findById(52L)).thenReturn(Optional.of(appointment));
        when(patientRepository.findByUserId(17L)).thenReturn(Optional.of(patient));

        notificationService.dispatchNotification(41L);

        assertEquals(NotificationStatus.SIMULATED, notification.getStatus());
        assertTrue(notification.isSimulated());
        verify(smsProvider, never()).sendSms(anyString(), anyString());
        verify(notificationRepository).save(notification);
    }

    @Test
    void providerDeliveryCallbackUpdatesThePersistedStatus() {
        Notification notification = new Notification();
        notification.setChannel(NotificationChannel.SMS);
        notification.setStatus(NotificationStatus.ACCEPTED);
        notification.setProviderSid("SM-test");
        when(notificationRepository.findByProviderSid("SM-test")).thenReturn(Optional.of(notification));

        assertTrue(notificationService.updateProviderStatus(
                "SM-test", "delivered", NotificationChannel.SMS));

        assertEquals(NotificationStatus.DELIVERED, notification.getStatus());
        assertFalse(notification.getCompletedAt() == null);
        verify(notificationRepository).save(notification);
    }

    @Test
    void retryQueryIsBoundedByConfiguredMaximumAttempts() {
        ReflectionTestUtils.setField(notificationService, "maxNotificationAttempts", 3);
        ReflectionTestUtils.setField(notificationService, "retryDelayMinutes", 30);
        when(notificationRepository
                .findTop100ByStatusInAndAttemptCountLessThanAndLastAttemptAtBeforeOrderByLastAttemptAtAsc(
                        anyList(), anyInt(), any(LocalDateTime.class)))
                .thenReturn(List.of());

        notificationService.requeueRetries();

        verify(notificationRepository)
                .findTop100ByStatusInAndAttemptCountLessThanAndLastAttemptAtBeforeOrderByLastAttemptAtAsc(
                        anyList(), org.mockito.ArgumentMatchers.eq(3), any(LocalDateTime.class));
    }

    @Test
    void doctorUnavailabilityEmailIsQueuedWithTheRegisteredPatientAddress() {
        DoctorUnavailabilityEvent event = new DoctorUnavailabilityEvent();
        event.setId(77L);
        Appointment appointment = appointment();
        appointment.setId(52L);

        User patientUser = new User();
        patientUser.setId(17L);
        patientUser.setEmail("patient@example.test");
        when(notificationRepository.existsByIdempotencyKey(
                "doctor-unavailability:77:appointment:52"
        )).thenReturn(false);
        when(userRepository.findById(17L)).thenReturn(Optional.of(patientUser));

        notificationService.queueDoctorUnavailabilityEmail(event, appointment);

        ArgumentCaptor<Notification> saved = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(saved.capture());
        assertEquals(NotificationStatus.QUEUED, saved.getValue().getStatus());
        assertEquals("patient@example.test", saved.getValue().getRecipient());
        assertEquals(52L, saved.getValue().getAppointmentId());
        assertEquals(17L, saved.getValue().getPatientId());
        assertEquals(77L, saved.getValue().getDoctorUnavailabilityEventId());
    }

    @ParameterizedTest
    @EnumSource(DoctorUnavailabilityType.class)
    void doctorUnavailabilityEmailUsesRegisteredAddressAndTracksSmtpSubmission(
            DoctorUnavailabilityType unavailabilityType
    ) throws Exception {
        Notification notification = new Notification();
        notification.setId(41L);
        notification.setAppointmentId(52L);
        notification.setPatientId(17L);
        notification.setDoctorUnavailabilityEventId(77L);
        notification.setChannel(NotificationChannel.EMAIL);
        notification.setType(NotificationType.DOCTOR_UNAVAILABLE);
        notification.setStatus(NotificationStatus.QUEUED);
        notification.setAttemptCount(0);

        Appointment appointment = appointment();
        appointment.setId(52L);
        appointment.setAppointmentDateTime(LocalDateTime.of(2028, 4, 3, 10, 30));
        User patientUser = new User();
        patientUser.setId(17L);
        patientUser.setName("Test Patient");
        patientUser.setEmail("patient@example.test");
        String reason = unavailabilityType == DoctorUnavailabilityType.EMERGENCY
                ? "Emergency leave" : "Planned leave";
        boolean fullDay = unavailabilityType == DoctorUnavailabilityType.PLANNED;
        Hospital hospital = new Hospital();
        hospital.setId("hospital-test");
        hospital.setName("Test Hospital");
        hospital.setContactPhone("+911234567890");
        DoctorUnavailabilityEvent event = new DoctorUnavailabilityEvent();
        event.setId(77L);
        event.setReason(reason);
        event.setUnavailabilityType(unavailabilityType);
        event.setUnavailableDate(LocalDate.of(2028, 4, 3));
        event.setStartDateTime(LocalDateTime.of(2028, 4, 3, 9, 0));
        event.setEndDateTime(LocalDateTime.of(2028, 4, 3, 11, 0));
        event.setFullDay(fullDay);

        when(notificationRepository.findByIdForUpdate(41L)).thenReturn(Optional.of(notification));
        when(appointmentRepository.findById(52L)).thenReturn(Optional.of(appointment));
        when(doctorUnavailabilityEventRepository.findById(77L)).thenReturn(Optional.of(event));
        when(userRepository.findById(17L)).thenReturn(Optional.of(patientUser));
        when(hospitalRepository.findById("hospital-test")).thenReturn(Optional.of(hospital));
        when(emailService.sendHtmlEmailWithResult(
                eq("patient@example.test"), anyString(), anyString()
        )).thenReturn(new EmailService.EmailResult(EmailService.EmailOutcome.SENT, "<message-id>"));

        ReflectionTestUtils.setField(notificationService, "demoMode", true);
        notificationService.dispatchNotification(41L);

        ArgumentCaptor<String> html = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendHtmlEmailWithResult(
                eq("patient@example.test"), anyString(), html.capture()
        );
        String expectedClassification = unavailabilityType == DoctorUnavailabilityType.EMERGENCY
                ? "Emergency unavailability" : "Planned unavailability";
        assertTrue(html.getValue().contains("Test Patient"));
        assertTrue(html.getValue().contains("Dr Test"));
        assertTrue(html.getValue().contains("Test Hospital"));
        assertTrue(html.getValue().contains(expectedClassification));
        assertTrue(html.getValue().contains(reason));
        assertTrue(html.getValue().contains("April 2028"));
        assertTrue(html.getValue().contains("10:30"));
        assertTrue(html.getValue().contains("3 April 2028"));
        if (fullDay) {
            assertTrue(html.getValue().contains("(full day)"));
        } else {
            assertTrue(html.getValue().contains("9:00"));
            assertTrue(html.getValue().contains("11:00"));
        }
        assertTrue(html.getValue().contains("urgent medical attention"));
        assertEquals(NotificationStatus.SENT, notification.getStatus());
        assertEquals("<message-id>", notification.getProviderSid());
        assertEquals(1, notification.getAttemptCount());
        assertNotNull(notification.getCompletedAt());
        verify(patientRepository, never()).findByUserId(17L);
    }

    @Test
    void doctorUnavailabilityEmailRetriesWithoutPatientPhoneConsent() {
        Notification notification = new Notification();
        notification.setId(81L);
        notification.setAppointmentId(52L);
        notification.setPatientId(17L);
        notification.setDoctorUnavailabilityEventId(77L);
        notification.setChannel(NotificationChannel.EMAIL);
        notification.setType(NotificationType.DOCTOR_UNAVAILABLE);
        notification.setStatus(NotificationStatus.FAILED);
        notification.setAttemptCount(1);
        notification.setLastAttemptAt(LocalDateTime.now().minusHours(1));

        User patientUser = new User();
        patientUser.setId(17L);
        patientUser.setEmail("patient@example.test");
        when(notificationRepository
                .findTop100ByStatusInAndAttemptCountLessThanAndLastAttemptAtBeforeOrderByLastAttemptAtAsc(
                        anyList(), anyInt(), any(LocalDateTime.class)))
                .thenReturn(List.of(notification));
        when(appointmentRepository.findById(52L)).thenReturn(Optional.of(appointment()));
        when(doctorUnavailabilityEventRepository.existsById(77L)).thenReturn(true);
        when(userRepository.findById(17L)).thenReturn(Optional.of(patientUser));
        ReflectionTestUtils.setField(notificationService, "maxNotificationAttempts", 3);
        ReflectionTestUtils.setField(notificationService, "retryDelayMinutes", 30);

        notificationService.requeueRetries();

        assertEquals(NotificationStatus.QUEUED, notification.getStatus());
        assertEquals(1, notification.getAttemptCount());
        verify(patientRepository, never()).findByUserId(17L);
    }

    @Test
    void providerCallbackRejectsInvalidSignature() {
        TwilioConfig twilioConfig = new TwilioConfig();
        ReflectionTestUtils.setField(twilioConfig, "accountSid", "AC-test");
        ReflectionTestUtils.setField(twilioConfig, "authToken", "unit-test-token");
        ReflectionTestUtils.setField(twilioConfig, "callbackBaseUrl", "https://example.test");

        assertFalse(twilioConfig.isValidSignature(
                "/api/notifications/webhooks/twilio/sms",
                java.util.Map.of("MessageSid", "SM-test", "MessageStatus", "delivered"),
                "forged-signature"));
    }

    private Appointment appointment() {
        Appointment appointment = new Appointment();
        appointment.setId(8L);
        appointment.setPatientId(17L);
        appointment.setHospitalId("hospital-test");
        appointment.setDoctorName("Dr Test");
        appointment.setAppointmentDateTime(LocalDateTime.now().plusDays(1));
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        return appointment;
    }
}

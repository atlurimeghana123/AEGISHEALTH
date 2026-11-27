package org.aegishealth.backend;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailStatus;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.aegishealth.backend.repository.DailyDoctorEmailDeliveryRepository;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.DailyDoctorAppointmentEmailScheduler;
import org.aegishealth.backend.service.DailyDoctorEmailDeliveryService;
import org.aegishealth.backend.service.DailyDoctorEmailRunService;
import org.aegishealth.backend.entity.DailyDoctorEmailRun;
import org.aegishealth.backend.entity.DailyDoctorEmailRunStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailDelivery;
import org.aegishealth.backend.entity.DailyDoctorEmailStatus;
import org.aegishealth.backend.service.EmailService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doThrow;

@ExtendWith(MockitoExtension.class)
class DailyDoctorAppointmentEmailTests {

    @Mock private AppointmentRepository appointmentRepository;
    @Mock private DoctorProfileRepository doctorProfileRepository;
    @Mock private HospitalRepository hospitalRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private UserRepository userRepository;
    @Mock private EmailService emailService;
    @Mock private DailyDoctorEmailDeliveryService deliveryService;
    @Mock private DailyDoctorEmailDeliveryRepository deliveryRepository;
    @Mock private DailyDoctorEmailRunService runService;

    private DailyDoctorAppointmentEmailScheduler scheduler;

    @BeforeEach
    void createScheduler() throws Exception {
        scheduler = new DailyDoctorAppointmentEmailScheduler(
                appointmentRepository,
                doctorProfileRepository,
                hospitalRepository,
                patientRepository,
                userRepository,
                emailService,
                deliveryService,
                deliveryRepository,
                runService
        );
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        ReflectionTestUtils.setField(
                scheduler,
                "schedulerClock",
                Clock.fixed(LocalDate.now(ist).atTime(21, 0).atZone(ist).toInstant(), ist)
        );
        lenient().when(runService.find(any())).thenReturn(Optional.empty());
        lenient().doNothing().when(runService).markMissed(any());
        lenient().when(runService.claim(any(), anyString()))
                .thenAnswer(invocation -> Optional.of(new DailyDoctorEmailRunService.RunClaim(
                        invocation.getArgument(0),
                        invocation.getArgument(1),
                        "test-run-lease"
                )));
        lenient().when(runService.renew(any())).thenReturn(true);
        lenient().when(runService.complete(
                any(),
                any(),
                org.mockito.ArgumentMatchers.anyInt(),
                org.mockito.ArgumentMatchers.anyInt(),
                org.mockito.ArgumentMatchers.nullable(String.class)
        )).thenReturn(true);
        lenient().when(deliveryService.claimAttempt(any(), any(), anyString(), org.mockito.ArgumentMatchers.anyInt()))
                .thenAnswer(invocation -> {
                    DoctorProfile profile = invocation.getArgument(0);
                    LocalDate date = invocation.getArgument(1);
                    return deliveryService.claim(profile, date)
                            ? Optional.of(new DailyDoctorEmailDeliveryService.DeliveryClaim("test-lease", 1))
                            : Optional.empty();
                });
        lenient().when(deliveryService.markSubmitting(any(), any(), anyString())).thenReturn(true);
        lenient().when(emailService.sendHtmlEmailWithResult(anyString(), anyString(), anyString()))
                .thenAnswer(invocation -> {
                    try {
                        return new EmailService.EmailResult(
                                emailService.sendHtmlEmail(
                                        invocation.getArgument(0),
                                        invocation.getArgument(1),
                                        invocation.getArgument(2)
                                ),
                                null
                        );
                    } catch (Exception exception) {
                        if (exception instanceof RuntimeException runtimeException) {
                            throw runtimeException;
                        }
                        throw new RuntimeException(exception);
                    }
                });
    }

    @Test
    void schedulerRunsEveryFiveMinutesDuringTheIstEveningWindow() throws Exception {
        Scheduled[] schedules = DailyDoctorAppointmentEmailScheduler.class
                .getMethod("sendDailyAppointmentEmails")
                .getAnnotationsByType(Scheduled.class);

        assertEquals(2, schedules.length);
        assertEquals("0 */5 20-21 * * *", schedules[0].cron());
        assertEquals("0 0 22 * * *", schedules[1].cron());
        assertEquals("Asia/Kolkata", schedules[0].zone());
        assertEquals("Asia/Kolkata", schedules[1].zone());
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        assertEquals("Asia/Kolkata", ist.getId());

        CronExpression cron = CronExpression.parse(schedules[0].cron());
        ZonedDateTime next = ZonedDateTime.of(2026, 11, 3, 19, 59, 59, 0, ist);
        for (int minute = 0; minute <= 115; minute += 5) {
            next = cron.next(next);
            assertEquals(
                    ZonedDateTime.of(2026, 11, 3, 20 + minute / 60, minute % 60, 0, 0, ist),
                    next
            );
        }
        CronExpression finalHour = CronExpression.parse(schedules[1].cron());
        assertEquals(
                ZonedDateTime.of(2026, 11, 3, 22, 0, 0, 0, ist),
                finalHour.next(next)
        );
        assertEquals(
                ZonedDateTime.of(2026, 11, 4, 20, 0, 0, 0, ist),
                cron.next(finalHour.next(next))
        );
    }

    @Test
    void targetAppointmentDateHandlesMonthEndAndYearEndInIst() {
        assertEquals(
                LocalDate.of(2026, 3, 1),
                DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(LocalDate.of(2026, 2, 28))
        );
        assertEquals(
                LocalDate.of(2024, 2, 29),
                DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(LocalDate.of(2024, 2, 28))
        );
        assertEquals(
                LocalDate.of(2027, 1, 1),
                DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(LocalDate.of(2026, 12, 31))
        );
    }

    @Test
    void startupCatchUpTargetsTomorrowOnlyInsideTheEveningWindow() {
        LocalDate november5 = LocalDate.of(2026, 11, 5);

        assertEquals(
                november5.plusDays(1),
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(20, 0)
                )
        );
        assertEquals(
                november5,
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(23, 55)
                )
        );
        assertEquals(
                november5,
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(19, 59)
                )
        );
        assertEquals(
                november5,
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(23, 0)
                )
        );
        assertEquals(
                november5.plusDays(1),
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(22, 0)
                )
        );
        assertEquals(
                november5,
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(22, 5)
                )
        );
        assertEquals(
                november5,
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        november5,
                        LocalTime.of(0, 1)
                )
        );
    }

    @Test
    void startupAndNormalDateHelpersHandleLeapDayMonthEndAndYearEnd() {
        assertEquals(
                LocalDate.of(2024, 3, 1),
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        LocalDate.of(2024, 2, 29),
                        LocalTime.of(21, 5)
                )
        );
        assertEquals(
                LocalDate.of(2024, 3, 1),
                DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(LocalDate.of(2024, 2, 29))
        );
        assertEquals(
                LocalDate.of(2026, 2, 28),
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        LocalDate.of(2026, 2, 28),
                        LocalTime.of(2, 0)
                )
        );
        assertEquals(
                LocalDate.of(2026, 12, 31),
                DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                        LocalDate.of(2026, 12, 31),
                        LocalTime.of(2, 0)
                )
        );
    }

    @Test
    void disabledSchedulerDoesNotRunCronRetryOrStartupCatchUp() {
        ReflectionTestUtils.setField(scheduler, "enabled", false);

        scheduler.sendDailyAppointmentEmails();
        scheduler.retryFailedEmails();
        scheduler.recoverMissedExecutionAfterRestart();

        verifyNoInteractions(
                appointmentRepository,
                doctorProfileRepository,
                hospitalRepository,
                patientRepository,
                userRepository,
                emailService,
                deliveryService,
                deliveryRepository,
                runService
        );
    }

    @Test
    void duplicateSchedulerTriggerDoesNotProcessRunOwnedByAnotherInstance() throws Exception {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        LocalDate executionDate = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate appointmentDate = DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(executionDate);
        when(runService.claim(appointmentDate, "CRON")).thenReturn(Optional.empty());

        scheduler.sendDailyAppointmentEmails();

        verify(runService).claim(appointmentDate, "CRON");
        verify(doctorProfileRepository, never()).findAll();
        verify(appointmentRepository, never()).findDailyEmailAppointments(any(), any(), anyList());
        verify(emailService, never()).sendHtmlEmail(anyString(), anyString(), anyString());
    }

    @Test
    void startupCatchUpProcessesTomorrowWithoutSendingTodaysAppointments() {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate appointmentDate = DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                today,
                LocalTime.of(21, 0)
        );
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of());

        scheduler.recoverMissedExecutionAfterRestart();

        assertEquals(today.plusDays(1), appointmentDate);
        verify(runService, never()).markMissed(any());
        verify(runService).claim(appointmentDate, "STARTUP_CATCH_UP");
        verify(appointmentRepository).findDailyEmailAppointments(
                eq(appointmentDate.atStartOfDay()),
                eq(appointmentDate.plusDays(1).atStartOfDay()),
                eq(List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED))
        );
        verify(appointmentRepository, never()).findDailyEmailAppointments(
                eq(today.atStartOfDay()),
                eq(today.plusDays(1).atStartOfDay()),
                anyList()
        );
    }

    @Test
    void startupDoesNotReplayTomorrowAfterItsRunIsCompleted() {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate appointmentDate = DailyDoctorAppointmentEmailScheduler.startupCatchUpAppointmentDate(
                today,
                LocalTime.of(21, 0)
        );
        DailyDoctorEmailRun previous = new DailyDoctorEmailRun();
        previous.setStatus(DailyDoctorEmailRunStatus.COMPLETED);
        when(runService.find(appointmentDate)).thenReturn(Optional.of(previous));

        scheduler.recoverMissedExecutionAfterRestart();

        verify(runService, never()).claim(any(), anyString());
        verifyNoInteractions(appointmentRepository);
    }

    @Test
    void dayQueryUsesHalfOpenIstCalendarDateAndIncludesOnlyPendingAndConfirmed() throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 2);
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of());

        scheduler.sendForDate(date, List.of());

        verify(appointmentRepository).findDailyEmailAppointments(
                eq(date.atStartOfDay()),
                eq(date.plusDays(1).atStartOfDay()),
                eq(List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED))
        );
    }

    @Test
    void sendsOnlyTheAssignedDoctorEmailAndSkipsEmptyGroups() throws Exception {
        DoctorProfile firstDoctor = doctor("doc-a", "Dr. Asha", "asha@example.test");
        DoctorProfile secondDoctor = doctor("doc-b", "Dr. Bala", "bala@example.test");
        Appointment appointment = appointment(31L, "doc-a", 91L, "Annual check-up");
        Appointment anotherDoctorAppointment = appointment(32L, "doc-other", 92L, "Private details");
        Patient patient = new Patient();
        patient.setName("Patient One");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment, anotherDoctorAppointment));
        when(deliveryService.claim(any(), any())).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(patientRepository.findByUserId(91L)).thenReturn(Optional.of(patient));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(firstDoctor, secondDoctor));

        ArgumentCaptor<String> recipients = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> bodies = ArgumentCaptor.forClass(String.class);
        verify(emailService)
                .sendHtmlEmail(recipients.capture(), anyString(), bodies.capture());
        assertEquals(List.of("asha@example.test"), recipients.getAllValues());
        assertTrue(bodies.getValue().contains("Patient One"));
        assertTrue(bodies.getValue().contains("Annual check-up"));
        assertFalse(bodies.getValue().contains("Patient Two"));
        assertFalse(bodies.getValue().contains("Private details"));
        assertTrue(bodies.getValue().contains("Total Appointments Scheduled: 1"));
        verify(deliveryService).recordSkipped(
                eq(secondDoctor),
                eq(LocalDate.of(2026, 11, 2)),
                eq(0),
                eq("NO_ELIGIBLE_APPOINTMENTS")
        );
    }

    @Test
    void emailUsesTheLatestEligibleAppointmentsWhenItIsGenerated() throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 2);
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        Appointment earlierSnapshot = appointment(33L, "doc-a", 93L, "No longer eligible");
        Appointment latestAppointment = appointment(34L, "doc-a", 94L, "Latest eligible reason");
        when(appointmentRepository.findDailyEmailAppointments(
                eq(date.atStartOfDay()),
                eq(date.plusDays(1).atStartOfDay()),
                eq(List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED))
        )).thenReturn(List.of(earlierSnapshot), List.of(latestAppointment));
        when(deliveryService.claim(profile, date)).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(patientRepository.findByUserId(94L)).thenReturn(Optional.of(patient("Latest Patient")));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.sendForDate(date, List.of(profile));

        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendHtmlEmail(eq("asha@example.test"), anyString(), body.capture());
        assertTrue(body.getValue().contains("Latest Patient"));
        assertTrue(body.getValue().contains("Latest eligible reason"));
        assertFalse(body.getValue().contains("No longer eligible"));
        assertTrue(body.getValue().contains("Total Appointments Scheduled: 1"));
    }

    @Test
    void groupsThreeAppointmentsForDoctorAOneForDoctorBAndNoneForDoctorCByHospitalAndIdentity()
            throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 2);
        DoctorProfile doctorA = doctor("doc-a", "Dr. Asha", "asha@example.test");
        DoctorProfile doctorB = doctor("doc-b", "Dr. Bala", "bala@example.test");
        DoctorProfile doctorC = doctor("doc-c", "Dr. Chandra", "chandra@example.test");

        Appointment aConfirmed = appointment(41L, "doc-a", 141L, "A confirmed reason");
        Appointment aPending = appointment(42L, "doc-a", 142L, "A pending reason");
        Appointment aSecondConfirmed = appointment(43L, "doc-a", 143L, "A second confirmed reason");
        Appointment bConfirmed = appointment(44L, "doc-b", 144L, "B private reason");
        Appointment otherHospital = appointment(45L, "doc-a", 145L, "Other hospital private reason");
        otherHospital.setHospitalId("hospital-2");
        List<Appointment> appointments = List.of(
                aConfirmed,
                aPending,
                aSecondConfirmed,
                bConfirmed,
                otherHospital
        );
        when(appointmentRepository.findDailyEmailAppointments(
                eq(date.atStartOfDay()),
                eq(date.plusDays(1).atStartOfDay()),
                anyList()
        )).thenReturn(appointments);
        when(deliveryService.claim(any(), eq(date))).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);
        when(patientRepository.findByUserId(141L)).thenReturn(Optional.of(patient("Patient A1")));
        when(patientRepository.findByUserId(142L)).thenReturn(Optional.of(patient("Patient A2")));
        when(patientRepository.findByUserId(143L)).thenReturn(Optional.of(patient("Patient A3")));
        when(patientRepository.findByUserId(144L)).thenReturn(Optional.of(patient("Patient B1")));

        scheduler.sendForDate(date, List.of(doctorA, doctorB, doctorC));

        ArgumentCaptor<String> recipients = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> bodies = ArgumentCaptor.forClass(String.class);
        verify(emailService,         org.mockito.Mockito.times(2))
                .sendHtmlEmail(recipients.capture(), anyString(), bodies.capture());
        assertEquals(
        List.of("asha@example.test", "bala@example.test"),
                recipients.getAllValues()
        );

        String doctorABody = bodies.getAllValues().get(0);
        assertTrue(doctorABody.contains("Total Appointments Scheduled: 3"));
        assertTrue(doctorABody.contains("Patient A1"));
        assertTrue(doctorABody.contains("Patient A2"));
        assertTrue(doctorABody.contains("Patient A3"));
        assertTrue(doctorABody.contains("Aegis Hospital"));
        assertTrue(doctorABody.contains("2 November 2026"));
        assertTrue(doctorABody.contains("9:30 AM"));
        assertTrue(doctorABody.contains("Appointment Time (IST):"));
        assertTrue(doctorABody.contains("Appointment Status:</strong> CONFIRMED"));
        assertFalse(doctorABody.contains("Patient B1"));
        assertFalse(doctorABody.contains("Foreign Patient"));
        assertFalse(doctorABody.contains("B private reason"));
        assertFalse(doctorABody.contains("Other hospital private reason"));

        String doctorBBody = bodies.getAllValues().get(1);
        assertTrue(doctorBBody.contains("Total Appointments Scheduled: 1"));
        assertTrue(doctorBBody.contains("Patient B1"));
        assertTrue(doctorBBody.contains("B private reason"));
        assertFalse(doctorBBody.contains("Patient A1"));
        assertFalse(doctorBBody.contains("A confirmed reason"));
        assertFalse(doctorBBody.contains("Foreign Patient"));

        verify(deliveryService).recordSkipped(
                eq(doctorC),
                eq(date),
                eq(0),
                eq("NO_ELIGIBLE_APPOINTMENTS")
        );
    }

    @Test
    void oneDoctorsEmailFailureDoesNotPreventOtherDoctorsFromReceivingEmail() throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 2);
        DoctorProfile firstDoctor = doctor("doc-a", "Dr. Asha", "asha@example.test");
        DoctorProfile secondDoctor = doctor("doc-b", "Dr. Bala", "bala@example.test");
        Appointment firstAppointment = appointment(61L, "doc-a", 161L, "Reason A");
        Appointment secondAppointment = appointment(62L, "doc-b", 162L, "Reason B");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(firstAppointment, secondAppointment));
        when(deliveryService.claim(any(), eq(date))).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        doThrow(new IllegalStateException("mock SMTP failure"))
                .doReturn(EmailService.EmailOutcome.SENT)
                .when(emailService).sendHtmlEmail(anyString(), anyString(), anyString());

        scheduler.sendForDate(date, List.of(firstDoctor, secondDoctor));

        verify(emailService, org.mockito.Mockito.times(2))
                .sendHtmlEmail(anyString(), anyString(), anyString());
        verify(deliveryService).markFailed(
                firstDoctor,
                date,
                "test-lease",
                "SMTP submission failed: IllegalStateException",
                false
        );
        verify(deliveryService).markSent(secondDoctor, date, "test-lease", null);
    }

    @Test
    void legacyAppointmentWithoutDoctorIdIsMatchedOnlyByHospitalAndUniqueName() throws Exception {
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        Appointment legacyAppointment = appointment(33L, "doc-a", 93L, "Follow-up");
        legacyAppointment.setDoctorId(null);
        Patient patient = new Patient();
        patient.setName("Legacy Patient");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(legacyAppointment));
        when(deliveryService.claim(profile, LocalDate.of(2026, 11, 2))).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(patientRepository.findByUserId(93L)).thenReturn(Optional.of(patient));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));

        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendHtmlEmail(eq("asha@example.test"), anyString(), body.capture());
        assertTrue(body.getValue().contains("Legacy Patient"));
        assertTrue(body.getValue().contains("Follow-up"));
    }

    @Test
    void ambiguousLegacyDoctorNameIsNotAssignedToEitherDoctor() throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 2);
        DoctorProfile firstProfile = doctor("doc-a", "Dr. Shared Name", "first@example.test");
        DoctorProfile secondProfile = doctor("doc-b", "Dr. Shared Name", "second@example.test");
        Appointment legacyAppointment = appointment(35L, null, 95L, "Ambiguous private reason");
        legacyAppointment.setDoctorId(null);
        legacyAppointment.setDoctorName("Dr. Shared Name");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(legacyAppointment));

        scheduler.sendForDate(date, List.of(firstProfile, secondProfile));

        verify(emailService, never()).sendHtmlEmail(anyString(), anyString(), anyString());
        verify(deliveryService, org.mockito.Mockito.times(2)).recordSkipped(
                org.mockito.ArgumentMatchers.any(),
                eq(date),
                eq(0),
                eq("NO_ELIGIBLE_APPOINTMENTS")
        );
        verify(patientRepository, never()).findByUserId(95L);
    }

    @Test
    void htmlEmailEscapesUntrustedAppointmentAndProfileValues() throws Exception {
        DoctorProfile profile = doctor("doc-a", "<script>doctor()</script>", "asha@example.test");
        Appointment appointment = appointment(34L, "doc-a", 94L, "<script>reason()</script>");
        Patient patient = new Patient();
        patient.setName("<script>patient()</script>");
        Hospital hospital = hospital();
        hospital.setName("<script>hospital()</script>");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment));
        when(deliveryService.claim(profile, LocalDate.of(2026, 11, 2))).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital));
        when(patientRepository.findByUserId(94L)).thenReturn(Optional.of(patient));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));

        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendHtmlEmail(anyString(), anyString(), body.capture());
        assertFalse(body.getValue().contains("<script>"));
        assertTrue(body.getValue().contains("&lt;script&gt;doctor()&lt;/script&gt;"));
        assertTrue(body.getValue().contains("&lt;script&gt;hospital()&lt;/script&gt;"));
        assertTrue(body.getValue().contains("&lt;script&gt;patient()&lt;/script&gt;"));
        assertTrue(body.getValue().contains("&lt;script&gt;reason()&lt;/script&gt;"));
    }

    @Test
    void emailUsesRequiredSubjectAndRendersAppointmentsChronologicallyWithStatusAndMissingReason()
            throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 4);
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        Appointment late = appointment(51L, "doc-a", 151L, "Follow-up consultation");
        late.setAppointmentDateTime(date.atTime(11, 30));
        late.setStatus(AppointmentStatus.PENDING);
        Appointment early = appointment(52L, "doc-a", 152L, null);
        early.setAppointmentDateTime(date.atTime(9, 0));
        early.setStatus(AppointmentStatus.CONFIRMED);
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(late, early));
        when(deliveryService.claim(profile, date)).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(patientRepository.findByUserId(151L)).thenReturn(Optional.of(patient("Patient Late")));
        when(patientRepository.findByUserId(152L)).thenReturn(Optional.of(patient("Patient Early")));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.sendForDate(date, List.of(profile));

        ArgumentCaptor<String> subject = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendHtmlEmail(eq("asha@example.test"), subject.capture(), body.capture());
        assertEquals(
                "AegisHealth – Daily Patient Appointment Schedule | 04 November 2026",
                subject.getValue()
        );
        String html = body.getValue();
        assertTrue(html.indexOf("AEGISHEALTH") < html.indexOf("Total Appointments Scheduled: 2"));
        assertTrue(html.indexOf("Total Appointments Scheduled: 2") < html.indexOf("Doctor: Dr. Asha"));
        assertTrue(html.indexOf("Doctor: Dr. Asha") < html.indexOf("Hospital:"));
        assertTrue(html.indexOf("Hospital:") < html.indexOf("Appointment date:"));
        assertTrue(html.indexOf("Total Appointments Scheduled: 2") < html.indexOf("Appointment 1"));
        assertTrue(html.indexOf("Patient Early") < html.indexOf("Patient Late"));
        assertTrue(html.contains("Consultation Requirement:</strong> Not provided"));
        assertTrue(html.contains("Consultation Requirement:</strong> Follow-up consultation"));
        assertTrue(html.contains("Appointment Date:</strong> 04 November 2026"));
        assertTrue(html.contains("Appointment Time (IST):</strong> 9:00 AM"));
        assertTrue(html.contains("Appointment Time (IST):</strong> 11:30 AM"));
        assertTrue(html.contains("Appointment Status:</strong> CONFIRMED"));
        assertTrue(html.contains("Appointment Status:</strong> PENDING"));
        assertTrue(html.contains("<strong>Hospital:</strong> Aegis Hospital"));
    }

    @Test
    void missingOrInvalidDoctorEmailIsSkippedBeforeClaimOrSend() throws Exception {
        DoctorProfile missingEmail = doctor("doc-a", "Dr. Asha", null);
        DoctorProfile invalidEmail = doctor("doc-b", "Dr. Bala", "not-an-email");
        Appointment firstAppointment = appointment(71L, "doc-a", 171L, "Reason A");
        Appointment secondAppointment = appointment(72L, "doc-b", 172L, "Reason B");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(firstAppointment, secondAppointment));

        LocalDate date = LocalDate.of(2026, 11, 2);
        scheduler.sendForDate(date, List.of(missingEmail, invalidEmail));

        verify(deliveryService, never()).claim(any(), any());
        verify(deliveryService).recordSkipped(
                missingEmail, date, 1, "MISSING_OR_INVALID_RECIPIENT_EMAIL"
        );
        verify(deliveryService).recordSkipped(
                invalidEmail, date, 1, "MISSING_OR_INVALID_RECIPIENT_EMAIL"
        );
        verify(emailService, never()).sendHtmlEmail(anyString(), anyString(), anyString());
    }

    @Test
    void missingHospitalIsPersistedAsSkippedForDoctorWithAppointments() throws Exception {
        LocalDate date = LocalDate.of(2026, 11, 2);
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment(73L, "doc-a", 173L, "Reason")));
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.empty());

        scheduler.sendForDate(date, List.of(profile));

        verify(deliveryService).recordSkipped(
                profile, date, 1, "HOSPITAL_RECORD_NOT_FOUND"
        );
        verify(emailService, never()).sendHtmlEmail(anyString(), anyString(), anyString());
    }

    @Test
    void skippedEligibleDoctorKeepsTheDailyRunPartial() throws Exception {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate appointmentDate = DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(today);
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", null);
        when(doctorProfileRepository.findAll()).thenReturn(List.of(profile));
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment(77L, "doc-a", 177L, "Reason")));
        DailyDoctorEmailDelivery skipped = new DailyDoctorEmailDelivery();
        skipped.setStatus(DailyDoctorEmailStatus.SKIPPED);
        skipped.setFailureReason("MISSING_OR_INVALID_RECIPIENT_EMAIL");
        when(deliveryRepository.findByAppointmentDateAndStatusIn(eq(appointmentDate), anyList()))
                .thenReturn(List.of(skipped));

        scheduler.sendDailyAppointmentEmails();

        verify(runService).complete(
                org.mockito.ArgumentMatchers.argThat(claim -> claim.appointmentDate().equals(appointmentDate)),
                eq(DailyDoctorEmailRunStatus.PARTIAL),
                eq(1),
                eq(1),
                anyString()
        );
        verify(emailService, never()).sendHtmlEmail(anyString(), anyString(), anyString());
    }

    @Test
    void successfulRetryRecalculatesPartialRunAsCompleted() throws Exception {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        ReflectionTestUtils.setField(scheduler, "maxAttempts", 3);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate appointmentDate = DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(today);
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        Appointment appointment = appointment(78L, "doc-a", 178L, "Reason");
        DailyDoctorEmailDelivery failedDelivery = dailyDelivery(profile, appointmentDate, DailyDoctorEmailStatus.FAILED);
        DailyDoctorEmailDelivery sentDelivery = dailyDelivery(profile, appointmentDate, DailyDoctorEmailStatus.SENT);
        lenient().when(deliveryRepository.findByAppointmentDateAndStatusIn(eq(today), anyList()))
                .thenReturn(List.of());
        when(deliveryRepository.findByAppointmentDateAndStatusIn(eq(appointmentDate), anyList()))
                .thenReturn(List.of(failedDelivery), List.of(sentDelivery));
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doc-a"))
                .thenReturn(Optional.of(profile));
        when(doctorProfileRepository.findAll()).thenReturn(List.of(profile));
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment));
        when(deliveryService.claim(profile, appointmentDate)).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.retryFailedEmails();

        verify(deliveryService).markSent(profile, appointmentDate, "test-lease", null);
        verify(runService).complete(
                org.mockito.ArgumentMatchers.argThat(claim -> claim.appointmentDate().equals(appointmentDate)),
                eq(DailyDoctorEmailRunStatus.COMPLETED),
                eq(1),
                eq(1),
                org.mockito.ArgumentMatchers.isNull()
        );
    }

    @Test
    void retryKeepsRunPartialWhileDeliveryIsUnresolved() throws Exception {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        ReflectionTestUtils.setField(scheduler, "maxAttempts", 3);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate appointmentDate = DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(today);
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        Appointment appointment = appointment(79L, "doc-a", 179L, "Reason");
        DailyDoctorEmailDelivery failedDelivery = dailyDelivery(profile, appointmentDate, DailyDoctorEmailStatus.FAILED);
        lenient().when(deliveryRepository.findByAppointmentDateAndStatusIn(eq(today), anyList()))
                .thenReturn(List.of());
        when(deliveryRepository.findByAppointmentDateAndStatusIn(eq(appointmentDate), anyList()))
                .thenReturn(List.of(failedDelivery), List.of(failedDelivery));
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doc-a"))
                .thenReturn(Optional.of(profile));
        when(doctorProfileRepository.findAll()).thenReturn(List.of(profile));
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment));

        scheduler.retryFailedEmails();

        verify(emailService, never()).sendHtmlEmail(anyString(), anyString(), anyString());
        verify(runService).complete(
                org.mockito.ArgumentMatchers.argThat(claim -> claim.appointmentDate().equals(appointmentDate)),
                eq(DailyDoctorEmailRunStatus.PARTIAL),
                eq(1),
                eq(1),
                anyString()
        );
    }

    @Test
    void retryChecksOnlyTomorrowDuringTheEveningWindow() {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        LocalDate tomorrow = DailyDoctorAppointmentEmailScheduler.targetAppointmentDate(today);

        scheduler.retryFailedEmails();

        verify(runService).claim(tomorrow, "RETRY");
        verify(runService, never()).claim(today, "RETRY");
        verify(deliveryService, never()).recoverStaleClaims(today);
        verify(deliveryService).recoverStaleClaims(tomorrow);
    }

    @Test
    void retryAndStartupDoNotSendOutsideTheConfiguredWindow() {
        ReflectionTestUtils.setField(scheduler, "enabled", true);
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(ist);
        ReflectionTestUtils.setField(
                scheduler,
                "schedulerClock",
                Clock.fixed(today.atTime(19, 59).atZone(ist).toInstant(), ist)
        );

        scheduler.retryFailedEmails();
        scheduler.sendDailyAppointmentEmails();
        scheduler.recoverMissedExecutionAfterRestart();
        ReflectionTestUtils.setField(
                scheduler,
                "schedulerClock",
                Clock.fixed(today.atTime(22, 1).atZone(ist).toInstant(), ist)
        );
        scheduler.retryFailedEmails();
        scheduler.sendDailyAppointmentEmails();
        scheduler.recoverMissedExecutionAfterRestart();

        verifyNoInteractions(runService, appointmentRepository, deliveryRepository, emailService);
    }

    @Test
    void duplicateSchedulerExecutionDoesNotResendAlreadyClaimedDoctorEmail() throws Exception {
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment(74L, "doc-a", 174L, "Reason")));
        when(deliveryService.claim(profile, LocalDate.of(2026, 11, 2))).thenReturn(true, false);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.SENT);

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));
        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));

        verify(emailService).sendHtmlEmail(anyString(), anyString(), anyString());
        verify(deliveryService).markSent(profile, LocalDate.of(2026, 11, 2), "test-lease", null);
    }

    @Test
    void failedEmailIsRecordedAndCanBeRetried() throws Exception {
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment(75L, "doc-a", 175L, "Reason")));
        when(deliveryService.claim(profile, LocalDate.of(2026, 11, 2))).thenReturn(true, true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        doThrow(new IllegalStateException("mock SMTP failure"))
                .doReturn(EmailService.EmailOutcome.SENT)
                .when(emailService).sendHtmlEmail(anyString(), anyString(), anyString());

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));
        verify(deliveryService).markFailed(
                profile,
                LocalDate.of(2026, 11, 2),
                "test-lease",
                "SMTP submission failed: IllegalStateException",
                false
        );

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));

        verify(deliveryService).markSent(profile, LocalDate.of(2026, 11, 2), "test-lease", null);
        verify(emailService, org.mockito.Mockito.times(2))
                .sendHtmlEmail(anyString(), anyString(), anyString());
    }

    @Test
    void missingSmtpConfigurationIsNotRecordedAsSent() throws Exception {
        DoctorProfile profile = doctor("doc-a", "Dr. Asha", "asha@example.test");
        when(appointmentRepository.findDailyEmailAppointments(any(), any(), anyList()))
                .thenReturn(List.of(appointment(76L, "doc-a", 176L, "Reason")));
        when(deliveryService.claim(profile, LocalDate.of(2026, 11, 2))).thenReturn(true);
        when(hospitalRepository.findById("hospital-1")).thenReturn(Optional.of(hospital()));
        when(emailService.sendHtmlEmail(anyString(), anyString(), anyString()))
                .thenReturn(EmailService.EmailOutcome.LOGGED_ONLY);

        scheduler.sendForDate(LocalDate.of(2026, 11, 2), List.of(profile));

        verify(deliveryService, never()).markSent(any(), any());
        verify(deliveryService).markFailed(
                profile,
                LocalDate.of(2026, 11, 2),
                "test-lease",
                "SMTP is not configured; email was not submitted",
                true
        );
    }

    private DoctorProfile doctor(String doctorId, String name, String email) {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId(doctorId);
        profile.setDoctorName(name);
        profile.setEmail(email);
        return profile;
    }

    private Appointment appointment(Long id, String doctorId, Long patientId, String reason) {
        Appointment appointment = new Appointment();
        appointment.setId(id);
        appointment.setHospitalId("hospital-1");
        appointment.setDoctorId(doctorId);
        appointment.setDoctorName("Dr. Asha");
        appointment.setPatientId(patientId);
        appointment.setAppointmentDateTime(LocalDateTime.of(2026, 11, 2, 9, 30));
        appointment.setReason(reason);
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        return appointment;
    }

    private Hospital hospital() {
        Hospital hospital = new Hospital();
        hospital.setId("hospital-1");
        hospital.setName("Aegis Hospital");
        return hospital;
    }

    private DailyDoctorEmailRun dailyRun(LocalDate date, DailyDoctorEmailRunStatus status) {
        DailyDoctorEmailRun run = new DailyDoctorEmailRun();
        run.setAppointmentDate(date);
        run.setStatus(status);
        run.setExecutionSource("CRON");
        run.setAppointmentCount(1);
        run.setDoctorCount(1);
        return run;
    }

    private DailyDoctorEmailDelivery dailyDelivery(
            DoctorProfile profile,
            LocalDate date,
            DailyDoctorEmailStatus status
    ) {
        DailyDoctorEmailDelivery delivery = new DailyDoctorEmailDelivery();
        delivery.setHospitalId(profile.getHospitalId());
        delivery.setDoctorId(profile.getDoctorId());
        delivery.setAppointmentDate(date);
        delivery.setStatus(status);
        delivery.setAppointmentCount(1);
        delivery.setAttemptCount(1);
        return delivery;
    }

    private Patient patient(String name) {
        Patient patient = new Patient();
        patient.setName(name);
        return patient;
    }
}

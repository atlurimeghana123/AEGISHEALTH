package org.aegishealth.backend;

import org.aegishealth.backend.dto.AppointmentRequest;
import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.DoctorAvailabilityRule;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.exception.AppointmentConflictException;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.aegishealth.backend.repository.DoctorAvailabilityRuleRepository;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.repository.DoctorWeeklyScheduleRepository;
import org.aegishealth.backend.repository.DoctorUnavailabilityEventRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.aegishealth.backend.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceDutyHoursUnitTest {

    private static final String HOSPITAL_ID = "hosp_1";
    private static final String DOCTOR_ID = "doctor-1";
    private static final String DOCTOR_NAME = "Dr. Duty Test";
    private static final long PATIENT_ID = 1L;

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private HospitalRepository hospitalRepository;

    @Mock
    private DoctorAvailabilityRuleRepository doctorAvailabilityRuleRepository;

    @Mock
    private DoctorProfileRepository doctorProfileRepository;

    @Mock
    private DoctorWeeklyScheduleRepository doctorWeeklyScheduleRepository;

    @Mock
    private DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository;

    @Mock
    private NotificationService notificationService;

    private AppointmentService appointmentService;
    private final List<DoctorAvailabilityRule> rules = new ArrayList<>();
    private User patient;
    private Hospital hospital;

    @BeforeEach
    void setUp() {
        appointmentService = new AppointmentService(
                appointmentRepository,
                userRepository,
                hospitalRepository,
                doctorAvailabilityRuleRepository,
                doctorProfileRepository,
                doctorWeeklyScheduleRepository,
                doctorUnavailabilityEventRepository,
                notificationService
        );
        ReflectionTestUtils.setField(appointmentService, "dailyDoctorAppointmentCapacity", 6);
        ReflectionTestUtils.setField(appointmentService, "appointmentDurationMinutes", 30);
        ReflectionTestUtils.setField(appointmentService, "appointmentTimeZone", "Asia/Kolkata");
        ReflectionTestUtils.setField(appointmentService, "autoConfirmThreshold", 5);
        ReflectionTestUtils.setField(appointmentService, "autoRejectThreshold", 15);

        patient = new User(
                "patient@test.invalid",
                "not-used",
                "Test Patient",
                Role.PATIENT,
                null,
                null
        );
        hospital = new Hospital(
                HOSPITAL_ID,
                null,
                "TEST",
                "Test Hospital",
                null,
                null,
                null,
                null,
                "APPROVED",
                null,
                null,
                null,
                null
        );

        lenient().when(userRepository.findByIdForUpdate(PATIENT_ID)).thenReturn(Optional.of(patient));
        lenient().when(hospitalRepository.findByIdForUpdate(HOSPITAL_ID)).thenReturn(Optional.of(hospital));
        lenient().when(appointmentRepository.findPatientAppointmentsOverlappingWindow(
                eq(PATIENT_ID), anyList(), any(), any()
        )).thenReturn(List.of());
        lenient().when(appointmentRepository.findDoctorAppointmentsOverlappingWindow(
                eq(HOSPITAL_ID), eq(DOCTOR_ID), eq(DOCTOR_NAME), anyList(), any(), any()
        )).thenReturn(List.of());
        lenient().when(appointmentRepository.countByHospitalIdAndAppointmentDateTimeBetweenAndStatusIn(
                eq(HOSPITAL_ID), any(), any(), anyList()
        )).thenReturn(0L);
        lenient().when(appointmentRepository.save(any(Appointment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        lenient().when(doctorAvailabilityRuleRepository.findConflictingRules(
                eq(HOSPITAL_ID), eq(DOCTOR_ID), eq(DOCTOR_NAME), any(), any()
        )).thenAnswer(invocation -> {
            LocalDateTime requestedStart = invocation.getArgument(3);
            LocalDateTime requestedEnd = invocation.getArgument(4);
            return rules.stream()
                    .filter(DoctorAvailabilityRule::isActive)
                    .filter(rule -> rule.getHospitalId().equals(HOSPITAL_ID))
                    .filter(rule -> DOCTOR_ID.equals(rule.getDoctorId()))
                    .filter(rule -> rule.getStartDateTime().isBefore(requestedEnd))
                    .filter(rule -> rule.getEndDateTime().isAfter(requestedStart))
                    .toList();
        });
        lenient().when(doctorAvailabilityRuleRepository.findRulesForDoctorInDay(
                eq(HOSPITAL_ID), eq(DOCTOR_ID), eq(DOCTOR_NAME), any(), any()
        )).thenAnswer(invocation -> {
            LocalDateTime dayStart = invocation.getArgument(3);
            LocalDateTime dayEnd = invocation.getArgument(4);
            return rules.stream()
                    .filter(DoctorAvailabilityRule::isActive)
                    .filter(rule -> rule.getHospitalId().equals(HOSPITAL_ID))
                    .filter(rule -> DOCTOR_ID.equals(rule.getDoctorId()))
                    .filter(rule -> rule.getStartDateTime().isBefore(dayEnd))
                    .filter(rule -> rule.getEndDateTime().isAfter(dayStart))
                    .toList();
        });
        lenient().when(doctorWeeklyScheduleRepository.findByHospitalIdAndDoctorId(
                eq(HOSPITAL_ID), eq(DOCTOR_ID)
        )).thenReturn(Optional.empty());
    }

    @Test
    void bookingWithinConfiguredWorkingPeriodSucceeds() {
        LocalDate date = futureDate();
        addWorkingPeriod(date.atTime(8, 0), date.atTime(14, 0));

        Appointment saved = book(date.atTime(13, 30));

        assertNotNull(saved);
        assertEquals(AppointmentStatus.CONFIRMED, saved.getStatus());
    }

    @Test
    void bookingAtFourPmIsRejectedForEightToTwoPeriod() {
        LocalDate date = futureDate();
        addWorkingPeriod(date.atTime(8, 0), date.atTime(14, 0));

        AppointmentConflictException error = assertThrows(
                AppointmentConflictException.class,
                () -> book(date.atTime(16, 0))
        );

        assertEquals("DOCTOR_UNAVAILABLE", error.getCode());
        assertEquals(
                "This time is not available because it is outside the doctor's working hours.",
                error.getMessage()
        );
    }

    @Test
    void statusReactivationExcludesTheAppointmentFromBothConflictChecks() {
        long appointmentId = 123L;
        LocalDateTime appointmentStart = futureDate().atTime(10, 0);
        Appointment appointment = new Appointment();
        appointment.setId(appointmentId);
        appointment.setPatientId(PATIENT_ID);
        appointment.setHospitalId(HOSPITAL_ID);
        appointment.setDoctorId(DOCTOR_ID);
        appointment.setDoctorName(DOCTOR_NAME);
        appointment.setAppointmentDateTime(appointmentStart);
        appointment.setStatus(AppointmentStatus.CANCELLED);

        when(appointmentRepository.findById(appointmentId))
                .thenReturn(Optional.of(appointment));
        when(appointmentRepository.findPatientAppointmentsOverlappingWindow(
                eq(PATIENT_ID), anyList(), any(), any()
        )).thenReturn(List.of(appointment));
        when(appointmentRepository.findDoctorAppointmentsOverlappingWindow(
                eq(HOSPITAL_ID), eq(DOCTOR_ID), eq(DOCTOR_NAME), anyList(), any(), any()
        )).thenReturn(List.of(appointment));

        User superAdmin = new User(
                "status-admin@test.invalid",
                "not-used",
                "Status Admin",
                Role.SUPERADMIN,
                null,
                null
        );
        Appointment updated = appointmentService.updateAppointmentStatus(
                appointmentId,
                superAdmin,
                AppointmentStatus.CONFIRMED,
                null
        );

        assertEquals(AppointmentStatus.CONFIRMED, updated.getStatus());
    }

    @Test
    void staleFullDayDemoRuleCannotExpandConfiguredDutyHours() {
        LocalDate date = futureDate();
        addWorkingPeriod(date.atStartOfDay(), date.plusDays(1).atStartOfDay());
        rules.get(0).setNotes("DEMO AVAILABILITY: full-day working hours for hourly appointment testing.");
        addWorkingPeriod(date.atTime(8, 0), date.atTime(14, 0));

        AppointmentConflictException outsideShift = assertThrows(
                AppointmentConflictException.class,
                () -> book(date.atTime(16, 0))
        );
        assertEquals("DOCTOR_UNAVAILABLE", outsideShift.getCode());

        Appointment insideShift = book(date.atTime(13, 30));
        assertNotNull(insideShift);
    }

    @Test
    void patientAvailabilityDoesNotExposeStaleFullDayDemoHoursOrSlots() {
        LocalDate date = futureDate();
        addWorkingPeriod(date.atStartOfDay(), date.plusDays(1).atStartOfDay());
        rules.get(0).setNotes("DEMO AVAILABILITY: full-day working hours for hourly appointment testing.");
        addWorkingPeriod(date.atTime(8, 0), date.atTime(14, 0));

        when(userRepository.findById(PATIENT_ID)).thenReturn(Optional.of(patient));
        when(hospitalRepository.findById(HOSPITAL_ID)).thenReturn(Optional.of(hospital));
        DoctorProfile doctorProfile = new DoctorProfile();
        doctorProfile.setHospitalId(HOSPITAL_ID);
        doctorProfile.setDoctorId(DOCTOR_ID);
        doctorProfile.setDoctorName(DOCTOR_NAME);
        when(doctorProfileRepository.findByHospitalIdAndDoctorId(
                HOSPITAL_ID, DOCTOR_ID
        )).thenReturn(Optional.of(doctorProfile));
        when(doctorAvailabilityRuleRepository.findRulesForDoctorInDay(
                eq(HOSPITAL_ID), eq(DOCTOR_ID), eq(DOCTOR_NAME), any(), any()
        )).thenReturn(rules);
        when(appointmentRepository.findPatientAppointmentsOverlappingWindow(
                eq(PATIENT_ID), anyList(), any(), any()
        )).thenReturn(List.of());
        when(appointmentRepository.findDoctorAppointmentsOverlappingWindow(
                eq(HOSPITAL_ID), eq(DOCTOR_ID), eq(DOCTOR_NAME), anyList(), any(), any()
        )).thenReturn(List.of());

        var availability = appointmentService.checkDayAvailability(
                PATIENT_ID,
                HOSPITAL_ID,
                DOCTOR_ID,
                DOCTOR_NAME,
                date
        );

        assertEquals(1, availability.workingPeriods().size());
        assertEquals("08:00", availability.workingPeriods().get(0).startTime());
        assertEquals("14:00", availability.workingPeriods().get(0).endTime());
        assertFalse(availability.slots().stream()
                .anyMatch(slot -> slot.time().startsWith("16:")));
    }

    @Test
    void appointmentMustFinishByWorkingPeriodEnd() {
        LocalDate date = futureDate();
        addWorkingPeriod(date.atTime(8, 0), date.atTime(14, 0));

        AppointmentConflictException error = assertThrows(
                AppointmentConflictException.class,
                () -> book(date.atTime(13, 45))
        );

        assertEquals("DOCTOR_UNAVAILABLE", error.getCode());
    }

    @Test
    void sameDoctorCanHaveDifferentWorkingPeriodsOnDifferentDates() {
        LocalDate firstDate = futureDate();
        LocalDate secondDate = firstDate.plusDays(1);
        addWorkingPeriod(firstDate.atTime(8, 0), firstDate.atTime(14, 0));
        addWorkingPeriod(secondDate.atTime(14, 0), secondDate.atTime(20, 0));

        Appointment nextDate = book(secondDate.atTime(16, 0));
        assertNotNull(nextDate);

        AppointmentConflictException outsideFirstDatePeriod = assertThrows(
                AppointmentConflictException.class,
                () -> book(firstDate.atTime(16, 0))
        );
        assertEquals("DOCTOR_UNAVAILABLE", outsideFirstDatePeriod.getCode());
    }

    @Test
    void overnightWorkingPeriodUsesSavedStartAndEndDates() {
        LocalDate date = futureDate();
        addWorkingPeriod(date.atTime(20, 0), date.plusDays(1).atTime(2, 0));

        Appointment afterMidnight = book(date.plusDays(1).atTime(1, 0));

        assertNotNull(afterMidnight);
    }

    @Test
    void missingWorkingPeriodFailsClosed() {
        AppointmentConflictException error = assertThrows(
                AppointmentConflictException.class,
                () -> book(futureDate().atTime(10, 0))
        );

        assertEquals("DOCTOR_UNAVAILABLE", error.getCode());
    }

    private Appointment book(LocalDateTime start) {
        AppointmentRequest request = new AppointmentRequest();
        request.setHospitalId(HOSPITAL_ID);
        request.setDoctorId(DOCTOR_ID);
        request.setDoctorName(DOCTOR_NAME);
        request.setAppointmentDateTime(start);
        request.setReason("Test");
        return appointmentService.bookAppointment(PATIENT_ID, request);
    }

    private void addWorkingPeriod(LocalDateTime start, LocalDateTime end) {
        DoctorAvailabilityRule rule = new DoctorAvailabilityRule();
        rule.setHospitalId(HOSPITAL_ID);
        rule.setDoctorId(DOCTOR_ID);
        rule.setDoctorName(DOCTOR_NAME);
        rule.setRuleType(DoctorAvailabilityRule.RuleType.WORKING_HOURS);
        rule.setStartDateTime(start);
        rule.setEndDateTime(end);
        rule.setActive(true);
        rules.add(rule);
    }

    private static LocalDate futureDate() {
        return LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(10);
    }
}

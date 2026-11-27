package org.aegishealth.backend;

import org.aegishealth.backend.controller.AppointmentController;
import org.aegishealth.backend.dto.AppointmentAvailabilityResponse;
import org.aegishealth.backend.dto.AppointmentDayAvailabilityResponse;
import org.aegishealth.backend.dto.AppointmentRequest;
import org.aegishealth.backend.dto.DoctorAvailabilityRuleRequest;
import org.aegishealth.backend.dto.DoctorWeeklyScheduleRequest;
import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.DoctorAvailabilityRule;
import org.aegishealth.backend.entity.DoctorUnavailabilityEvent;
import org.aegishealth.backend.entity.DoctorUnavailabilityType;
import org.aegishealth.backend.entity.Notification;
import org.aegishealth.backend.entity.NotificationType;
import org.aegishealth.backend.entity.DoctorProfile;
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
import org.aegishealth.backend.repository.NotificationRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "server.port=0",
        "spring.datasource.url=jdbc:h2:mem:appointment-testdb;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "aegis.jwt.secret=test-only-secret-for-aegis-health-at-least-32-bytes",
        "aegis.appointments.duration-minutes=30",
        "aegis.appointments.time-zone=Asia/Kolkata",
        "aegis.appointments.daily-doctor-capacity=6",
        "aegis.daily-doctor-email.enabled=false"
})
@AutoConfigureMockMvc(addFilters = false)
class AppointmentBookingTests {

    private static final String PATIENT_EMAIL = "patient@aegishealth.org";
    private static final String FIRST_HOSPITAL_ID = "hosp_1";
    private static final String SECOND_HOSPITAL_ID = "hosp_2";
    private static final String THIRD_HOSPITAL_ID = "hosp_3";

    @Autowired
    private AppointmentService appointmentService;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private DoctorAvailabilityRuleRepository doctorAvailabilityRuleRepository;

    @Autowired
    private DoctorProfileRepository doctorProfileRepository;

    @Autowired
    private DoctorWeeklyScheduleRepository doctorWeeklyScheduleRepository;

    @Autowired
    private DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HospitalRepository hospitalRepository;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private AppointmentController appointmentController;

    @Autowired
    private MockMvc mockMvc;

    private User firstPatient;
    private User secondPatient;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        doctorUnavailabilityEventRepository.deleteAll();
        appointmentRepository.deleteAll();
        doctorAvailabilityRuleRepository.deleteAll();
        doctorWeeklyScheduleRepository.deleteAll();
        seedWorkingHours();
        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.system(ZoneId.of("Asia/Kolkata"))
        );
        ReflectionTestUtils.setField(appointmentService, "dailyDoctorAppointmentCapacity", 6);
        firstPatient = userRepository.findByEmailIgnoreCase(PATIENT_EMAIL)
                .orElseThrow();
        secondPatient = userRepository.findByEmailIgnoreCase("booking-test-patient-2@aegishealth.org")
                .orElseGet(() -> userRepository.save(new User(
                        "booking-test-patient-2@aegishealth.org",
                        "unused-test-password",
                        "Booking Test Patient 2",
                        Role.PATIENT,
                        null,
                        null
                )));
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void patientCanBookAnAvailableAppointment() {
        Appointment saved = book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        assertNotNull(saved.getId());
        assertEquals(firstPatient.getId(), saved.getPatientId());
        assertEquals(AppointmentStatus.CONFIRMED, saved.getStatus());
        assertEquals(1, appointmentRepository.count());
    }

    @Test
    void tomorrowCanBeBookedBeforeTheIstDeadline() {
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(ist);
        LocalDate tomorrow = today.plusDays(1);
        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(today.atTime(17, 59, 59).atZone(ist).toInstant(), ist)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Deadline",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                tomorrow.atStartOfDay(),
                tomorrow.plusDays(1).atStartOfDay()
        );

        Appointment saved = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Deadline",
                tomorrow.atTime(10, 0)
        );

        assertNotNull(saved.getId());
    }

    @Test
    void tomorrowCannotBeBookedAtOrAfterTheIstDeadline() {
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(ist);
        LocalDate tomorrow = today.plusDays(1);
        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(today.atTime(18, 0).atZone(ist).toInstant(), ist)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Deadline",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                tomorrow.atStartOfDay(),
                tomorrow.plusDays(1).atStartOfDay()
        );

        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        PATIENT_EMAIL,
                        null,
                        List.of()
                )
        );
        ResponseEntity<?> response = appointmentController.bookAppointment(
                request(FIRST_HOSPITAL_ID, "Dr. Deadline", tomorrow.atTime(10, 0))
        );
        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals("APPOINTMENT_BOOKING_DEADLINE_PASSED", body.get("code"));
        assertTrue(String.valueOf(body.get("message")).contains("before 6:00 PM IST"));
        assertEquals(0, appointmentRepository.count());
    }

    @Test
    void rollingDeadlineAllowsFutureDatesOnlyUntilTheirOwnPreviousDayCutoff() {
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        LocalDate appointmentDate = LocalDate.now(ist).plusDays(4);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Rolling Deadline",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                appointmentDate.atStartOfDay(),
                appointmentDate.plusDays(1).atStartOfDay()
        );

        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(appointmentDate.minusDays(2).atTime(20, 0).atZone(ist).toInstant(), ist)
        );
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Rolling Deadline", appointmentDate.atTime(10, 0));

        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(appointmentDate.minusDays(1).atTime(17, 59).atZone(ist).toInstant(), ist)
        );
        book(secondPatient, FIRST_HOSPITAL_ID, "Dr. Rolling Deadline", appointmentDate.atTime(10, 30));

        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(appointmentDate.minusDays(1).atTime(18, 0).atZone(ist).toInstant(), ist)
        );
        AppointmentConflictException cutoffConflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(secondPatient, FIRST_HOSPITAL_ID, "Dr. Rolling Deadline", appointmentDate.atTime(11, 0))
        );
        assertEquals("APPOINTMENT_BOOKING_DEADLINE_PASSED", cutoffConflict.getCode());

        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(appointmentDate.atTime(8, 0).atZone(ist).toInstant(), ist)
        );
        AppointmentConflictException sameDayConflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(secondPatient, FIRST_HOSPITAL_ID, "Dr. Rolling Deadline", appointmentDate.atTime(11, 30))
        );
        assertEquals("APPOINTMENT_BOOKING_DEADLINE_PASSED", sameDayConflict.getCode());
        assertEquals(2, appointmentRepository.count());
    }

    @Test
    void cancelledAppointmentCannotBeReactivatedAfterItsBookingDeadline() {
        ZoneId ist = ZoneId.of("Asia/Kolkata");
        LocalDate appointmentDate = LocalDate.now(ist).plusDays(4);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Reactivation Deadline",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                appointmentDate.atStartOfDay(),
                appointmentDate.plusDays(1).atStartOfDay()
        );
        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(appointmentDate.minusDays(2).atTime(17, 0).atZone(ist).toInstant(), ist)
        );

        Appointment appointment = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Reactivation Deadline",
                appointmentDate.atTime(10, 0)
        );
        appointmentService.updateAppointmentStatus(
                appointment.getId(),
                superAdminUser(),
                AppointmentStatus.CANCELLED,
                null
        );
        ReflectionTestUtils.setField(
                appointmentService,
                "bookingClock",
                Clock.fixed(appointmentDate.minusDays(1).atTime(18, 0).atZone(ist).toInstant(), ist)
        );

        AppointmentConflictException conflict = assertThrows(
                AppointmentConflictException.class,
                () -> appointmentService.updateAppointmentStatus(
                        appointment.getId(),
                        superAdminUser(),
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        assertEquals("APPOINTMENT_BOOKING_DEADLINE_PASSED", conflict.getCode());
        assertEquals(
                AppointmentStatus.CANCELLED,
                appointmentRepository.findById(appointment.getId()).orElseThrow().getStatus()
        );
    }

    @Test
    void dailyDoctorCapacityCanBeConfiguredToFive() {
        ReflectionTestUtils.setField(appointmentService, "dailyDoctorAppointmentCapacity", 5);
        LocalDateTime firstSlot = at(8, 0);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Five Limit",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                firstSlot.toLocalDate().atStartOfDay(),
                firstSlot.toLocalDate().plusDays(1).atStartOfDay()
        );
        for (int index = 0; index < 5; index++) {
            book(
                    firstPatient,
                    FIRST_HOSPITAL_ID,
                    "Dr. Five Limit",
                    firstSlot.plusMinutes(index * 30L)
            );
        }

        AppointmentConflictException conflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        "Dr. Five Limit",
                        firstSlot.plusMinutes(5 * 30L)
                )
        );

        assertEquals("DOCTOR_DAILY_CAPACITY_REACHED", conflict.getCode());
    }

    @Test
    void dailyDoctorCapacityCountsOnlyPendingAndConfirmedBookingsAndIsReleasedByInactiveStatuses() {
        LocalDateTime firstSlot = at(8, 0);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Daily Limit",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                firstSlot.toLocalDate().atStartOfDay(),
                firstSlot.toLocalDate().plusDays(1).atStartOfDay()
        );
        List<Appointment> bookings = new java.util.ArrayList<>();
        for (int index = 0; index < 6; index++) {
            bookings.add(book(
                    firstPatient,
                    FIRST_HOSPITAL_ID,
                    "Dr. Daily Limit",
                    firstSlot.plusMinutes(index * 30L)
            ));
        }

        AppointmentConflictException capacityConflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        "Dr. Daily Limit",
                        firstSlot.plusMinutes(6 * 30L)
                )
        );
        assertEquals("DOCTOR_DAILY_CAPACITY_REACHED", capacityConflict.getCode());

        bookings.get(0).setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.saveAndFlush(bookings.get(0));
        Appointment afterCancellation = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Daily Limit",
                firstSlot.plusMinutes(6 * 30L)
        );

        afterCancellation.setStatus(AppointmentStatus.REJECTED);
        appointmentRepository.saveAndFlush(afterCancellation);
        Appointment afterRejection = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Daily Limit",
                firstSlot.plusMinutes(7 * 30L)
        );

        assertNotNull(afterRejection.getId());
        assertEquals(
                6,
                appointmentRepository.countDoctorAppointmentsForDate(
                        FIRST_HOSPITAL_ID,
                        null,
                        "Dr. Daily Limit",
                        List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED),
                        firstSlot.toLocalDate().atStartOfDay(),
                        firstSlot.toLocalDate().plusDays(1).atStartOfDay()
                )
        );
    }

    @Test
    void bookingWithinConfiguredDutyHoursSucceedsAndOutsideHoursIsRejected() {
        LocalDate workDate = at(0, 0).toLocalDate();
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-day-shift",
                "Dr. Day Shift",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(8, 0),
                workDate.atTime(14, 0)
        );

        Appointment saved = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "doctor-day-shift",
                "Dr. Day Shift",
                workDate.atTime(13, 30)
        );
        assertNotNull(saved.getId());

        AppointmentConflictException outsideHours = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        "doctor-day-shift",
                        "Dr. Day Shift",
                        workDate.atTime(16, 0)
                )
        );
        assertEquals("DOCTOR_UNAVAILABLE", outsideHours.getCode());
        assertTrue(outsideHours.getMessage().contains("outside"));
    }

    @Test
    void bookingWhoseDurationExtendsPastDutyEndIsRejected() {
        LocalDate workDate = at(0, 0).toLocalDate();
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-closing-shift",
                "Dr. Closing Shift",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(8, 0),
                workDate.atTime(14, 0)
        );

        AppointmentConflictException conflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        firstPatient,
                        FIRST_HOSPITAL_ID,
                        "doctor-closing-shift",
                        "Dr. Closing Shift",
                        workDate.atTime(13, 45)
                )
        );

        assertEquals("DOCTOR_UNAVAILABLE", conflict.getCode());
    }

    @Test
    void differentDoctorsUseTheirOwnConfiguredWorkingPeriods() {
        LocalDate workDate = at(0, 0).toLocalDate();
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-morning",
                "Dr. Morning",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(8, 0),
                workDate.atTime(14, 0)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-evening",
                "Dr. Evening",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(14, 0),
                workDate.atTime(20, 0)
        );

        Appointment eveningAppointment = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "doctor-evening",
                "Dr. Evening",
                workDate.atTime(16, 0)
        );
        assertNotNull(eveningAppointment.getId());

        AppointmentConflictException morningDoctorConflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        "doctor-morning",
                        "Dr. Morning",
                        workDate.atTime(16, 0)
                )
        );
        assertEquals("DOCTOR_UNAVAILABLE", morningDoctorConflict.getCode());
    }

    @Test
    void sameDoctorUsesOnlyTheSelectedDatesConfiguredWorkingPeriod() {
        LocalDate firstWorkDate = at(0, 0).toLocalDate();
        LocalDate secondWorkDate = firstWorkDate.plusDays(1);
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-date-specific",
                "Dr. Date Specific",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                firstWorkDate.atTime(8, 0),
                firstWorkDate.atTime(14, 0)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-date-specific",
                "Dr. Date Specific",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                secondWorkDate.atTime(14, 0),
                secondWorkDate.atTime(20, 0)
        );

        Appointment secondDateAppointment = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "doctor-date-specific",
                "Dr. Date Specific",
                secondWorkDate.atTime(16, 0)
        );
        assertNotNull(secondDateAppointment.getId());

        AppointmentConflictException firstDateConflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        "doctor-date-specific",
                        "Dr. Date Specific",
                        firstWorkDate.atTime(16, 0)
                )
        );
        assertEquals("DOCTOR_UNAVAILABLE", firstDateConflict.getCode());
    }

    @Test
    void bookingDuringAnOvernightWorkingPeriodUsesSavedTimestamps() {
        LocalDate workDate = at(0, 0).toLocalDate();
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-overnight",
                "Dr. Overnight",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(20, 0),
                workDate.plusDays(1).atTime(2, 0)
        );

        Appointment saved = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "doctor-overnight",
                "Dr. Overnight",
                workDate.plusDays(1).atTime(1, 0)
        );

        assertNotNull(saved.getId());
    }

    @Test
    void bookingApiRejectsASelectedTimeOutsideConfiguredDutyHours() throws Exception {
        LocalDate workDate = at(0, 0).toLocalDate();
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-api-shift",
                "Dr. Api Shift",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(8, 0),
                workDate.atTime(14, 0)
        );
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        PATIENT_EMAIL,
                        null,
                        List.of()
                )
        );

        mockMvc.perform(post("/api/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "hospitalId": "hosp_1",
                                  "doctorId": "doctor-api-shift",
                                  "doctorName": "Dr. Api Shift",
                                  "appointmentDateTime": "%sT16:00:00"
                                }
                                """.formatted(workDate)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DOCTOR_UNAVAILABLE"));
    }

    @Test
    void samePatientCannotBookAnotherDoctorAtTheSameTime() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        assertPatientConflict(() ->
                book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Meera", at(10, 0)));
    }

    @Test
    void samePatientCannotBookAtAnotherHospitalAtTheSameTime() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        assertPatientConflict(() ->
                book(firstPatient, SECOND_HOSPITAL_ID, "Dr. Meera", at(10, 0)));
    }

    @Test
    void samePatientCannotBookPartiallyOverlappingAppointment() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        assertPatientConflict(() ->
                book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Meera", at(10, 15)));
    }

    @Test
    void differentPatientsCannotBookSameDoctorAtOverlappingTimes() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        AppointmentConflictException conflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(secondPatient, FIRST_HOSPITAL_ID, "dr. ravi", at(10, 15))
        );

        assertEquals("DOCTOR_APPOINTMENT_CONFLICT", conflict.getCode());
    }

    @Test
    void differentDoctorsCanBookAtTheSameTimeForDifferentPatients() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        Appointment saved = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Meera",
                at(10, 0)
        );

        assertEquals(AppointmentStatus.CONFIRMED, saved.getStatus());
        assertEquals(2, appointmentRepository.count());
    }

    @Test
    void adjacentAppointmentCanStartWhenPreviousOneEnds() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));

        Appointment saved = book(
                firstPatient,
                SECOND_HOSPITAL_ID,
                "Dr. Meera",
                at(10, 30)
        );

        assertEquals(AppointmentStatus.CONFIRMED, saved.getStatus());
    }

    @Test
    void cancelledAppointmentReleasesItsSlot() {
        Appointment cancelled = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(10, 0)
        );
        cancelled.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.saveAndFlush(cancelled);

        Appointment replacement = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(10, 0)
        );

        assertEquals(AppointmentStatus.CONFIRMED, replacement.getStatus());
    }

    @Test
    void pendingAppointmentReservesItsSlot() {
        Appointment pending = new Appointment();
        pending.setPatientId(firstPatient.getId());
        pending.setHospitalId(FIRST_HOSPITAL_ID);
        pending.setDoctorName("Dr. Pending");
        pending.setAppointmentDateTime(at(10, 0));
        pending.setStatus(AppointmentStatus.PENDING);
        appointmentRepository.saveAndFlush(pending);

        assertPatientConflict(() ->
                book(firstPatient, SECOND_HOSPITAL_ID, "Dr. Meera", at(10, 15)));
    }

    @Test
    void rejectedAppointmentDoesNotReserveItsSlot() {
        Appointment rejected = new Appointment();
        rejected.setPatientId(secondPatient.getId());
        rejected.setHospitalId(FIRST_HOSPITAL_ID);
        rejected.setDoctorName("Dr. Ravi");
        rejected.setAppointmentDateTime(at(10, 0));
        rejected.setStatus(AppointmentStatus.REJECTED);
        appointmentRepository.saveAndFlush(rejected);

        AppointmentAvailabilityResponse availability = appointmentService.checkAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(10, 0)
        );

        assertTrue(availability.available());
    }

    @Test
    void cancelledAndRejectedAppointmentsCannotBeReactivatedOverGlobalPatientConflicts() {
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        Appointment otherHospitalBooking = book(
                firstPatient,
                SECOND_HOSPITAL_ID,
                "Dr. Meera",
                at(10, 15)
        );

        AppointmentConflictException cancelledConflict = assertThrows(
                AppointmentConflictException.class,
                () -> appointmentService.updateAppointmentStatus(
                        cancelled.getId(),
                        superAdminUser(),
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        assertEquals("PATIENT_APPOINTMENT_CONFLICT", cancelledConflict.getCode());
        assertEquals(AppointmentStatus.CANCELLED, appointmentRepository.findById(
                cancelled.getId()
        ).orElseThrow().getStatus());
        assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                otherHospitalBooking.getId()
        ).orElseThrow().getStatus());

        Appointment rejected = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(11, 0),
                AppointmentStatus.REJECTED
        );
        Appointment secondOtherHospitalBooking = book(
                firstPatient,
                SECOND_HOSPITAL_ID,
                "Dr. Meera",
                at(11, 15)
        );

        AppointmentConflictException rejectedConflict = assertThrows(
                AppointmentConflictException.class,
                () -> appointmentService.updateAppointmentStatus(
                        rejected.getId(),
                        superAdminUser(),
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        assertEquals("PATIENT_APPOINTMENT_CONFLICT", rejectedConflict.getCode());
        assertEquals(AppointmentStatus.REJECTED, appointmentRepository.findById(
                rejected.getId()
        ).orElseThrow().getStatus());
        assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                secondOtherHospitalBooking.getId()
        ).orElseThrow().getStatus());
    }

    @Test
    void cancelledAndRejectedAppointmentsCannotBeReactivatedOverDoctorConflicts() {
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        Appointment otherPatientBooking = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(10, 15)
        );

        AppointmentConflictException cancelledConflict = assertThrows(
                AppointmentConflictException.class,
                () -> appointmentService.updateAppointmentStatus(
                        cancelled.getId(),
                        superAdminUser(),
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        assertEquals("DOCTOR_APPOINTMENT_CONFLICT", cancelledConflict.getCode());
        assertEquals(AppointmentStatus.CANCELLED, appointmentRepository.findById(
                cancelled.getId()
        ).orElseThrow().getStatus());
        assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                otherPatientBooking.getId()
        ).orElseThrow().getStatus());

        Appointment rejected = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(11, 0),
                AppointmentStatus.REJECTED
        );
        Appointment secondOtherPatientBooking = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(11, 15)
        );

        AppointmentConflictException rejectedConflict = assertThrows(
                AppointmentConflictException.class,
                () -> appointmentService.updateAppointmentStatus(
                        rejected.getId(),
                        superAdminUser(),
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        assertEquals("DOCTOR_APPOINTMENT_CONFLICT", rejectedConflict.getCode());
        assertEquals(AppointmentStatus.REJECTED, appointmentRepository.findById(
                rejected.getId()
        ).orElseThrow().getStatus());
        assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                secondOtherPatientBooking.getId()
        ).orElseThrow().getStatus());
    }

    @Test
    void cancelledAndRejectedAppointmentsCanBeConfirmedWhenThereAreNoConflicts() {
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        Appointment confirmedCancelled = appointmentService.updateAppointmentStatus(
                cancelled.getId(),
                superAdminUser(),
                AppointmentStatus.CONFIRMED,
                null
        );
        assertEquals(AppointmentStatus.CONFIRMED, confirmedCancelled.getStatus());

        Appointment rejected = saveAppointment(
                secondPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Meera",
                at(11, 0),
                AppointmentStatus.REJECTED
        );
        Appointment confirmedRejected = appointmentService.updateAppointmentStatus(
                rejected.getId(),
                superAdminUser(),
                AppointmentStatus.CONFIRMED,
                null
        );
        assertEquals(AppointmentStatus.CONFIRMED, confirmedRejected.getStatus());
    }

    @Test
    void pendingToConfirmedAndConfirmedToCancelledPreserveSlotBehavior() {
        Appointment pending = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.PENDING
        );
        Appointment confirmed = appointmentService.updateAppointmentStatus(
                pending.getId(),
                superAdminUser(),
                AppointmentStatus.CONFIRMED,
                null
        );
        assertEquals(AppointmentStatus.CONFIRMED, confirmed.getStatus());

        Appointment cancelled = appointmentService.updateAppointmentStatus(
                confirmed.getId(),
                superAdminUser(),
                AppointmentStatus.CANCELLED,
                null
        );
        assertEquals(AppointmentStatus.CANCELLED, cancelled.getStatus());

        Appointment replacement = book(
                secondPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(10, 0)
        );
        assertEquals(AppointmentStatus.CONFIRMED, replacement.getStatus());
    }

    @Test
    void sameDoctorIdInDifferentHospitalsDoesNotCauseDoctorConflict() {
        String sharedDoctorId = "shared-doctor-across-hospitals";
        ensureDoctorProfile(FIRST_HOSPITAL_ID, sharedDoctorId, "Dr. Shared One");
        ensureDoctorProfile(SECOND_HOSPITAL_ID, sharedDoctorId, "Dr. Shared Two");
        addRule(
                FIRST_HOSPITAL_ID,
                sharedDoctorId,
                "Dr. Shared One",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                at(0, 0).toLocalDate().atStartOfDay(),
                at(0, 0).toLocalDate().plusDays(1).atStartOfDay()
        );
        addRule(
                SECOND_HOSPITAL_ID,
                sharedDoctorId,
                "Dr. Shared Two",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                at(0, 0).toLocalDate().atStartOfDay(),
                at(0, 0).toLocalDate().plusDays(1).atStartOfDay()
        );
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                sharedDoctorId,
                "Dr. Shared One",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );

        Appointment otherHospitalBooking = book(
                secondPatient,
                SECOND_HOSPITAL_ID,
                sharedDoctorId,
                "Dr. Shared Two",
                at(10, 0)
        );
        Appointment confirmed = appointmentService.updateAppointmentStatus(
                cancelled.getId(),
                superAdminUser(),
                AppointmentStatus.CONFIRMED,
                null
        );

        assertEquals(AppointmentStatus.CONFIRMED, confirmed.getStatus());
        assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                otherHospitalBooking.getId()
        ).orElseThrow().getStatus());
    }

    @Test
    void reservedAppointmentCanBeConfirmedAgain() {
        Appointment booked = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                at(10, 0)
        );

        Appointment updated = appointmentService.updateAppointmentStatus(
                booked.getId(),
                superAdminUser(),
                AppointmentStatus.CONFIRMED,
                null
        );

        assertEquals(AppointmentStatus.CONFIRMED, updated.getStatus());
    }

    @Test
    void statusUpdatePreservesHospitalAndRoleAuthorization() {
        Appointment appointment = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.PENDING
        );

        assertThrows(
                SecurityException.class,
                () -> appointmentService.updateAppointmentStatus(
                        appointment.getId(),
                        hospitalUser(SECOND_HOSPITAL_ID),
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        assertThrows(
                SecurityException.class,
                () -> appointmentService.updateAppointmentStatus(
                        appointment.getId(),
                        firstPatient,
                        AppointmentStatus.CONFIRMED,
                        null
                )
        );
        Appointment authorizedUpdate = appointmentService.updateAppointmentStatus(
                appointment.getId(),
                hospitalUser(FIRST_HOSPITAL_ID),
                AppointmentStatus.REJECTED,
                null
        );
        assertEquals(AppointmentStatus.REJECTED, authorizedUpdate.getStatus());
    }

    @Test
    void statusConflictEndpointReturnsConflictResponseWithoutChangingAppointment() {
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        book(firstPatient, SECOND_HOSPITAL_ID, "Dr. Meera", at(10, 15));
        User superAdmin = userRepository.save(new User(
                "status-conflict-admin@aegishealth.org",
                "unused-test-password",
                "Status Conflict Admin",
                Role.SUPERADMIN,
                null,
                null
        ));
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        superAdmin.getEmail(),
                        null,
                        List.of()
                )
        );

        ResponseEntity<?> response = appointmentController.updateAppointmentStatus(
                cancelled.getId(),
                Map.of("status", "CONFIRMED")
        );

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals(AppointmentStatus.CANCELLED, appointmentRepository.findById(
                cancelled.getId()
        ).orElseThrow().getStatus());
    }

    @Test
    void concurrentStatusConfirmationAndPatientBookingCannotBothReserveOverlappingTime() throws Exception {
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        try {
            Future<Boolean> confirmation = executor.submit(() ->
                    concurrentConfirm(cancelled.getId(), ready, start));
            Future<Boolean> booking = executor.submit(() ->
                    concurrentBook(
                            firstPatient,
                            SECOND_HOSPITAL_ID,
                            null,
                            "Dr. Meera",
                            at(10, 15),
                            ready,
                            start
                    ));

            ready.await();
            start.countDown();

            assertNotEquals(confirmation.get(), booking.get());
            assertEquals(1, countReservingAppointments());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void concurrentStatusConfirmationAndDoctorBookingCannotBothReserveOverlappingTime() throws Exception {
        String doctorId = "concurrent-status-doctor";
        ensureDoctorProfile(FIRST_HOSPITAL_ID, doctorId, "Dr. Concurrent Status");
        addRule(
                FIRST_HOSPITAL_ID,
                doctorId,
                "Dr. Concurrent Status",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                at(0, 0).toLocalDate().atStartOfDay(),
                at(0, 0).toLocalDate().plusDays(1).atStartOfDay()
        );
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                doctorId,
                "Dr. Concurrent Status",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        try {
            Future<Boolean> confirmation = executor.submit(() ->
                    concurrentConfirm(cancelled.getId(), ready, start));
            Future<Boolean> booking = executor.submit(() ->
                    concurrentBook(
                            secondPatient,
                            FIRST_HOSPITAL_ID,
                            doctorId,
                            "Dr. Concurrent Status",
                            at(10, 15),
                            ready,
                            start
                    ));

            ready.await();
            start.countDown();

            assertNotEquals(confirmation.get(), booking.get());
            assertEquals(1, countReservingAppointments());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void committedPatientBookingWhileReactivationWaitsForPatientLockIsDetected() throws Exception {
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                null,
                "Dr. Ravi",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        ExecutorService executor = Executors.newSingleThreadExecutor();
        AtomicReference<Future<String>> reactivationTask = new AtomicReference<>();
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);

        try {
            Long conflictingAppointmentId = transaction.execute(status -> {
                userRepository.findByIdForUpdate(firstPatient.getId())
                        .orElseThrow();
                reactivationTask.set(executor.submit(() -> {
                    try {
                        appointmentService.updateAppointmentStatus(
                                cancelled.getId(),
                                superAdminUser(),
                                AppointmentStatus.CONFIRMED,
                                null
                        );
                        return "CONFIRMED";
                    } catch (org.aegishealth.backend.exception.AppointmentConflictException conflict) {
                        return conflict.getCode();
                    }
                }));

                awaitH2LockWait();
                Appointment booking = book(
                        firstPatient,
                        SECOND_HOSPITAL_ID,
                        "Dr. Meera",
                        at(10, 15)
                );
                return booking.getId();
            });

            assertNotNull(conflictingAppointmentId);
            assertNotNull(reactivationTask.get());
            assertEquals(
                    "PATIENT_APPOINTMENT_CONFLICT",
                    reactivationTask.get().get(10, java.util.concurrent.TimeUnit.SECONDS)
            );
            assertEquals(AppointmentStatus.CANCELLED, appointmentRepository.findById(
                    cancelled.getId()
            ).orElseThrow().getStatus());
            assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                    conflictingAppointmentId
            ).orElseThrow().getStatus());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void committedDoctorBookingWhileReactivationWaitsForHospitalLockIsDetected() throws Exception {
        String doctorId = "phase9-committed-doctor-race";
        ensureDoctorProfile(FIRST_HOSPITAL_ID, doctorId, "Dr. Committed Race");
        addRule(
                FIRST_HOSPITAL_ID,
                doctorId,
                "Dr. Committed Race",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                at(0, 0).toLocalDate().atStartOfDay(),
                at(0, 0).toLocalDate().plusDays(1).atStartOfDay()
        );
        Appointment cancelled = saveAppointment(
                firstPatient,
                FIRST_HOSPITAL_ID,
                doctorId,
                "Dr. Committed Race",
                at(10, 0),
                AppointmentStatus.CANCELLED
        );
        ExecutorService executor = Executors.newSingleThreadExecutor();
        AtomicReference<Future<String>> reactivationTask = new AtomicReference<>();
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);

        try {
            Long conflictingAppointmentId = transaction.execute(status -> {
                hospitalRepository.findByIdForUpdate(FIRST_HOSPITAL_ID)
                        .orElseThrow();
                reactivationTask.set(executor.submit(() -> {
                    try {
                        appointmentService.updateAppointmentStatus(
                                cancelled.getId(),
                                superAdminUser(),
                                AppointmentStatus.CONFIRMED,
                                null
                        );
                        return "CONFIRMED";
                    } catch (org.aegishealth.backend.exception.AppointmentConflictException conflict) {
                        return conflict.getCode();
                    }
                }));

                awaitH2LockWait();
                Appointment booking = book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        doctorId,
                        "Dr. Committed Race",
                        at(10, 15)
                );
                return booking.getId();
            });

            assertNotNull(conflictingAppointmentId);
            assertNotNull(reactivationTask.get());
            assertEquals(
                    "DOCTOR_APPOINTMENT_CONFLICT",
                    reactivationTask.get().get(10, java.util.concurrent.TimeUnit.SECONDS)
            );
            assertEquals(AppointmentStatus.CANCELLED, appointmentRepository.findById(
                    cancelled.getId()
            ).orElseThrow().getStatus());
            assertEquals(AppointmentStatus.CONFIRMED, appointmentRepository.findById(
                    conflictingAppointmentId
            ).orElseThrow().getStatus());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void pastAppointmentIsRejectedWithoutCreatingARecord() {
        long initialCount = appointmentRepository.count();

        assertThrows(IllegalArgumentException.class, () ->
                book(
                        firstPatient,
                        FIRST_HOSPITAL_ID,
                        "Dr. Ravi",
                        LocalDateTime.now(ZoneId.of("Asia/Kolkata")).minusDays(1)
                ));

        assertEquals(initialCount, appointmentRepository.count());
    }

    @Test
    void simultaneousRequestsCannotDoubleBookTheSameDoctorSlot() throws Exception {
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        try {
            Future<Boolean> first = executor.submit(() ->
                    concurrentBook(firstPatient, ready, start));
            Future<Boolean> second = executor.submit(() ->
                    concurrentBook(secondPatient, ready, start));

            ready.await();
            start.countDown();

            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
            assertEquals(1, appointmentRepository.count());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void concurrentRequestsCannotExceedTheDailyDoctorCapacity() throws Exception {
        LocalDateTime firstSlot = at(8, 0);
        String doctorId = "concurrent-capacity-doctor";
        addRule(
                FIRST_HOSPITAL_ID,
                doctorId,
                "Dr. Concurrent Capacity",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                firstSlot.toLocalDate().atStartOfDay(),
                firstSlot.toLocalDate().plusDays(1).atStartOfDay()
        );
        List<User> patients = new java.util.ArrayList<>();
        for (int index = 0; index < 7; index++) {
            patients.add(userRepository.save(new User(
                    "capacity-concurrency-" + java.util.UUID.randomUUID() + "@aegishealth.org",
                    "unused-test-password",
                    "Capacity Concurrency Patient " + index,
                    Role.PATIENT,
                    null,
                    null
            )));
        }

        CountDownLatch ready = new CountDownLatch(patients.size());
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(patients.size());
        try {
            List<Future<Boolean>> results = new java.util.ArrayList<>();
            for (int index = 0; index < patients.size(); index++) {
                User patient = patients.get(index);
                LocalDateTime slot = firstSlot.plusMinutes(index * 30L);
                results.add(executor.submit(() ->
                        concurrentCapacityBook(
                                patient,
                                doctorId,
                                slot,
                                ready,
                                start
                        )));
            }

            ready.await();
            start.countDown();
            long successfulBookings = 0;
            for (Future<Boolean> result : results) {
                if (result.get()) {
                    successfulBookings++;
                }
            }

            assertEquals(6, successfulBookings);
            List<Appointment> doctorAppointments = appointmentRepository
                    .findByHospitalIdOrderByAppointmentDateTimeDesc(FIRST_HOSPITAL_ID)
                    .stream()
                    .filter(appointment -> doctorId.equals(appointment.getDoctorId()))
                    .toList();
            assertEquals(
                    6,
                    appointmentRepository.countDoctorAppointmentsForDate(
                            FIRST_HOSPITAL_ID,
                            doctorId,
                            "Dr. Concurrent Capacity",
                            List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED),
                            firstSlot.toLocalDate().atStartOfDay(),
                            firstSlot.toLocalDate().plusDays(1).atStartOfDay()
                    ),
                    doctorAppointments.stream()
                            .map(appointment -> appointment.getStatus().name())
                            .toList()
                            .toString()
            );
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void simultaneousPatientRequestsAtDifferentHospitalsCannotOverlap() throws Exception {
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        try {
            Future<Boolean> first = executor.submit(() ->
                    concurrentPatientBook(
                            FIRST_HOSPITAL_ID,
                            "Dr. Ravi",
                            ready,
                            start
                    ));
            Future<Boolean> second = executor.submit(() ->
                    concurrentPatientBook(
                            SECOND_HOSPITAL_ID,
                            "Dr. Meera",
                            ready,
                            start
                    ));

            ready.await();
            start.countDown();

            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
            assertEquals(1, appointmentRepository.count());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void bookingUsesAuthenticatedPatientRatherThanARequestSuppliedPatientId() {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        PATIENT_EMAIL,
                        null,
                        List.of()
                )
        );

        ResponseEntity<?> response = appointmentController.bookAppointment(
                request(FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0))
        );

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        Appointment saved = (Appointment) response.getBody();
        assertNotNull(saved);
        assertEquals(firstPatient.getId(), saved.getPatientId());
    }

    @Test
    void availabilityPathIsNotTreatedAsAnAppointmentId() throws Exception {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        PATIENT_EMAIL,
                        null,
                        List.of()
                )
        );

        mockMvc.perform(get("/api/appointments/availability")
                        .param("hospitalId", FIRST_HOSPITAL_ID)
                        .param("doctorName", "Dr. Route Test")
                        .param("appointmentDateTime", at(16, 0).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true));
    }

    @Test
    void dayAvailabilityReportsTheSelectedFutureShiftAsOnDuty() throws Exception {
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        PATIENT_EMAIL,
                        null,
                        List.of()
                )
        );

        mockMvc.perform(get("/api/appointments/availability/day")
                        .param("hospitalId", FIRST_HOSPITAL_ID)
                        .param("doctorName", "Dr. Ravi")
                        .param("date", LocalDate.now(ZoneId.of("Asia/Kolkata"))
                                .plusDays(2).toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dutyStatus").value("ON_DUTY"))
                .andExpect(jsonPath("$.workingPeriods.length()").value(1))
                .andExpect(jsonPath("$.slots.length()").isNumber());
    }

    @Test
    void noWorkingHoursMeansBookingIsRejected() {
        AppointmentConflictException conflict = assertThrows(
                AppointmentConflictException.class,
                () -> book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Unscheduled", at(10, 0))
        );

        assertEquals("DOCTOR_UNAVAILABLE", conflict.getCode());
    }

    @Test
    void missingDateScheduleIsReportedOffDutyWithEmptyAvailability() {
        LocalDate date = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4);

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Unscheduled",
                date
        );

        assertEquals(date.toString(), availability.date());
        assertEquals("OFF_DUTY", availability.dutyStatus());
        assertTrue(availability.workingPeriods().isEmpty());
        assertTrue(availability.slots().isEmpty());
    }

    @Test
    void recurringWeeklyScheduleGeneratesSlotsAndAllowsBookingWithinDutyHours() {
        LocalDate workDate = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3));
        saveWeeklySchedule(
                "doctor-weekly-morning",
                "Dr. Weekly Morning",
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        workDate.getDayOfWeek(),
                        LocalTime.of(9, 0),
                        LocalTime.of(13, 0)
                ))
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-morning",
                "Dr. Weekly Morning",
                workDate
        );

        assertEquals("ON_DUTY", availability.dutyStatus());
        assertEquals(
                List.of("09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"),
                availability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );
        assertTrue(availability.slots().stream().allMatch(
                AppointmentDayAvailabilityResponse.AppointmentSlot::available
        ));

        Appointment saved = book(
                firstPatient,
                FIRST_HOSPITAL_ID,
                "doctor-weekly-morning",
                "Dr. Weekly Morning",
                workDate.atTime(12, 30)
        );
        assertNotNull(saved.getId());

        AppointmentConflictException outsideSchedule = assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        secondPatient,
                        FIRST_HOSPITAL_ID,
                        "doctor-weekly-morning",
                        "Dr. Weekly Morning",
                        workDate.atTime(13, 0)
                )
        );
        assertEquals("DOCTOR_UNAVAILABLE", outsideSchedule.getCode());
    }

    @Test
    void recurringWeeklyEveningScheduleGeneratesOnlyEveningSlots() {
        LocalDate workDate = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3));
        saveWeeklySchedule(
                "doctor-weekly-evening",
                "Dr. Weekly Evening",
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        workDate.getDayOfWeek(),
                        LocalTime.of(14, 0),
                        LocalTime.of(20, 0)
                ))
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-evening",
                "Dr. Weekly Evening",
                workDate
        );

        assertEquals(
                List.of("14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
                        "17:00", "17:30", "18:00", "18:30", "19:00", "19:30"),
                availability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );
        assertTrue(availability.slots().stream().allMatch(
                AppointmentDayAvailabilityResponse.AppointmentSlot::available
        ));
    }

    @Test
    void recurringScheduleSupportsMultiplePeriodsAndDateSpecificOverride() {
        LocalDate workDate = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3));
        saveWeeklySchedule(
                "doctor-weekly-split",
                "Dr. Weekly Split",
                List.of(
                        new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                                workDate.getDayOfWeek(),
                                LocalTime.of(9, 0),
                                LocalTime.of(12, 0)
                        ),
                        new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                                workDate.getDayOfWeek(),
                                LocalTime.of(14, 0),
                                LocalTime.of(17, 0)
                        )
                )
        );

        var recurringAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-split",
                "Dr. Weekly Split",
                workDate
        );
        assertEquals(
                List.of("09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
                        "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"),
                recurringAvailability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );

        User hospitalUser = hospitalUser();
        ensureDoctorProfile("doctor-weekly-split", "Dr. Weekly Split");
        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser,
                FIRST_HOSPITAL_ID,
                "doctor-weekly-split",
                "Dr. Weekly Split",
                new DoctorAvailabilityRuleRequest(
                        "Dr. Weekly Split",
                        workDate,
                        LocalTime.of(10, 0),
                        LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.WORKING_HOURS
                )
        );

        var overriddenAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-split",
                "Dr. Weekly Split",
                workDate
        );
        assertEquals(
                List.of("10:00", "10:30"),
                overriddenAvailability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );
    }

    @Test
    void fullDayOffDutyOverrideSuppressesRecurringSchedule() {
        LocalDate workDate = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3));
        saveWeeklySchedule(
                "doctor-weekly-off",
                "Dr. Weekly Off",
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        workDate.getDayOfWeek(),
                        LocalTime.of(9, 0),
                        LocalTime.of(17, 0)
                ))
        );
        ensureDoctorProfile("doctor-weekly-off", "Dr. Weekly Off");
        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-off",
                "Dr. Weekly Off",
                new DoctorAvailabilityRuleRequest(
                        "Dr. Weekly Off",
                        workDate,
                        LocalTime.MIDNIGHT,
                        LocalTime.of(23, 59),
                        DoctorAvailabilityRule.RuleType.OFF_DUTY
                )
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-off",
                "Dr. Weekly Off",
                workDate
        );

        assertEquals("OFF_DUTY", availability.dutyStatus());
        assertTrue(availability.workingPeriods().isEmpty());
        assertTrue(availability.slots().isEmpty());
        assertThrows(
                AppointmentConflictException.class,
                () -> book(
                        firstPatient,
                        FIRST_HOSPITAL_ID,
                        "doctor-weekly-off",
                        "Dr. Weekly Off",
                        workDate.atTime(10, 0)
                )
        );
    }

    @Test
    void partialEmergencyOffDutyNotifiesOnlyOverlappingPendingAndConfirmedAppointments() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "doctor-partial-impact";
        String doctorName = "Dr. Partial Impact";
        saveWeeklySchedule(
                doctorId,
                doctorName,
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        date.getDayOfWeek(), LocalTime.of(9, 0), LocalTime.of(14, 0)
                ))
        );
        Appointment pending = saveAppointment(
                firstPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(10, 0), AppointmentStatus.PENDING
        );
        Appointment confirmed = saveAppointment(
                secondPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(10, 30), AppointmentStatus.CONFIRMED
        );
        Appointment cancelled = saveAppointment(
                firstPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(10, 45), AppointmentStatus.CANCELLED
        );
        Appointment rejected = saveAppointment(
                secondPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(10, 15), AppointmentStatus.REJECTED
        );
        Appointment touchingEnd = saveAppointment(
                secondPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(11, 0), AppointmentStatus.PENDING
        );
        Appointment outsidePeriod = saveAppointment(
                firstPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(11, 30), AppointmentStatus.CONFIRMED
        );

        User hospitalAdmin = hospitalUser();
        DoctorAvailabilityRuleRequest offDutyRequest = new DoctorAvailabilityRuleRequest(
                        null,
                        doctorName,
                        date,
                        LocalTime.of(10, 0),
                        LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.OFF_DUTY,
                        true,
                        false,
                        DoctorUnavailabilityType.EMERGENCY,
                        "Emergency leave"
                );
        appointmentService.saveHospitalDoctorAvailability(
                hospitalAdmin,
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                offDutyRequest
        );
        appointmentService.saveHospitalDoctorAvailability(
                hospitalAdmin,
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                offDutyRequest
        );

        DoctorUnavailabilityEvent event = doctorUnavailabilityEventRepository.findAll()
                .stream().findFirst().orElseThrow();
        assertEquals(2, event.getAffectedAppointmentCount());
        assertEquals(hospitalAdmin.getId(), event.getReportedByUserId());
        assertFalse(event.isFullDay());
        assertEquals(DoctorUnavailabilityType.EMERGENCY, event.getUnavailabilityType());
        assertEquals(1, doctorUnavailabilityEventRepository.count());

        List<Notification> impactedNotifications = notificationRepository.findAll().stream()
                .filter(notification -> notification.getType() == NotificationType.DOCTOR_UNAVAILABLE)
                .toList();
        assertEquals(2, impactedNotifications.size());
        assertTrue(impactedNotifications.stream()
                .anyMatch(notification -> notification.getAppointmentId().equals(pending.getId())));
        assertTrue(impactedNotifications.stream()
                .anyMatch(notification -> notification.getAppointmentId().equals(confirmed.getId())));
        assertFalse(impactedNotifications.stream()
                .anyMatch(notification -> notification.getAppointmentId().equals(cancelled.getId())));
        assertFalse(impactedNotifications.stream()
                .anyMatch(notification -> notification.getAppointmentId().equals(rejected.getId())));
        assertFalse(impactedNotifications.stream()
                .anyMatch(notification -> notification.getAppointmentId().equals(outsidePeriod.getId())));
        assertFalse(impactedNotifications.stream()
                .anyMatch(notification -> notification.getAppointmentId().equals(touchingEnd.getId())));

        pending.setStatus(AppointmentStatus.CANCELLED);
        confirmed.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.saveAndFlush(pending);
        appointmentRepository.saveAndFlush(confirmed);
        AppointmentConflictException blocked = assertThrows(
                AppointmentConflictException.class,
                () -> book(firstPatient, FIRST_HOSPITAL_ID, doctorId, doctorName, date.atTime(10, 0))
        );
        assertEquals("DOCTOR_UNAVAILABLE", blocked.getCode());
    }

    @Test
    void fullDayEmergencyOffDutyNotifiesAppointmentsAcrossTheDate() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "doctor-full-day-impact";
        String doctorName = "Dr. Full Day Impact";
        saveWeeklySchedule(
                doctorId,
                doctorName,
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        date.getDayOfWeek(), LocalTime.of(9, 0), LocalTime.of(17, 0)
                ))
        );
        Appointment morning = saveAppointment(
                firstPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(9, 0), AppointmentStatus.CONFIRMED
        );
        Appointment afternoon = saveAppointment(
                secondPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(15, 0), AppointmentStatus.PENDING
        );

        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        null,
                        doctorName,
                        date,
                        null,
                        null,
                        DoctorAvailabilityRule.RuleType.OFF_DUTY,
                        true,
                        true,
                        DoctorUnavailabilityType.PLANNED,
                        "Planned leave"
                )
        );

        DoctorUnavailabilityEvent event = doctorUnavailabilityEventRepository.findAll()
                .stream().findFirst().orElseThrow();
        assertTrue(event.isFullDay());
        assertEquals(2, event.getAffectedAppointmentCount());
        assertEquals(2, notificationRepository.findAll().stream()
                .filter(notification -> notification.getType() == NotificationType.DOCTOR_UNAVAILABLE)
                .count());
        assertTrue(notificationRepository.findByAppointmentIdOrderByCreatedAtDesc(morning.getId())
                .stream().anyMatch(notification ->
                        notification.getType() == NotificationType.DOCTOR_UNAVAILABLE));
        assertTrue(notificationRepository.findByAppointmentIdOrderByCreatedAtDesc(afternoon.getId())
                .stream().anyMatch(notification ->
                        notification.getType() == NotificationType.DOCTOR_UNAVAILABLE));
    }

    @Test
    void concurrentDuplicateOffDutyUpdatesCreateOneEventAndOneEmailPerAppointment() throws Exception {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "doctor-concurrent-off-duty";
        String doctorName = "Dr. Concurrent Off Duty";
        ensureDoctorProfile(doctorId, doctorName);
        Appointment appointment = saveAppointment(
                firstPatient, FIRST_HOSPITAL_ID, doctorId, doctorName,
                date.atTime(10, 0), AppointmentStatus.CONFIRMED
        );
        User hospitalAdmin = hospitalUser();
        DoctorAvailabilityRuleRequest request = new DoctorAvailabilityRuleRequest(
                null,
                doctorName,
                date,
                LocalTime.of(9, 0),
                LocalTime.of(11, 0),
                DoctorAvailabilityRule.RuleType.OFF_DUTY,
                true,
                false,
                DoctorUnavailabilityType.EMERGENCY,
                "Emergency leave"
        );

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<?> first = executor.submit(() -> {
                ready.countDown();
                start.await();
                appointmentService.saveHospitalDoctorAvailability(
                        hospitalAdmin, FIRST_HOSPITAL_ID, doctorId, doctorName, request
                );
                return null;
            });
            Future<?> second = executor.submit(() -> {
                ready.countDown();
                start.await();
                appointmentService.saveHospitalDoctorAvailability(
                        hospitalAdmin, FIRST_HOSPITAL_ID, doctorId, doctorName, request
                );
                return null;
            });
            ready.await();
            start.countDown();
            first.get(10, java.util.concurrent.TimeUnit.SECONDS);
            second.get(10, java.util.concurrent.TimeUnit.SECONDS);
        } finally {
            executor.shutdownNow();
        }

        assertEquals(1, doctorUnavailabilityEventRepository.count());
        List<Notification> emails = notificationRepository.findByAppointmentIdOrderByCreatedAtDesc(
                appointment.getId()
        ).stream()
                .filter(notification -> notification.getType() == NotificationType.DOCTOR_UNAVAILABLE)
                .toList();
        assertEquals(1, emails.size());
        assertTrue(emails.get(0).getIdempotencyKey()
                .contains(":appointment:" + appointment.getId()));
    }

    @Test
    void configuredWeeklyScheduleWithoutWorkOnSelectedDayIsOffDuty() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        LocalDate scheduledDate = nextWeekday(workDate);
        LocalDate unscheduledDate = scheduledDate.plusDays(1);
        saveWeeklySchedule(
                "doctor-weekly-days",
                "Dr. Weekly Days",
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        scheduledDate.getDayOfWeek(),
                        LocalTime.of(14, 0),
                        LocalTime.of(20, 0)
                ))
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-weekly-days",
                "Dr. Weekly Days",
                unscheduledDate
        );

        assertEquals("OFF_DUTY", availability.dutyStatus());
        assertTrue(availability.workingPeriods().isEmpty());
        assertTrue(availability.slots().isEmpty());
    }

    private void saveWeeklySchedule(
            String doctorId,
            String doctorName,
            List<DoctorWeeklyScheduleRequest.WeeklyPeriod> periods
    ) {
        saveWeeklySchedule(FIRST_HOSPITAL_ID, doctorId, doctorName, periods);
    }

    private void saveWeeklySchedule(
            String hospitalId,
            String doctorId,
            String doctorName,
            List<DoctorWeeklyScheduleRequest.WeeklyPeriod> periods
    ) {
        ensureDoctorProfile(hospitalId, doctorId, doctorName);
        appointmentService.saveHospitalDoctorWeeklySchedule(
                hospitalUser(hospitalId),
                hospitalId,
                doctorId,
                new DoctorWeeklyScheduleRequest(doctorName, periods)
        );
    }

    private User hospitalUser() {
        return hospitalUser(FIRST_HOSPITAL_ID);
    }

    private User hospitalUser(String hospitalId) {
        String email = "schedule-admin-" + hospitalId + "@aegishealth.org";
        return userRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> userRepository.save(new User(
                        email,
                        "unused-test-password",
                        "Schedule Hospital",
                        Role.HOSPITAL,
                        hospitalId,
                        null
                )));
    }

    private User superAdminUser() {
        return new User(
                "status-admin@aegishealth.org",
                "unused-test-password",
                "Status Admin",
                Role.SUPERADMIN,
                null,
                null
        );
    }

    private Appointment saveAppointment(
            User patient,
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime start,
            AppointmentStatus status
    ) {
        Appointment appointment = new Appointment();
        appointment.setPatientId(patient.getId());
        appointment.setHospitalId(hospitalId);
        appointment.setDoctorId(doctorId);
        appointment.setDoctorName(doctorName);
        appointment.setAppointmentDateTime(start);
        appointment.setStatus(status);
        return appointmentRepository.saveAndFlush(appointment);
    }

    private long countReservingAppointments() {
        return appointmentRepository.findAll().stream()
                .filter(appointment ->
                        appointment.getStatus() == AppointmentStatus.PENDING
                                || appointment.getStatus() == AppointmentStatus.CONFIRMED
                )
                .count();
    }

    private void ensureDoctorProfile(String doctorId, String doctorName) {
        ensureDoctorProfile(FIRST_HOSPITAL_ID, doctorId, doctorName);
    }

    private void ensureDoctorProfile(
            String hospitalId,
            String doctorId,
            String doctorName
    ) {
        if (doctorProfileRepository.findByHospitalIdAndDoctorId(hospitalId, doctorId).isPresent()) {
            return;
        }
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId(hospitalId);
        profile.setDoctorId(doctorId);
        profile.setDoctorName(doctorName);
        doctorProfileRepository.save(profile);
    }

    private static LocalDate nextWeekday(LocalDate date) {
        return date.plusDays((DayOfWeek.MONDAY.getValue() - date.getDayOfWeek().getValue() + 7) % 7);
    }

    @Test
    void workingHoursMustCoverTheEntireAppointment() {
        LocalDateTime workingPeriodStart = at(10, 0);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Partial",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workingPeriodStart,
                workingPeriodStart.plusMinutes(15)
        );

        AppointmentAvailabilityResponse availability = appointmentService.checkAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Partial",
                workingPeriodStart
        );

        assertFalse(availability.available());
    }

    @Test
    void appointmentMustEndByDutyPeriodEnd() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2);
        LocalDateTime workStart = workDate.atTime(9, 0);
        LocalDateTime workEnd = workDate.atTime(17, 0);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Day Shift",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workStart,
                workEnd
        );

        AppointmentAvailabilityResponse validLastSlot = appointmentService.checkAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Day Shift",
                workDate.atTime(16, 30)
        );
        AppointmentAvailabilityResponse extendsPastDuty = appointmentService.checkAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Day Shift",
                workDate.atTime(16, 45)
        );

        assertTrue(validLastSlot.available());
        assertFalse(extendsPastDuty.available());
        assertTrue(extendsPastDuty.message().contains("not available"));
    }

    @Test
    void afternoonShiftSlotsStayWithinTwoToFourDutyHours() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Afternoon",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(14, 0),
                workDate.atTime(16, 0)
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Afternoon",
                workDate
        );

        assertEquals(4, dayAvailability.slots().size());
        assertEquals("14:00", dayAvailability.slots().get(0).time());
        assertEquals("15:30", dayAvailability.slots().get(3).time());
        assertTrue(dayAvailability.slots().stream().allMatch(slot ->
                slot.available() && slot.time().compareTo("16:00") < 0));
        assertEquals(
                List.of("14:00", "14:30", "15:00", "15:30"),
                dayAvailability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );
    }

    @Test
    void slotsAreAnchoredToTheConfiguredWorkingPeriodStart() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Offset Shift",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 15),
                workDate.atTime(13, 15)
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Offset Shift",
                workDate
        );

        assertEquals(
                List.of("09:15", "09:45", "10:15", "10:45", "11:15", "11:45", "12:15", "12:45"),
                dayAvailability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );
        assertTrue(dayAvailability.slots().stream().allMatch(
                AppointmentDayAvailabilityResponse.AppointmentSlot::available
        ));
    }

    @Test
    void multipleWorkingPeriodsForTheSameDoctorAndDateArePreserved() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        User hospitalUser = new User(
                "schedule-periods@aegishealth.org",
                "unused-test-password",
                "Schedule Hospital",
                Role.HOSPITAL,
                FIRST_HOSPITAL_ID,
                null
        );
        ensureDoctorProfile("doctor-split-shift", "Dr. Split Shift");
        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser,
                FIRST_HOSPITAL_ID,
                "doctor-split-shift",
                "Dr. Split Shift",
                new DoctorAvailabilityRuleRequest(
                        "Dr. Split Shift",
                        workDate,
                        java.time.LocalTime.of(9, 0),
                        java.time.LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.WORKING_HOURS
                )
        );
        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser,
                FIRST_HOSPITAL_ID,
                "doctor-split-shift",
                "Dr. Split Shift",
                new DoctorAvailabilityRuleRequest(
                        "Dr. Split Shift",
                        workDate,
                        java.time.LocalTime.of(13, 0),
                        java.time.LocalTime.of(15, 0),
                        DoctorAvailabilityRule.RuleType.WORKING_HOURS
                )
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-split-shift",
                "Dr. Split Shift",
                workDate
        );

        assertEquals(2, dayAvailability.workingPeriods().size());
        assertEquals(
                List.of("09:00", "09:30", "10:00", "10:30", "13:00", "13:30", "14:00", "14:30"),
                dayAvailability.slots().stream()
                        .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time)
                        .toList()
        );
    }

    @Test
    void futureSurgeryBlocksOnlyItsConflictingAppointments() {
        LocalDateTime surgeryStart = at(10, 0);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                DoctorAvailabilityRule.RuleType.SURGERY,
                surgeryStart,
                surgeryStart.plusMinutes(45)
        );

        AppointmentAvailabilityResponse duringSurgery = appointmentService.checkAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                surgeryStart
        );
        AppointmentAvailabilityResponse afterSurgery = appointmentService.checkAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                surgeryStart.plusMinutes(45)
        );

        assertFalse(duringSurgery.available());
        assertTrue(afterSurgery.available());
    }

    @Test
    void daySlotsExplainRecordedSurgeryConflicts() {
        LocalDateTime surgeryStart = at(10, 0);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                DoctorAvailabilityRule.RuleType.SURGERY,
                surgeryStart,
                surgeryStart.plusMinutes(45)
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                surgeryStart.toLocalDate()
        );
        var conflictingSlot = dayAvailability.slots().stream()
                .filter(slot -> slot.time().equals("10:00"))
                .findFirst()
                .orElseThrow();

        assertFalse(conflictingSlot.available());
        assertEquals(
                "This time is not available because it overlaps a recorded surgery.",
                conflictingSlot.message()
        );
    }

    @Test
    void manualBlockPreventsBookingWithoutMarkingDoctorInSurgery() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Manual Block",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 0),
                workDate.atTime(17, 0)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Manual Block",
                DoctorAvailabilityRule.RuleType.BLOCKED,
                workDate.atTime(10, 0),
                workDate.atTime(11, 0)
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Manual Block",
                workDate
        );
        var blockedSlot = dayAvailability.slots().stream()
                .filter(slot -> slot.time().equals("10:00"))
                .findFirst()
                .orElseThrow();
        AppointmentAvailabilityResponse bookingAvailability =
                appointmentService.checkAvailability(
                        firstPatient.getId(),
                        FIRST_HOSPITAL_ID,
                        "Dr. Manual Block",
                        workDate.atTime(10, 0)
                );

        assertEquals("ON_DUTY", dayAvailability.dutyStatus());
        assertFalse(blockedSlot.available());
        assertEquals(
                "This time is not available because it overlaps a recorded blocked period.",
                blockedSlot.message()
        );
        assertFalse(bookingAvailability.available());
        assertTrue(dayAvailability.unavailablePeriods().stream()
                .anyMatch(period -> period.startTime().equals("10:00")
                        && period.endTime().equals("11:00")));
    }

    @Test
    void currentSurgeryIsReportedForTheSelectedDateRatherThanAnotherDate() {
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Kolkata"));
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                now.toLocalDate().atStartOfDay(),
                now.toLocalDate().plusDays(1).atStartOfDay()
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                DoctorAvailabilityRule.RuleType.SURGERY,
                now.minusHours(1),
                now.plusHours(1)
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                now.toLocalDate()
        );

        assertEquals("IN_SURGERY", dayAvailability.dutyStatus());
    }

    @Test
    void fullDaySurgeryIsReportedAndBlocksEveryAppointmentSlot() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4);
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-full-surgery",
                "Dr. Full Surgery",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 0),
                workDate.atTime(12, 0)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-full-surgery",
                "Dr. Full Surgery",
                DoctorAvailabilityRule.RuleType.SURGERY,
                workDate.atTime(8, 0),
                workDate.atTime(13, 0)
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-full-surgery",
                "Dr. Full Surgery",
                workDate
        );

        assertEquals("IN_SURGERY", availability.dutyStatus());
        assertFalse(availability.slots().isEmpty());
        assertTrue(availability.slots().stream().noneMatch(
                AppointmentDayAvailabilityResponse.AppointmentSlot::available
        ));
    }

    @Test
    void partialDaySurgeryKeepsOtherWorkingSlotsAvailable() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4);
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-partial-surgery",
                "Dr. Partial Surgery",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 0),
                workDate.atTime(12, 0)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-partial-surgery",
                "Dr. Partial Surgery",
                DoctorAvailabilityRule.RuleType.SURGERY,
                workDate.atTime(10, 0),
                workDate.atTime(11, 0)
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-partial-surgery",
                "Dr. Partial Surgery",
                workDate
        );

        assertEquals("IN_SURGERY", availability.dutyStatus());
        assertTrue(availability.slots().stream().anyMatch(slot ->
                slot.time().equals("09:00") && slot.available()));
        assertTrue(availability.slots().stream().anyMatch(slot ->
                slot.time().equals("10:00") && !slot.available()
                        && slot.message().contains("surgery")));
        assertTrue(availability.slots().stream().anyMatch(slot ->
                slot.time().equals("11:00") && slot.available()));
    }

    @Test
    void partialDayOffDutyBlocksOnlyTheAffectedWorkingPeriods() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4);
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-partial-off-duty",
                "Dr. Partial Off Duty",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 0),
                workDate.atTime(12, 0)
        );
        addRule(
                FIRST_HOSPITAL_ID,
                "doctor-partial-off-duty",
                "Dr. Partial Off Duty",
                DoctorAvailabilityRule.RuleType.OFF_DUTY,
                workDate.atTime(10, 0),
                workDate.atTime(11, 0)
        );

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "doctor-partial-off-duty",
                "Dr. Partial Off Duty",
                workDate
        );

        assertEquals("ON_DUTY", availability.dutyStatus());
        assertTrue(availability.slots().stream().anyMatch(slot ->
                slot.time().equals("09:00") && slot.available()));
        assertTrue(availability.slots().stream().anyMatch(slot ->
                slot.time().equals("10:00") && !slot.available()
                        && slot.message().contains("off duty")));
        assertTrue(availability.slots().stream().anyMatch(slot ->
                slot.time().equals("11:00") && slot.available()));
    }

    @Test
    void currentOffDutyStatusDoesNotBlockASeparateFutureWorkingShift() {
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Kolkata"));
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                DoctorAvailabilityRule.RuleType.OFF_DUTY,
                now.minusHours(1),
                now.plusHours(1)
        );

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Ravi",
                LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2)
        );

        assertEquals("ON_DUTY", dayAvailability.dutyStatus());
        assertTrue(dayAvailability.slots().stream()
                .anyMatch(slot -> slot.time().equals("10:00") && slot.available()));
    }

    @Test
    void oneBookedSlotDoesNotMarkTheDoctorOffDuty() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Partially Booked",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 0),
                workDate.atTime(11, 0)
        );
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Partially Booked", workDate.atTime(9, 0));

        var dayAvailability = appointmentService.checkDayAvailability(
                secondPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Partially Booked",
                workDate
        );

        assertEquals("ON_DUTY", dayAvailability.dutyStatus());
        assertTrue(dayAvailability.slots().stream().anyMatch(slot ->
                slot.time().equals("09:00") && !slot.available()));
        assertTrue(dayAvailability.slots().stream().anyMatch(slot ->
                slot.time().equals("09:30") && slot.available()));
    }

    @Test
    void fullyBookedFutureShiftIsReportedUnavailable() {
        LocalDate workDate = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2);
        addRule(
                FIRST_HOSPITAL_ID,
                "Dr. Fully Booked",
                DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                workDate.atTime(9, 0),
                workDate.atTime(10, 0)
        );
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Fully Booked", workDate.atTime(9, 0));
        book(secondPatient, FIRST_HOSPITAL_ID, "Dr. Fully Booked", workDate.atTime(9, 30));

        var dayAvailability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "Dr. Fully Booked",
                workDate
        );

        assertEquals("UNAVAILABLE", dayAvailability.dutyStatus());
        assertTrue(dayAvailability.slots().stream().noneMatch(slot -> slot.available()));
    }

    @Test
    void hospitalSavedDateScheduleIsVisibleOnlyForItsHospitalAndDoctorId() {
        LocalDate date = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        User hospitalUser = new User(
                "schedule-hospital@aegishealth.org",
                "unused-test-password",
                "Schedule Hospital",
                Role.HOSPITAL,
                FIRST_HOSPITAL_ID,
                null
        );
        ensureDoctorProfile("stable-doctor-1", "Dr. Schedule");
        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser,
                FIRST_HOSPITAL_ID,
                "stable-doctor-1",
                "Dr. Schedule",
                new DoctorAvailabilityRuleRequest(
                        "Dr. Schedule",
                        date,
                        java.time.LocalTime.of(9, 0),
                        java.time.LocalTime.of(17, 0),
                        DoctorAvailabilityRule.RuleType.WORKING_HOURS
                )
        );
        DoctorAvailabilityRule otherHospitalRule = new DoctorAvailabilityRule();
        otherHospitalRule.setHospitalId(SECOND_HOSPITAL_ID);
        otherHospitalRule.setDoctorId("stable-doctor-1");
        otherHospitalRule.setDoctorName("Dr. Schedule");
        otherHospitalRule.setRuleType(DoctorAvailabilityRule.RuleType.WORKING_HOURS);
        otherHospitalRule.setStartDateTime(date.atTime(14, 0));
        otherHospitalRule.setEndDateTime(date.atTime(16, 0));
        doctorAvailabilityRuleRepository.saveAndFlush(otherHospitalRule);

        var availability = appointmentService.checkDayAvailability(
                firstPatient.getId(),
                FIRST_HOSPITAL_ID,
                "stable-doctor-1",
                "Dr. Schedule",
                date
        );

        assertEquals(1, availability.workingPeriods().size());
        assertEquals("09:00", availability.workingPeriods().get(0).startTime());
        assertEquals("17:00", availability.workingPeriods().get(0).endTime());
    }

    @Test
    void hospitalCanRetrieveAndUpdateItsSavedDateRuleWithoutCreatingDuplicates() {
        LocalDate date = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(3);
        ensureDoctorProfile("admin-rule-doctor", "Dr. Admin Rule");
        User hospitalAdmin = hospitalUser();

        DoctorAvailabilityRule created = appointmentService.saveHospitalDoctorAvailability(
                hospitalAdmin,
                FIRST_HOSPITAL_ID,
                "admin-rule-doctor",
                "Dr. Admin Rule",
                new DoctorAvailabilityRuleRequest(
                        "Dr. Admin Rule",
                        date,
                        LocalTime.of(10, 0),
                        LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.SURGERY
                )
        );
        var savedRules = appointmentService.getHospitalDoctorAvailabilityRules(
                hospitalAdmin, FIRST_HOSPITAL_ID, "admin-rule-doctor"
        );
        assertEquals(1, savedRules.size());
        assertEquals(created.getId(), savedRules.get(0).ruleId());

        appointmentService.saveHospitalDoctorAvailability(
                hospitalAdmin,
                FIRST_HOSPITAL_ID,
                "admin-rule-doctor",
                "Dr. Admin Rule",
                new DoctorAvailabilityRuleRequest(
                        created.getId(),
                        "Dr. Admin Rule",
                        date,
                        LocalTime.of(11, 0),
                        LocalTime.of(12, 0),
                        DoctorAvailabilityRule.RuleType.SURGERY,
                        true
                )
        );

        var updatedRules = appointmentService.getHospitalDoctorAvailabilityRules(
                hospitalAdmin, FIRST_HOSPITAL_ID, "admin-rule-doctor"
        );
        assertEquals(1, updatedRules.size());
        assertEquals(created.getId(), updatedRules.get(0).ruleId());
        assertEquals(LocalTime.of(11, 0), updatedRules.get(0).startTime());
        assertThrows(
                SecurityException.class,
                () -> appointmentService.getHospitalDoctorAvailabilityRules(
                        new User(
                                "other-admin@aegishealth.org",
                                "unused-test-password",
                                "Other Hospital",
                                Role.HOSPITAL,
                                SECOND_HOSPITAL_ID,
                                null
                        ),
                        FIRST_HOSPITAL_ID,
                        "admin-rule-doctor"
                )
        );
    }

    @Test
    void deactivatedSurgeryRuleIsPersistedButNoLongerBlocksAvailability() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "deactivated-surgery-doctor";
        String doctorName = "Dr. Deactivated Surgery";
        saveWeeklySchedule(
                doctorId,
                doctorName,
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        date.getDayOfWeek(), LocalTime.of(9, 0), LocalTime.of(12, 0)
                ))
        );
        DoctorAvailabilityRule surgery = appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        doctorName, date, LocalTime.of(10, 0), LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.SURGERY
                )
        );
        var before = appointmentService.checkDayAvailability(
                firstPatient.getId(), FIRST_HOSPITAL_ID, doctorId, doctorName, date
        );
        assertFalse(before.slots().stream()
                .filter(slot -> slot.time().equals("10:00"))
                .findFirst().orElseThrow().available());

        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        surgery.getId(), doctorName, date, LocalTime.of(10, 0),
                        LocalTime.of(11, 0), DoctorAvailabilityRule.RuleType.SURGERY, false
                )
        );
        var reloadedRule = appointmentService.getHospitalDoctorAvailabilityRules(
                hospitalUser(), FIRST_HOSPITAL_ID, doctorId
        ).get(0);
        var after = appointmentService.checkDayAvailability(
                firstPatient.getId(), FIRST_HOSPITAL_ID, doctorId, doctorName, date
        );

        assertFalse(reloadedRule.active());
        assertTrue(after.slots().stream()
                .filter(slot -> slot.time().equals("10:00"))
                .findFirst().orElseThrow().available());
        assertEquals(1, doctorAvailabilityRuleRepository
                .findByHospitalIdAndDoctorIdOrderByStartDateTimeAsc(
                        FIRST_HOSPITAL_ID, doctorId
                ).size());
    }

    @Test
    void deactivatedOffDutyRuleIsPersistedButNoLongerBlocksAvailability() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "deactivated-off-duty-doctor";
        String doctorName = "Dr. Deactivated Off Duty";
        saveWeeklySchedule(
                doctorId,
                doctorName,
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        date.getDayOfWeek(), LocalTime.of(9, 0), LocalTime.of(12, 0)
                ))
        );
        DoctorAvailabilityRule offDuty = appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        doctorName, date, LocalTime.of(10, 0), LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.OFF_DUTY
                )
        );
        var before = appointmentService.checkDayAvailability(
                firstPatient.getId(), FIRST_HOSPITAL_ID, doctorId, doctorName, date
        );
        assertFalse(before.slots().stream()
                .filter(slot -> slot.time().equals("10:00"))
                .findFirst().orElseThrow().available());

        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        offDuty.getId(), doctorName, date, LocalTime.of(10, 0),
                        LocalTime.of(11, 0), DoctorAvailabilityRule.RuleType.OFF_DUTY, false
                )
        );
        var after = appointmentService.checkDayAvailability(
                firstPatient.getId(), FIRST_HOSPITAL_ID, doctorId, doctorName, date
        );

        assertTrue(after.slots().stream()
                .filter(slot -> slot.time().equals("10:00"))
                .findFirst().orElseThrow().available());
        assertFalse(appointmentService.getHospitalDoctorAvailabilityRules(
                hospitalUser(), FIRST_HOSPITAL_ID, doctorId
        ).get(0).active());
    }

    @Test
    void deactivatedWorkingHoursOverrideRestoresWeeklyScheduleAfterReload() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "deactivated-override-doctor";
        String doctorName = "Dr. Deactivated Override";
        saveWeeklySchedule(
                doctorId,
                doctorName,
                List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                        date.getDayOfWeek(), LocalTime.of(9, 0), LocalTime.of(12, 0)
                ))
        );
        DoctorAvailabilityRule override = appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        doctorName, date, LocalTime.of(10, 0), LocalTime.of(11, 0),
                        DoctorAvailabilityRule.RuleType.WORKING_HOURS
                )
        );
        var overridden = appointmentService.checkDayAvailability(
                firstPatient.getId(), FIRST_HOSPITAL_ID, doctorId, doctorName, date
        );
        assertEquals(List.of("10:00", "10:30"), overridden.slots().stream()
                .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time).toList());

        appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(),
                FIRST_HOSPITAL_ID,
                doctorId,
                doctorName,
                new DoctorAvailabilityRuleRequest(
                        override.getId(), doctorName, date, LocalTime.of(10, 0),
                        LocalTime.of(11, 0), DoctorAvailabilityRule.RuleType.WORKING_HOURS, false
                )
        );
        var reloadedRule = appointmentService.getHospitalDoctorAvailabilityRules(
                hospitalUser(), FIRST_HOSPITAL_ID, doctorId
        ).get(0);
        var restored = appointmentService.checkDayAvailability(
                firstPatient.getId(), FIRST_HOSPITAL_ID, doctorId, doctorName, date
        );

        assertFalse(reloadedRule.active());
        assertEquals(List.of(
                "09:00", "09:30", "10:00", "10:30", "11:00", "11:30"
        ), restored.slots().stream()
                .map(AppointmentDayAvailabilityResponse.AppointmentSlot::time).toList());
    }

    @Test
    void sameDoctorIdHasIsolatedSchedulesAndRulesAcrossThreeHospitals() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String doctorId = "hospital-scoped-doctor";
        List<String> hospitalIds = List.of(
                FIRST_HOSPITAL_ID, SECOND_HOSPITAL_ID, THIRD_HOSPITAL_ID
        );
        List<String> doctorNames = List.of(
                "Dr. Hospital One", "Dr. Hospital Two", "Dr. Hospital Three"
        );
        List<LocalTime> starts = List.of(
                LocalTime.of(9, 0), LocalTime.of(12, 0), LocalTime.of(15, 0)
        );

        for (int index = 0; index < hospitalIds.size(); index++) {
            String hospitalId = hospitalIds.get(index);
            String doctorName = doctorNames.get(index);
            LocalTime start = starts.get(index);
            saveWeeklySchedule(
                    hospitalId,
                    doctorId,
                    doctorName,
                    List.of(new DoctorWeeklyScheduleRequest.WeeklyPeriod(
                            date.getDayOfWeek(), start, start.plusHours(2)
                    ))
            );
            appointmentService.saveHospitalDoctorAvailability(
                    hospitalUser(hospitalId),
                    hospitalId,
                    doctorId,
                    doctorName,
                    new DoctorAvailabilityRuleRequest(
                            doctorName, date, start.plusMinutes(30), start.plusHours(1),
                            DoctorAvailabilityRule.RuleType.SURGERY
                    )
            );
        }

        for (int index = 0; index < hospitalIds.size(); index++) {
            String hospitalId = hospitalIds.get(index);
            String doctorName = doctorNames.get(index);
            String expectedStart = starts.get(index).toString();
            String expectedSurgerySlot = starts.get(index).plusMinutes(30).toString();
            var persistedSchedule = appointmentService.getHospitalDoctorWeeklySchedule(
                    hospitalUser(hospitalId), hospitalId, doctorId
            );
            var availability = appointmentService.checkDayAvailability(
                    firstPatient.getId(), hospitalId, doctorId, doctorName, date
            );
            var rules = appointmentService.getHospitalDoctorAvailabilityRules(
                    hospitalUser(hospitalId), hospitalId, doctorId
            );

            assertEquals(expectedStart, availability.workingPeriods().get(0).startTime());
            assertEquals(expectedStart, persistedSchedule.periods().get(0).startTime().toString());
            assertEquals(1, rules.size());
            assertEquals(hospitalId, doctorProfileRepository
                    .findByHospitalIdAndDoctorId(hospitalId, doctorId)
                    .orElseThrow().getHospitalId());
            assertTrue(availability.slots().stream()
                    .filter(slot -> slot.time().equals(expectedSurgerySlot))
                    .findFirst().orElseThrow().message().contains("surgery"));
        }

        assertThrows(
                SecurityException.class,
                () -> appointmentService.getHospitalDoctorAvailabilityRules(
                        hospitalUser(FIRST_HOSPITAL_ID), SECOND_HOSPITAL_ID, doctorId
                )
        );
        assertThrows(
                SecurityException.class,
                () -> appointmentService.saveHospitalDoctorAvailability(
                        hospitalUser(FIRST_HOSPITAL_ID),
                        SECOND_HOSPITAL_ID,
                        doctorId,
                        doctorNames.get(1),
                        new DoctorAvailabilityRuleRequest(
                                doctorNames.get(1), date, LocalTime.of(13, 0),
                                LocalTime.of(13, 30), DoctorAvailabilityRule.RuleType.SURGERY
                        )
                )
        );
    }

    @Test
    void unknownAndCrossHospitalDoctorsAreRejectedForAvailabilityAndRuleManagement() {
        LocalDate date = nextWeekday(LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4));
        String h2DoctorId = "only-hospital-two-doctor";
        String h2DoctorName = "Dr. Only Hospital Two";
        ensureDoctorProfile(SECOND_HOSPITAL_ID, h2DoctorId, h2DoctorName);
        DoctorAvailabilityRule savedRule = appointmentService.saveHospitalDoctorAvailability(
                hospitalUser(SECOND_HOSPITAL_ID),
                SECOND_HOSPITAL_ID,
                h2DoctorId,
                h2DoctorName,
                new DoctorAvailabilityRuleRequest(
                        h2DoctorName, date, LocalTime.of(9, 0), LocalTime.of(10, 0),
                        DoctorAvailabilityRule.RuleType.SURGERY
                )
        );
        long beforeUnknownCreate = doctorAvailabilityRuleRepository.count();
        assertThrows(
                IllegalArgumentException.class,
                () -> appointmentService.checkDayAvailability(
                        firstPatient.getId(), FIRST_HOSPITAL_ID, "missing-doctor",
                        "Dr. Missing", date
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> appointmentService.checkAvailability(
                        firstPatient.getId(),
                        FIRST_HOSPITAL_ID,
                        "missing-doctor",
                        "Dr. Missing",
                        date.atTime(10, 0)
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> appointmentService.checkDayAvailability(
                        firstPatient.getId(), FIRST_HOSPITAL_ID, h2DoctorId,
                        h2DoctorName, date
                )
        );
        assertThrows(
                IllegalArgumentException.class,
                () -> appointmentService.saveHospitalDoctorAvailability(
                        hospitalUser(FIRST_HOSPITAL_ID),
                        FIRST_HOSPITAL_ID,
                        "missing-doctor",
                        "Dr. Missing",
                        new DoctorAvailabilityRuleRequest(
                                "Dr. Missing", date, LocalTime.of(10, 0),
                                LocalTime.of(11, 0), DoctorAvailabilityRule.RuleType.SURGERY
                        )
                )
        );
        assertEquals(beforeUnknownCreate, doctorAvailabilityRuleRepository.count());

        String otherDoctorId = "other-hospital-two-doctor";
        String otherDoctorName = "Dr. Other Hospital Two";
        ensureDoctorProfile(SECOND_HOSPITAL_ID, otherDoctorId, otherDoctorName);
        assertThrows(
                IllegalArgumentException.class,
                () -> appointmentService.saveHospitalDoctorAvailability(
                        hospitalUser(SECOND_HOSPITAL_ID),
                        SECOND_HOSPITAL_ID,
                        otherDoctorId,
                        otherDoctorName,
                        new DoctorAvailabilityRuleRequest(
                                savedRule.getId(), otherDoctorName, date, LocalTime.of(11, 0),
                                LocalTime.of(12, 0), DoctorAvailabilityRule.RuleType.SURGERY
                        )
                )
        );
        DoctorAvailabilityRule unchanged = doctorAvailabilityRuleRepository.findById(
                savedRule.getId()
        ).orElseThrow();
        assertEquals(LocalTime.of(9, 0), unchanged.getStartDateTime().toLocalTime());
        assertEquals(h2DoctorId, unchanged.getDoctorId());
    }

    @Test
    void dailyAvailabilityEndpointRejectsUnknownAndCrossHospitalDoctorIds() throws Exception {
        LocalDate date = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(4);
        String h2DoctorId = "api-only-hospital-two-doctor";
        ensureDoctorProfile(SECOND_HOSPITAL_ID, h2DoctorId, "Dr. API Hospital Two");
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        PATIENT_EMAIL, null, List.of()
                )
        );

        mockMvc.perform(get("/api/appointments/availability/day")
                        .param("hospitalId", FIRST_HOSPITAL_ID)
                        .param("doctorId", "unknown-api-doctor")
                        .param("doctorName", "Dr. Unknown API")
                        .param("date", date.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "The requested doctor does not belong to this hospital"
                ));
        mockMvc.perform(get("/api/appointments/availability/day")
                        .param("hospitalId", FIRST_HOSPITAL_ID)
                        .param("doctorId", h2DoctorId)
                        .param("doctorName", "Dr. API Hospital Two")
                        .param("date", date.toString()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "The requested doctor does not belong to this hospital"
                ));
    }

    @Test
    void failedConflictDoesNotCreateAnotherAppointment() {
        book(firstPatient, FIRST_HOSPITAL_ID, "Dr. Ravi", at(10, 0));
        long countBeforeConflict = appointmentRepository.count();

        assertPatientConflict(() ->
                book(firstPatient, SECOND_HOSPITAL_ID, "Dr. Meera", at(10, 15)));

        assertEquals(countBeforeConflict, appointmentRepository.count());
    }

    @Test
    void existingStartTimeOnlyAppointmentRemainsCompatible() {
        Appointment existing = new Appointment();
        existing.setPatientId(firstPatient.getId());
        existing.setHospitalId(FIRST_HOSPITAL_ID);
        existing.setDoctorName("Dr. Legacy");
        existing.setAppointmentDateTime(at(10, 0));
        existing.setStatus(AppointmentStatus.CONFIRMED);
        appointmentRepository.saveAndFlush(existing);

        assertPatientConflict(() ->
                book(firstPatient, SECOND_HOSPITAL_ID, "Dr. Meera", at(10, 15)));
    }

    private Appointment book(
            User patient,
            String hospitalId,
            String doctorName,
            LocalDateTime start
    ) {
        return book(patient, hospitalId, null, doctorName, start);
    }

    private Appointment book(
            User patient,
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime start
    ) {
        return appointmentService.bookAppointment(
                patient.getId(),
                request(hospitalId, doctorId, doctorName, start)
        );
    }

    private boolean concurrentBook(
            User patient,
            CountDownLatch ready,
            CountDownLatch start
    ) throws InterruptedException {
        ready.countDown();
        start.await();

        try {
            book(patient, FIRST_HOSPITAL_ID, "Dr. Concurrent", at(14, 0));
            return true;
        } catch (AppointmentConflictException conflict) {
            return false;
        }
    }

    private boolean concurrentCapacityBook(
            User patient,
            String doctorId,
            LocalDateTime slot,
            CountDownLatch ready,
            CountDownLatch start
    ) throws InterruptedException {
        ready.countDown();
        start.await();
        try {
            book(patient, FIRST_HOSPITAL_ID, doctorId, "Dr. Concurrent Capacity", slot);
            return true;
        } catch (AppointmentConflictException conflict) {
            return false;
        }
    }

    private boolean concurrentPatientBook(
            String hospitalId,
            String doctorName,
            CountDownLatch ready,
            CountDownLatch start
    ) throws InterruptedException {
        ready.countDown();
        start.await();

        try {
            book(firstPatient, hospitalId, doctorName, at(15, 0));
            return true;
        } catch (AppointmentConflictException conflict) {
            return false;
        }
    }

    private boolean concurrentBook(
            User patient,
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart,
            CountDownLatch ready,
            CountDownLatch start
    ) throws InterruptedException {
        ready.countDown();
        start.await();

        try {
            book(patient, hospitalId, doctorId, doctorName, appointmentStart);
            return true;
        } catch (AppointmentConflictException conflict) {
            return false;
        }
    }

    private boolean concurrentConfirm(
            Long appointmentId,
            CountDownLatch ready,
            CountDownLatch start
    ) throws InterruptedException {
        ready.countDown();
        start.await();

        try {
            appointmentService.updateAppointmentStatus(
                    appointmentId,
                    superAdminUser(),
                    AppointmentStatus.CONFIRMED,
                    null
            );
            return true;
        } catch (AppointmentConflictException conflict) {
            return false;
        }
    }

    private static AppointmentRequest request(
            String hospitalId,
            String doctorName,
            LocalDateTime start
    ) {
        return request(hospitalId, null, doctorName, start);
    }

    private static AppointmentRequest request(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime start
    ) {
        AppointmentRequest request = new AppointmentRequest();
        request.setHospitalId(hospitalId);
        request.setDoctorId(doctorId);
        request.setDoctorName(doctorName);
        request.setAppointmentDateTime(start);
        return request;
    }

    private static LocalDateTime at(int hour, int minute) {
        return LocalDateTime.now(ZoneId.of("Asia/Kolkata"))
                .plusDays(2)
                .withHour(hour)
                .withMinute(minute)
                .withSecond(0)
                .withNano(0);
    }

    private void seedWorkingHours() {
        LocalDate day = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2);
        LocalDateTime start = day.atStartOfDay();
        LocalDateTime end = day.plusDays(1).atStartOfDay();
        List<String> doctorNames = List.of(
                "Dr. Ravi",
                "Dr. Meera",
                "Dr. Pending",
                "Dr. Concurrent",
                "Dr. Route Test",
                "Dr. Legacy"
        );

        for (String hospitalId : List.of(FIRST_HOSPITAL_ID, SECOND_HOSPITAL_ID)) {
            for (String doctorName : doctorNames) {
                addRule(
                        hospitalId,
                        doctorName,
                        DoctorAvailabilityRule.RuleType.WORKING_HOURS,
                        start,
                        end
                );
            }
        }
    }

    private void addRule(
            String hospitalId,
            String doctorName,
            DoctorAvailabilityRule.RuleType ruleType,
            LocalDateTime start,
            LocalDateTime end
    ) {
        addRule(hospitalId, null, doctorName, ruleType, start, end);
    }

    private void addRule(
            String hospitalId,
            String doctorId,
            String doctorName,
            DoctorAvailabilityRule.RuleType ruleType,
            LocalDateTime start,
            LocalDateTime end
    ) {
        if (doctorId != null) {
            ensureDoctorProfile(hospitalId, doctorId, doctorName);
        }
        DoctorAvailabilityRule rule = new DoctorAvailabilityRule();
        rule.setHospitalId(hospitalId);
        rule.setDoctorId(doctorId);
        rule.setDoctorName(doctorName);
        rule.setRuleType(ruleType);
        rule.setStartDateTime(start);
        rule.setEndDateTime(end);
        doctorAvailabilityRuleRepository.saveAndFlush(rule);
    }

    private static void assertPatientConflict(Runnable booking) {
        AppointmentConflictException conflict = assertThrows(
                AppointmentConflictException.class,
                booking::run
        );
        assertEquals("PATIENT_APPOINTMENT_CONFLICT", conflict.getCode());
    }

    private void awaitH2LockWait() {
        long deadline = System.nanoTime()
                + java.util.concurrent.TimeUnit.SECONDS.toNanos(10);
        while (System.nanoTime() < deadline) {
            Integer waitingSessions = jdbcTemplate.queryForObject(
                    """
                            select count(*)
                            from information_schema.sessions
                            where blocker_id is not null
                              and isolation_level = 'READ COMMITTED'
                            """,
                    Integer.class
            );
            if (waitingSessions != null && waitingSessions > 0) {
                return;
            }
            try {
                Thread.sleep(25);
            } catch (InterruptedException error) {
                Thread.currentThread().interrupt();
                throw new AssertionError(
                        "Interrupted while waiting for the H2 row-lock wait",
                        error
                );
            }
        }
        fail("Status reactivation did not block on the held database lock");
    }
}

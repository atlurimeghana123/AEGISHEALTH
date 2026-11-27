package org.aegishealth.backend;

import org.aegishealth.backend.config.DoctorScheduleInitializer;
import org.aegishealth.backend.entity.DoctorWeeklySchedule;
import org.aegishealth.backend.entity.DoctorWeeklySchedulePeriod;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.repository.DoctorWeeklyScheduleRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = {
        "server.port=0",
        "spring.datasource.url=jdbc:h2:mem:doctor-schedule-init-testdb;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "aegis.jwt.secret=test-only-secret-for-aegis-health-at-least-32-bytes"
})
class DoctorScheduleInitializationTests {

    @Autowired
    private DoctorScheduleInitializer initializer;

    @Autowired
    private DoctorProfileRepository doctorProfileRepository;

    @Autowired
    private DoctorWeeklyScheduleRepository weeklyScheduleRepository;

    @Autowired
    private AppointmentService appointmentService;

    @Autowired
    private UserRepository userRepository;

    @Test
    @Transactional
    void initializesEveryRosterDoctorFromExistingShiftAndPreservesSchedulesOnRepeat() throws Exception {
        weeklyScheduleRepository.deleteAll();
        doctorProfileRepository.deleteAll();

        DoctorScheduleInitializer.InitializationSummary firstRun =
                initializer.initializeSchedules();

        assertEquals(200, firstRun.discovered());
        assertEquals(200, firstRun.initialized());
        assertEquals(0, firstRun.existingSchedulesSkipped());
        assertEquals(0, firstRun.manualShiftCorrectionsRequired());
        assertEquals(200, doctorProfileRepository.count());
        assertEquals(200, weeklyScheduleRepository.count());
        assertEquals(
                1200,
                weeklyScheduleRepository.findAll().stream()
                        .mapToLong(schedule -> schedule.getPeriods().size())
                        .sum()
        );
        Map<String, Long> doctorsPerHospital = doctorProfileRepository.findAll().stream()
                .collect(Collectors.groupingBy(
                        profile -> profile.getHospitalId(),
                        Collectors.counting()
                ));
        assertEquals(20, doctorsPerHospital.size());
        assertTrue(doctorsPerHospital.values().stream().allMatch(count -> count == 10));

        assertShift("doc_hosp_1_1", LocalTime.of(8, 0), LocalTime.of(14, 0));
        assertShift("doc_hosp_1_2", LocalTime.of(14, 0), LocalTime.of(20, 0));
        assertShift("doc_hosp_1_3", LocalTime.of(20, 0), LocalTime.of(8, 0));

        var patient = userRepository.findByEmailIgnoreCase("patient@aegishealth.org")
                .orElseThrow();
        LocalDate monday = LocalDate.now(ZoneId.of("Asia/Kolkata"))
                .plusWeeks(1)
                .with(java.time.temporal.TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        var patientAvailability = appointmentService.checkDayAvailability(
                patient.getId(),
                "hosp_1",
                "doc_hosp_1_1",
                "Dr. Arvind Sharma",
                monday
        );
        assertEquals("ON_DUTY", patientAvailability.dutyStatus());
        assertEquals(12, patientAvailability.slots().size());
        assertTrue(patientAvailability.slots().stream().allMatch(
                slot -> slot.time().compareTo("14:00") < 0
        ));
        var nightShiftAvailability = appointmentService.checkDayAvailability(
                patient.getId(),
                "hosp_1",
                "doc_hosp_1_3",
                "Dr. Siddharth Menon",
                monday
        );
        var nextMorningAvailability = appointmentService.checkDayAvailability(
                patient.getId(),
                "hosp_1",
                "doc_hosp_1_3",
                "Dr. Siddharth Menon",
                monday.plusDays(1)
        );
        assertEquals(8, nightShiftAvailability.slots().size());
        assertEquals("20:00", nightShiftAvailability.slots().get(0).time());
        assertEquals(24, nextMorningAvailability.slots().size());
        assertEquals("00:00", nextMorningAvailability.slots().get(0).time());
        assertEquals("20:00", nextMorningAvailability.slots().get(16).time());

        DoctorWeeklySchedule customized = weeklyScheduleRepository
                .findByHospitalIdAndDoctorId("hosp_1", "doc_hosp_1_1")
                .orElseThrow();
        DoctorWeeklySchedulePeriod customPeriod = new DoctorWeeklySchedulePeriod();
        customPeriod.setDayOfWeek(DayOfWeek.MONDAY);
        customPeriod.setStartTime(LocalTime.of(7, 30));
        customPeriod.setEndTime(LocalTime.of(11, 30));
        customized.replacePeriods(List.of(customPeriod));
        weeklyScheduleRepository.saveAndFlush(customized);

        DoctorScheduleInitializer.InitializationSummary secondRun =
                initializer.initializeSchedules();

        assertEquals(200, secondRun.discovered());
        assertEquals(0, secondRun.initialized());
        assertEquals(200, secondRun.existingSchedulesSkipped());
        assertEquals(0, secondRun.manualShiftCorrectionsRequired());
        assertEquals(200, weeklyScheduleRepository.count());
        DoctorWeeklySchedule stillCustomized = weeklyScheduleRepository
                .findByHospitalIdAndDoctorId("hosp_1", "doc_hosp_1_1")
                .orElseThrow();
        assertEquals(1, stillCustomized.getPeriods().size());
        assertEquals(LocalTime.of(7, 30), stillCustomized.getPeriods().get(0).getStartTime());
        assertEquals(LocalTime.of(11, 30), stillCustomized.getPeriods().get(0).getEndTime());
    }

    private void assertShift(String doctorId, LocalTime start, LocalTime end) {
        DoctorWeeklySchedule schedule = weeklyScheduleRepository
                .findByHospitalIdAndDoctorId("hosp_1", doctorId)
                .orElseThrow();
        assertEquals(6, schedule.getPeriods().size());
        assertTrue(schedule.getPeriods().stream().noneMatch(
                period -> period.getDayOfWeek() == DayOfWeek.SUNDAY
        ));
        assertTrue(schedule.getPeriods().stream().allMatch(
                period -> period.getStartTime().equals(start)
                        && period.getEndTime().equals(end)
        ));
        assertNotNull(schedule.getDoctorName());
    }
}

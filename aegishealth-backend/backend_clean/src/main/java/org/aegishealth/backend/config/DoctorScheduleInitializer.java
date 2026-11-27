package org.aegishealth.backend.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.entity.DoctorWeeklySchedule;
import org.aegishealth.backend.entity.DoctorWeeklySchedulePeriod;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.repository.DoctorWeeklyScheduleRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@Order(2)
public class DoctorScheduleInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DoctorScheduleInitializer.class);
    private static final Pattern SHIFT_HOURS = Pattern.compile(
            ".*\\((\\d{2}:\\d{2})\\s*-\\s*(\\d{2}:\\d{2})\\)\\s*$"
    );
    private static final List<DayOfWeek> DEFAULT_WORKING_DAYS = List.of(
            DayOfWeek.MONDAY,
            DayOfWeek.TUESDAY,
            DayOfWeek.WEDNESDAY,
            DayOfWeek.THURSDAY,
            DayOfWeek.FRIDAY,
            DayOfWeek.SATURDAY
    );

    private final ObjectMapper objectMapper;
    private final DoctorProfileRepository doctorProfileRepository;
    private final DoctorWeeklyScheduleRepository weeklyScheduleRepository;
    private final HospitalRepository hospitalRepository;

    public DoctorScheduleInitializer(
            ObjectMapper objectMapper,
            DoctorProfileRepository doctorProfileRepository,
            DoctorWeeklyScheduleRepository weeklyScheduleRepository,
            HospitalRepository hospitalRepository
    ) {
        this.objectMapper = objectMapper;
        this.doctorProfileRepository = doctorProfileRepository;
        this.weeklyScheduleRepository = weeklyScheduleRepository;
        this.hospitalRepository = hospitalRepository;
    }

    @Override
    @Transactional
    public void run(String... args) throws IOException {
        initializeSchedules();
    }

    @Transactional
    public InitializationSummary initializeSchedules() throws IOException {
        List<DoctorRosterEntry> roster;
        try (var input = new ClassPathResource("doctor-roster-seed.json").getInputStream()) {
            roster = objectMapper.readValue(input, new TypeReference<>() {});
        }
        Set<String> rosterKeys = new HashSet<>();
        int initialized = 0;
        int skipped = 0;
        int requiresManualShiftCorrection = 0;

        for (DoctorRosterEntry entry : roster) {
            validateRosterEntry(entry, rosterKeys);
            if (!hospitalRepository.existsById(entry.hospitalId())) {
                throw new IllegalStateException(
                        "Doctor roster hospital does not exist: " + entry.hospitalId()
                );
            }

            DoctorProfile profile = doctorProfileRepository
                    .findByHospitalIdAndDoctorId(entry.hospitalId(), entry.doctorId())
                    .orElseGet(() -> doctorProfileRepository.save(toDoctorProfile(entry)));

            if (weeklyScheduleRepository
                    .findByHospitalIdAndDoctorId(entry.hospitalId(), entry.doctorId())
                    .isPresent()) {
                skipped++;
                continue;
            }

            ShiftHours shift = parseShiftHours(profile.getShift());
            if (shift == null) {
                requiresManualShiftCorrection++;
                log.warn(
                        "No valid configured shift for doctor {}; weekly schedule was not initialized.",
                        profile.getDoctorId()
                );
                continue;
            }

            DoctorWeeklySchedule schedule = new DoctorWeeklySchedule();
            schedule.setHospitalId(profile.getHospitalId());
            schedule.setDoctorId(profile.getDoctorId());
            schedule.setDoctorName(profile.getDoctorName());

            List<DoctorWeeklySchedulePeriod> periods = new ArrayList<>();
            for (DayOfWeek day : DEFAULT_WORKING_DAYS) {
                DoctorWeeklySchedulePeriod period = new DoctorWeeklySchedulePeriod();
                period.setDayOfWeek(day);
                period.setStartTime(shift.startTime());
                period.setEndTime(shift.endTime());
                periods.add(period);
            }
            schedule.replacePeriods(periods);
            weeklyScheduleRepository.save(schedule);
            initialized++;
        }

        InitializationSummary summary = new InitializationSummary(
                roster.size(),
                initialized,
                skipped,
                requiresManualShiftCorrection
        );
        log.info(
                "Doctor schedule initialization complete: discovered={}, initialized={}, existingSchedulesSkipped={}, manualShiftCorrectionsRequired={}",
                summary.discovered(),
                summary.initialized(),
                summary.existingSchedulesSkipped(),
                summary.manualShiftCorrectionsRequired()
        );
        return summary;
    }

    private void validateRosterEntry(DoctorRosterEntry entry, Set<String> rosterKeys) {
        if (entry == null
                || entry.hospitalId() == null || entry.hospitalId().isBlank()
                || entry.doctorId() == null || entry.doctorId().isBlank()
                || entry.doctorName() == null || entry.doctorName().isBlank()) {
            throw new IllegalStateException("Doctor roster contains an incomplete profile");
        }
        String key = entry.hospitalId() + "\u0000" + entry.doctorId();
        if (!rosterKeys.add(key)) {
            throw new IllegalStateException(
                    "Doctor roster contains a duplicate profile: " + entry.doctorId()
            );
        }
    }

    private DoctorProfile toDoctorProfile(DoctorRosterEntry entry) {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId(entry.hospitalId());
        profile.setDoctorId(entry.doctorId());
        profile.setDoctorName(entry.doctorName());
        profile.setShift(entry.shift());
        return profile;
    }

    private ShiftHours parseShiftHours(String shift) {
        if (shift == null) {
            return null;
        }
        Matcher matcher = SHIFT_HOURS.matcher(shift);
        if (!matcher.matches()) {
            return null;
        }
        try {
            LocalTime start = LocalTime.parse(matcher.group(1));
            LocalTime end = LocalTime.parse(matcher.group(2));
            return start.equals(end) ? null : new ShiftHours(start, end);
        } catch (DateTimeParseException exception) {
            return null;
        }
    }

    private record DoctorRosterEntry(
            String doctorId,
            String hospitalId,
            String doctorName,
            String shift
    ) {
    }

    private record ShiftHours(LocalTime startTime, LocalTime endTime) {
    }

    public record InitializationSummary(
            int discovered,
            int initialized,
            int existingSchedulesSkipped,
            int manualShiftCorrectionsRequired
    ) {
    }
}

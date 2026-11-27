package org.aegishealth.backend.service;

import org.aegishealth.backend.dto.AppointmentRequest;
import org.aegishealth.backend.dto.AppointmentAvailabilityResponse;
import org.aegishealth.backend.dto.AppointmentDayAvailabilityResponse;
import org.aegishealth.backend.dto.DoctorAvailabilityRuleRequest;
import org.aegishealth.backend.dto.DoctorAvailabilityRuleResponse;
import org.aegishealth.backend.dto.DoctorWeeklyScheduleRequest;
import org.aegishealth.backend.dto.DoctorWeeklyScheduleResponse;
import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;

import org.aegishealth.backend.entity.DoctorAvailabilityRule;
import org.aegishealth.backend.entity.DoctorUnavailabilityEvent;
import org.aegishealth.backend.entity.DoctorUnavailabilityType;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.entity.DoctorWeeklySchedule;
import org.aegishealth.backend.entity.DoctorWeeklySchedulePeriod;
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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import jakarta.annotation.PostConstruct;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.DayOfWeek;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.TreeSet;

@Service
public class AppointmentService {

    private static final Logger logger = LoggerFactory.getLogger(AppointmentService.class);
    private static final String DEMO_AVAILABILITY_NOTE_PREFIX = "DEMO AVAILABILITY:";
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final LocalTime NEXT_DAY_BOOKING_DEADLINE = LocalTime.of(18, 0);
    private static final String BOOKING_DEADLINE_MESSAGE =
            "Appointments must be booked before 6:00 PM IST on the previous day. Please choose another date.";
    private static final String DAILY_CAPACITY_MESSAGE =
            "This doctor has reached the daily appointment limit. Please choose another doctor or date.";

    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final HospitalRepository hospitalRepository;
    private final DoctorAvailabilityRuleRepository doctorAvailabilityRuleRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final DoctorWeeklyScheduleRepository doctorWeeklyScheduleRepository;
    private final DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository;
    private final NotificationService notificationService;

    // Event-driven orchestration thresholds (see application.properties).
    // Per hospital, per calendar day:
    //   count < autoConfirmThreshold -> CONFIRMED automatically
    //   count < autoRejectThreshold  -> PENDING (hospital must review)
    //   count >= autoRejectThreshold -> REJECTED (day is fully booked)
    @Value("${aegis.appointments.auto-confirm-threshold:5}")
    private int autoConfirmThreshold;

    @Value("${aegis.appointments.auto-reject-threshold:15}")
    private int autoRejectThreshold;

    @Value("${aegis.appointments.duration-minutes:30}")
    private int appointmentDurationMinutes;

    @Value("${aegis.appointments.time-zone:Asia/Kolkata}")
    private String appointmentTimeZone;

    @Value("${aegis.appointments.daily-doctor-capacity}")
    private int dailyDoctorAppointmentCapacity;

    private Clock bookingClock = Clock.system(IST);

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            UserRepository userRepository,
            HospitalRepository hospitalRepository,
            DoctorAvailabilityRuleRepository doctorAvailabilityRuleRepository,
            DoctorProfileRepository doctorProfileRepository,
            DoctorWeeklyScheduleRepository doctorWeeklyScheduleRepository,
            DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository,
            NotificationService notificationService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
        this.hospitalRepository = hospitalRepository;
        this.doctorAvailabilityRuleRepository = doctorAvailabilityRuleRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.doctorWeeklyScheduleRepository = doctorWeeklyScheduleRepository;
        this.doctorUnavailabilityEventRepository = doctorUnavailabilityEventRepository;
        this.notificationService = notificationService;
    }

    @PostConstruct
    private void validateDailyDoctorAppointmentCapacity() {
        if (dailyDoctorAppointmentCapacity < 5 || dailyDoctorAppointmentCapacity > 6) {
            throw new IllegalStateException(
                    "aegis.appointments.daily-doctor-capacity must be configured as 5 or 6"
            );
        }
    }

    @Transactional
    public Appointment bookAppointment(
            Long patientId,
            AppointmentRequest request
    ) {

        // Lock both shared rows before checking so simultaneous bookings
        // for one patient or one hospital cannot pass the same checks.
        User patient = userRepository.findByIdForUpdate(patientId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Patient not found")
                );

        if (patient.getRole() != Role.PATIENT) {
            throw new IllegalArgumentException(
                    "Only patients can book appointments"
            );
        }

        if (!patient.isActive()) {
            throw new IllegalArgumentException(
                    "Patient account is inactive"
            );
        }

        Hospital hospital = hospitalRepository.findByIdForUpdate(request.getHospitalId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Hospital not found")
                );

        if (!"APPROVED".equalsIgnoreCase(hospital.getStatus())) {
            throw new IllegalArgumentException(
                    "Appointments can only be booked with approved hospitals"
            );
        }

        LocalDateTime appointmentStart = request.getAppointmentDateTime();
        validateRequestTime(appointmentStart);
        if (isBookingDeadlinePassed(
                appointmentStart.toLocalDate(),
                LocalDateTime.now(bookingClock.withZone(IST))
        )) {
            throw new AppointmentConflictException(
                    "APPOINTMENT_BOOKING_DEADLINE_PASSED",
                    BOOKING_DEADLINE_MESSAGE
            );
        }

        String doctorName = request.getDoctorName().trim();
        String doctorId = normalizeDoctorId(request.getDoctorId());
        LocalDateTime appointmentEnd = appointmentStart
                .plusMinutes(appointmentDurationMinutes);

        if (hasPatientConflict(patientId, appointmentStart, appointmentEnd)) {
            throw new AppointmentConflictException(
                    "PATIENT_APPOINTMENT_CONFLICT",
                    "You already have an appointment during this time. Please select another time slot."
            );
        }

        if (hasDoctorConflict(hospital.getId(), doctorId, doctorName, appointmentStart, appointmentEnd)) {
            throw new AppointmentConflictException(
                    "DOCTOR_APPOINTMENT_CONFLICT",
                    "This doctor is already booked during this time. Please select another time slot."
            );
        }

        validateDoctorAvailability(hospital.getId(), doctorId, doctorName, appointmentStart, appointmentEnd);

        if (hasReachedDailyDoctorCapacity(hospital.getId(), doctorId, doctorName, appointmentStart.toLocalDate())) {
            throw new AppointmentConflictException(
                    "DOCTOR_DAILY_CAPACITY_REACHED",
                    DAILY_CAPACITY_MESSAGE
            );
        }

        Appointment appointment = new Appointment();

        appointment.setPatientId(patientId);
        appointment.setHospitalId(hospital.getId());
        appointment.setDoctorId(doctorId);
        appointment.setDoctorName(doctorName);
        appointment.setAppointmentDateTime(appointmentStart);
        appointment.setReason(request.getReason());
        appointment.setCreatedAt(LocalDateTime.now());

        // -------------------------------------------------
        // 5. Event-driven orchestration: decide CONFIRMED /
        //    PENDING / REJECTED based on same-day booking load
        //    for this hospital (see thresholds above)
        // -------------------------------------------------

        LocalDateTime dayStart = request.getAppointmentDateTime().toLocalDate().atStartOfDay();
        LocalDateTime dayEnd = request.getAppointmentDateTime().toLocalDate().atTime(LocalTime.MAX);

        long sameDayLoad = appointmentRepository
                .countByHospitalIdAndAppointmentDateTimeBetweenAndStatusIn(
                        hospital.getId(),
                        dayStart,
                        dayEnd,
                        List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED)
                );

        if (sameDayLoad < autoConfirmThreshold) {
            appointment.setStatus(AppointmentStatus.CONFIRMED);
            appointment.setEventRiskLevel("LOW");
        } else if (sameDayLoad < autoRejectThreshold) {
            appointment.setStatus(AppointmentStatus.PENDING);
            appointment.setEventRiskLevel("MEDIUM");
        } else {
            appointment.setStatus(AppointmentStatus.REJECTED);
            appointment.setEventRiskLevel("HIGH");
        }
        appointment.setEventConditioned(true);

        Appointment saved = appointmentRepository.save(appointment);

        // -------------------------------------------------
        // 6. Notifications: an immediate "booking received"
        //    email, followed by the outcome email. Both run
        //    asynchronously and never block this response or
        //    fail the booking itself if email/SMS is down.
        // -------------------------------------------------

        notificationService.onAppointmentSaved(saved);

        return saved;
    }

    @Transactional(readOnly = true)
    public AppointmentAvailabilityResponse checkAvailability(
            Long patientId,
            String hospitalId,
            String doctorName,
            LocalDateTime appointmentStart
    ) {
        return checkAvailability(patientId, hospitalId, null, doctorName, appointmentStart);
    }

    @Transactional(readOnly = true)
    public AppointmentAvailabilityResponse checkAvailability(
            Long patientId,
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart
    ) {
        User patient = userRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

        if (patient.getRole() != Role.PATIENT || !patient.isActive()) {
            throw new IllegalArgumentException("Only active patients can check availability");
        }

        Hospital hospital = hospitalRepository.findById(hospitalId)
                .orElseThrow(() -> new IllegalArgumentException("Hospital not found"));

        if (!"APPROVED".equalsIgnoreCase(hospital.getStatus())) {
            throw new IllegalArgumentException(
                    "Appointments can only be booked with approved hospitals"
            );
        }

        if (doctorName == null || doctorName.isBlank() || doctorName.length() > 150) {
            throw new IllegalArgumentException("A valid doctor name is required");
        }

        validateRequestTime(appointmentStart);

        String normalizedDoctorName = doctorName.trim();
        validateDoctorExistsForAvailability(
                hospital.getId(), normalizeDoctorId(doctorId)
        );
        return getAvailabilityForSlot(
                patientId,
                hospital.getId(),
                normalizeDoctorId(doctorId),
                normalizedDoctorName,
                appointmentStart
        );
    }

    @Transactional(readOnly = true)
    public AppointmentDayAvailabilityResponse checkDayAvailability(
            Long patientId,
            String hospitalId,
            String doctorName,
            LocalDate date
    ) {
        return checkDayAvailability(patientId, hospitalId, null, doctorName, date);
    }

    @Transactional(readOnly = true)
    public AppointmentDayAvailabilityResponse checkDayAvailability(
            Long patientId,
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDate date
    ) {
        User patient = userRepository.findById(patientId)
                .orElseThrow(() -> new IllegalArgumentException("Patient not found"));

        if (patient.getRole() != Role.PATIENT || !patient.isActive()) {
            throw new IllegalArgumentException("Only active patients can check availability");
        }

        Hospital hospital = hospitalRepository.findById(hospitalId)
                .orElseThrow(() -> new IllegalArgumentException("Hospital not found"));
        if (!"APPROVED".equalsIgnoreCase(hospital.getStatus())) {
            throw new IllegalArgumentException(
                    "Appointments can only be booked with approved hospitals"
            );
        }
        if (doctorName == null || doctorName.isBlank() || doctorName.length() > 150) {
            throw new IllegalArgumentException("A valid doctor name is required");
        }
        if (date == null) {
            throw new IllegalArgumentException("An appointment date is required");
        }
        if (appointmentDurationMinutes <= 0) {
            throw new IllegalStateException("Appointment duration must be positive");
        }

        String normalizedDoctorId = normalizeDoctorId(doctorId);
        validateDoctorExistsForAvailability(hospital.getId(), normalizedDoctorId);
        String normalizedDoctorName = doctorName.trim();
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();
        List<DoctorAvailabilityRule> configuredDayRules = getEffectiveAvailabilityRules(
                hospital.getId(),
                normalizedDoctorId,
                normalizedDoctorName,
                date
        );

        List<AppointmentDayAvailabilityResponse.AvailabilityPeriod> workingPeriods =
                configuredDayRules.stream()
                        .filter(rule -> rule.getRuleType()
                                == DoctorAvailabilityRule.RuleType.WORKING_HOURS)
                        .map(rule -> toAvailabilityPeriod(rule, dayStart, dayEnd))
                        .toList();
        List<AppointmentDayAvailabilityResponse.AvailabilityPeriod> unavailablePeriods =
                configuredDayRules.stream()
                        .filter(rule -> rule.getRuleType()
                                == DoctorAvailabilityRule.RuleType.OFF_DUTY
                                || rule.getRuleType()
                                == DoctorAvailabilityRule.RuleType.SURGERY
                                || rule.getRuleType()
                                == DoctorAvailabilityRule.RuleType.BLOCKED)
                        .map(rule -> toAvailabilityPeriod(rule, dayStart, dayEnd))
                        .toList();

        ZoneId zoneId = ZoneId.of(appointmentTimeZone);
        LocalDateTime now = LocalDateTime.now(bookingClock.withZone(zoneId));
        List<DoctorAvailabilityRule> workingRules = configuredDayRules.stream()
                .filter(rule -> rule.getRuleType()
                        == DoctorAvailabilityRule.RuleType.WORKING_HOURS)
                .toList();
        boolean hasWorkingHours = !workingRules.isEmpty();
        List<DoctorAvailabilityRule> surgeryRules = configuredDayRules.stream()
                .filter(rule -> rule.getRuleType()
                        == DoctorAvailabilityRule.RuleType.SURGERY)
                .toList();
        boolean hasSurgeryDuringWorkingHours = workingRules.stream().anyMatch(workingRule ->
                surgeryRules.stream().anyMatch(surgeryRule ->
                        overlaps(
                                workingRule.getStartDateTime(),
                                workingRule.getEndDateTime(),
                                surgeryRule.getStartDateTime(),
                                surgeryRule.getEndDateTime()
                        )));
        List<DoctorAvailabilityRule> offDutyRules = configuredDayRules.stream()
                .filter(rule -> rule.getRuleType()
                        == DoctorAvailabilityRule.RuleType.OFF_DUTY)
                .toList();

        TreeSet<LocalDateTime> slotStarts = new TreeSet<>();
        for (DoctorAvailabilityRule rule : configuredDayRules) {
            if (rule.getRuleType() != DoctorAvailabilityRule.RuleType.WORKING_HOURS) {
                continue;
            }

            LocalDateTime periodStart = rule.getStartDateTime().isAfter(dayStart)
                    ? rule.getStartDateTime()
                    : dayStart;
            LocalDateTime periodEnd = rule.getEndDateTime().isBefore(dayEnd)
                    ? rule.getEndDateTime()
                    : dayEnd;
            LocalDateTime slotStart = periodStart.withSecond(0).withNano(0);

            while (slotStart.toLocalDate().equals(date)
                    && !slotStart.plusMinutes(appointmentDurationMinutes).isAfter(periodEnd)) {
                slotStarts.add(slotStart);
                slotStart = slotStart.plusMinutes(appointmentDurationMinutes);
            }
        }

        List<AppointmentStatus> activeStatuses = List.of(
                AppointmentStatus.PENDING,
                AppointmentStatus.CONFIRMED
        );
        LocalDateTime earliestPossibleConflict = dayStart
                .minusMinutes(appointmentDurationMinutes);
        List<Appointment> patientAppointments =
                appointmentRepository.findPatientAppointmentsOverlappingWindow(
                        patientId,
                        activeStatuses,
                        earliestPossibleConflict,
                        dayEnd
                );
        List<Appointment> doctorAppointments =
                appointmentRepository.findDoctorAppointmentsOverlappingWindow(
                        hospital.getId(),
                        normalizedDoctorId,
                        normalizedDoctorName,
                        activeStatuses,
                        earliestPossibleConflict,
                        dayEnd
                );
        boolean bookingDeadlinePassed = isBookingDeadlinePassed(
                date,
                LocalDateTime.now(bookingClock.withZone(IST))
        );
        boolean dailyCapacityReached = hasReachedDailyDoctorCapacity(
                hospital.getId(),
                normalizedDoctorId,
                normalizedDoctorName,
                date
        );

        List<AppointmentDayAvailabilityResponse.AppointmentSlot> slots = new ArrayList<>();
        boolean hasAvailableFutureSlot = false;
        LocalDateTime lastAvailableSlotEnd = null;
        for (LocalDateTime slotStart : slotStarts) {
            boolean isFuture = slotStart.isAfter(now);
            LocalDateTime slotEnd = slotStart.plusMinutes(appointmentDurationMinutes);
            boolean patientConflict = isFuture
                    && hasAppointmentOverlap(patientAppointments, slotStart, slotEnd);
            boolean doctorConflict = isFuture
                    && hasAppointmentOverlap(doctorAppointments, slotStart, slotEnd);
            String blockMessage = getDoctorAvailabilityBlockReason(
                    configuredDayRules,
                    slotStart,
                    slotEnd
            );
            boolean doctorUnavailable = !isFuture
                    || blockMessage != null;
            boolean available = isFuture
                    && !bookingDeadlinePassed
                    && !dailyCapacityReached
                    && !patientConflict
                    && !doctorConflict
                    && !doctorUnavailable;
            if (available
                    && lastAvailableSlotEnd != null
                    && slotStart.isBefore(lastAvailableSlotEnd)) {
                available = false;
            }
            if (available) {
                lastAvailableSlotEnd = slotEnd;
            }
            if (isFuture) {
                hasAvailableFutureSlot |= !dailyCapacityReached
                        && !patientConflict
                        && !doctorConflict
                        && !doctorUnavailable;
            }
            String reason = available
                    ? "This time slot is available."
                    : isFuture
                            && bookingDeadlinePassed
                            ? BOOKING_DEADLINE_MESSAGE
                            : isFuture
                                    && dailyCapacityReached
                                    ? DAILY_CAPACITY_MESSAGE
                                    : isFuture
                                            && !patientConflict
                                            && !doctorConflict
                                            && !doctorUnavailable
                                            ? "This time overlaps another available appointment slot."
                                            : !isFuture
                                                    ? "This time is in the past and cannot be booked."
                                                    : doctorUnavailable
                                                            ? blockMessage
                                                            : patientConflict
                                                                    ? "You already have an appointment during this time."
                                                                    : "This doctor is already booked during this time.";
            slots.add(new AppointmentDayAvailabilityResponse.AppointmentSlot(
                    slotStart.toLocalTime().toString(),
                    available,
                    reason
            ));
        }

        String dutyStatus = !hasWorkingHours
                || coversAllWorkingPeriods(workingRules, offDutyRules)
                        ? "OFF_DUTY"
                        : hasSurgeryDuringWorkingHours
                                ? "IN_SURGERY"
                                : hasAvailableFutureSlot
                                        ? "ON_DUTY"
                                        : "UNAVAILABLE";

        return new AppointmentDayAvailabilityResponse(
                date.toString(),
                date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                dutyStatus,
                workingPeriods,
                unavailablePeriods,
                slots
        );
    }

    @Transactional
    public DoctorAvailabilityRule saveHospitalDoctorAvailability(
            User hospitalUser,
            String hospitalId,
            String doctorId,
            String doctorName,
            DoctorAvailabilityRuleRequest request
    ) {
        DoctorProfile profile = validateHospitalScheduleAccess(
                hospitalUser, hospitalId, doctorId, doctorName
        );
        hospitalRepository.findByIdForUpdate(hospitalId)
                .orElseThrow(() -> new IllegalArgumentException("Hospital not found"));
        if (request == null || request.date() == null || request.ruleType() == null) {
            throw new IllegalArgumentException("Date and schedule type are required");
        }

        boolean fullDay = request.ruleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY
                && Boolean.TRUE.equals(request.fullDay());
        LocalTime startTime = fullDay ? LocalTime.MIDNIGHT : request.startTime();
        LocalTime endTime = fullDay ? LocalTime.of(23, 59) : request.endTime();
        if (startTime == null || endTime == null) {
            throw new IllegalArgumentException("Start time and end time are required");
        }

        DoctorAvailabilityRule rule = request.ruleId() == null
                ? doctorAvailabilityRuleRepository
                    .findByHospitalIdAndDoctorIdAndRuleTypeAndStartDateTime(
                            hospitalId,
                            doctorId.trim(),
                            request.ruleType(),
                            request.date().atTime(startTime)
                    )
                    .orElseGet(DoctorAvailabilityRule::new)
                : doctorAvailabilityRuleRepository
                    .findByIdAndHospitalIdAndDoctorId(
                            request.ruleId(), hospitalId, doctorId.trim()
                    )
                    .orElseThrow(() -> new IllegalArgumentException(
                            "The date-specific rule does not belong to this doctor"
                    ));

        if (!endTime.isAfter(startTime)) {
            throw new IllegalArgumentException("End time must be after start time");
        }

        DoctorUnavailabilityType unavailabilityType = request.unavailabilityType();
        String reason = request.reason() == null ? null : request.reason().trim();
        if ((reason == null || reason.isBlank()) && rule.getId() != null) {
            reason = rule.getNotes();
        }
        boolean active = request.active() == null ? rule.getId() == null || rule.isActive()
                : request.active();
        if (request.ruleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY && active) {
            if (unavailabilityType == null) {
                unavailabilityType = rule.getUnavailabilityType();
            }
            if (reason == null || reason.isBlank()) {
                reason = rule.getNotes();
            }
            if (unavailabilityType == null || reason == null || reason.isBlank()) {
                throw new IllegalArgumentException(
                        "Select planned or emergency unavailability and provide a reason"
                );
            }
            if (reason.length() > 255) {
                throw new IllegalArgumentException("Unavailability reason cannot exceed 255 characters");
            }
        } else if (request.ruleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY) {
            if (unavailabilityType == null) {
                unavailabilityType = rule.getUnavailabilityType();
            }
            if (reason == null || reason.isBlank()) {
                reason = rule.getNotes();
            }
        }

        LocalDateTime startDateTime = request.date().atTime(startTime);
        LocalDateTime endDateTime = request.date().atTime(endTime);
        boolean ruleChanged = rule.getId() == null
                || !Objects.equals(rule.getRuleType(), request.ruleType())
                || !Objects.equals(rule.getStartDateTime(), startDateTime)
                || !Objects.equals(rule.getEndDateTime(), endDateTime)
                || rule.isActive() != active
                || !Objects.equals(rule.getNotes(), reason)
                || !Objects.equals(rule.getUnavailabilityType(), unavailabilityType);

        String normalizedDoctorId = doctorId.trim();
        rule.setHospitalId(hospitalId);
        rule.setDoctorId(normalizedDoctorId);
        rule.setDoctorName(profile.getDoctorName());
        rule.setRuleType(request.ruleType());
        rule.setStartDateTime(startDateTime);
        rule.setEndDateTime(endDateTime);
        rule.setActive(active);
        rule.setNotes(reason);
        rule.setUnavailabilityType(request.ruleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY
                ? unavailabilityType : null);
        DoctorAvailabilityRule savedRule = doctorAvailabilityRuleRepository.save(rule);

        if (request.ruleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY
                && active && ruleChanged) {
            LocalDate date = request.date();
            LocalDateTime unavailableStart = date.atStartOfDay();
            LocalDateTime unavailableEnd = date.plusDays(1).atStartOfDay();
            if (!fullDay) {
                unavailableStart = startDateTime;
                unavailableEnd = endDateTime;
            }
            LocalDateTime affectedPeriodStart = unavailableStart;
            LocalDateTime affectedPeriodEnd = unavailableEnd;
            List<Appointment> candidates = appointmentRepository.findDoctorAppointmentsForDate(
                    hospitalId,
                    normalizedDoctorId,
                    profile.getDoctorName(),
                    List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED),
                    date.atStartOfDay(),
                    date.plusDays(1).atStartOfDay()
            );
            List<Appointment> affectedAppointments = candidates.stream()
                    .filter(appointment -> appointment.getAppointmentDateTime()
                            .isBefore(affectedPeriodEnd)
                            && appointment.getAppointmentDateTime()
                                    .plusMinutes(appointmentDurationMinutes)
                                    .isAfter(affectedPeriodStart))
                    .toList();

            DoctorUnavailabilityEvent event = new DoctorUnavailabilityEvent();
            event.setAvailabilityRuleId(savedRule.getId());
            event.setHospitalId(hospitalId);
            event.setDoctorId(normalizedDoctorId);
            event.setDoctorName(profile.getDoctorName());
            event.setReportedByUserId(hospitalUser.getId());
            event.setUnavailableDate(date);
            event.setStartDateTime(unavailableStart);
            event.setEndDateTime(unavailableEnd);
            event.setFullDay(fullDay);
            event.setUnavailabilityType(unavailabilityType);
            event.setReason(reason);
            event.setAffectedAppointmentCount(affectedAppointments.size());
            event.setReportedAt(LocalDateTime.now(IST));
            DoctorUnavailabilityEvent savedEvent =
                    doctorUnavailabilityEventRepository.save(event);
            affectedAppointments.forEach(appointment ->
                    notificationService.queueDoctorUnavailabilityEmail(savedEvent, appointment));
        }

        return savedRule;
    }

    @Transactional(readOnly = true)
    public List<DoctorAvailabilityRuleResponse> getHospitalDoctorAvailabilityRules(
            User hospitalUser,
            String hospitalId,
            String doctorId
    ) {
        validateHospitalScheduleAccess(hospitalUser, hospitalId, doctorId, null);
        return doctorAvailabilityRuleRepository
                .findByHospitalIdAndDoctorIdOrderByStartDateTimeAsc(
                        hospitalId, doctorId.trim()
                )
                .stream()
                .map(this::toDoctorAvailabilityRuleResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DoctorWeeklyScheduleResponse getHospitalDoctorWeeklySchedule(
            User hospitalUser,
            String hospitalId,
            String doctorId
    ) {
        validateHospitalScheduleAccess(hospitalUser, hospitalId, doctorId, null);
        return doctorWeeklyScheduleRepository
                .findByHospitalIdAndDoctorId(hospitalId, doctorId.trim())
                .map(this::toWeeklyScheduleResponse)
                .orElseGet(() -> new DoctorWeeklyScheduleResponse("", false, List.of()));
    }

    @Transactional
    public DoctorWeeklyScheduleResponse saveHospitalDoctorWeeklySchedule(
            User hospitalUser,
            String hospitalId,
            String doctorId,
            DoctorWeeklyScheduleRequest request
    ) {
        DoctorProfile profile = validateHospitalScheduleAccess(
                hospitalUser,
                hospitalId,
                doctorId,
                request == null ? null : request.doctorName()
        );
        hospitalRepository.findById(hospitalId)
                .orElseThrow(() -> new IllegalArgumentException("Hospital not found"));
        if (request == null || request.periods() == null) {
            throw new IllegalArgumentException("A weekly schedule is required");
        }
        if (request.doctorName() == null || request.doctorName().isBlank()
                || request.doctorName().length() > 150) {
            throw new IllegalArgumentException("A valid doctor name is required");
        }
        if (request.periods().size() > 100) {
            throw new IllegalArgumentException("A weekly schedule cannot contain more than 100 periods");
        }

        List<DoctorWeeklySchedulePeriod> periods = new ArrayList<>();
        List<int[]> weeklyIntervals = new ArrayList<>();
        for (DoctorWeeklyScheduleRequest.WeeklyPeriod input : request.periods()) {
            if (input == null || input.dayOfWeek() == null
                    || input.startTime() == null || input.endTime() == null) {
                throw new IllegalArgumentException("Every weekly period needs a day, start time, and end time");
            }
            if (input.startTime().equals(input.endTime())) {
                throw new IllegalArgumentException("A working period cannot have identical start and end times");
            }

            int startMinute = (input.dayOfWeek().getValue() - 1) * 1440
                    + input.startTime().toSecondOfDay() / 60;
            int endMinute = (input.dayOfWeek().getValue() - 1) * 1440
                    + input.endTime().toSecondOfDay() / 60;
            if (input.endTime().isBefore(input.startTime())) {
                endMinute += 1440;
            }
            addWeeklyIntervals(weeklyIntervals, startMinute, endMinute);

            DoctorWeeklySchedulePeriod period = new DoctorWeeklySchedulePeriod();
            period.setDayOfWeek(input.dayOfWeek());
            period.setStartTime(input.startTime());
            period.setEndTime(input.endTime());
            periods.add(period);
        }

        for (int first = 0; first < weeklyIntervals.size(); first++) {
            for (int second = first + 1; second < weeklyIntervals.size(); second++) {
                int[] left = weeklyIntervals.get(first);
                int[] right = weeklyIntervals.get(second);
                if (left[0] < right[1] && left[1] > right[0]) {
                    throw new IllegalArgumentException("Weekly working periods cannot overlap");
                }
            }
        }

        DoctorWeeklySchedule schedule = doctorWeeklyScheduleRepository
                .findByHospitalIdAndDoctorId(hospitalId, doctorId.trim())
                .orElseGet(DoctorWeeklySchedule::new);
        schedule.setHospitalId(hospitalId);
        schedule.setDoctorId(doctorId.trim());
        schedule.setDoctorName(profile.getDoctorName());
        schedule.replacePeriods(periods);
        return toWeeklyScheduleResponse(doctorWeeklyScheduleRepository.save(schedule));
    }

    private DoctorProfile validateHospitalScheduleAccess(
            User hospitalUser,
            String hospitalId,
            String doctorId,
            String doctorName
    ) {
        if (hospitalUser == null
                || hospitalUser.getRole() != Role.HOSPITAL
                || hospitalUser.getAssociatedHospitalId() == null
                || !hospitalUser.getAssociatedHospitalId().equals(hospitalId)) {
            throw new SecurityException("You are not allowed to manage schedules for this hospital");
        }
        if (doctorId == null || doctorId.isBlank() || doctorId.length() > 100) {
            throw new IllegalArgumentException("A valid doctor ID is required");
        }
        if (doctorName != null && (doctorName.isBlank() || doctorName.length() > 150)) {
            throw new IllegalArgumentException("A valid doctor name is required");
        }
        DoctorProfile profile = doctorProfileRepository
                .findByHospitalIdAndDoctorId(hospitalId, doctorId.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "The requested doctor does not belong to this hospital"
                ));
        if (doctorName != null
                && !profile.getDoctorName().equalsIgnoreCase(doctorName.trim())) {
            throw new IllegalArgumentException(
                    "The doctor name does not match the selected hospital doctor profile"
            );
        }
        return profile;
    }

    private DoctorAvailabilityRuleResponse toDoctorAvailabilityRuleResponse(
            DoctorAvailabilityRule rule
    ) {
        return new DoctorAvailabilityRuleResponse(
                rule.getId(),
                rule.getDoctorName(),
                rule.getStartDateTime().toLocalDate(),
                rule.getStartDateTime().toLocalTime(),
                rule.getEndDateTime().toLocalTime(),
                rule.getRuleType(),
                rule.isActive(),
                rule.getNotes(),
                rule.getUnavailabilityType()
        );
    }

    private DoctorWeeklyScheduleResponse toWeeklyScheduleResponse(
            DoctorWeeklySchedule schedule
    ) {
        return new DoctorWeeklyScheduleResponse(
                schedule.getDoctorName(),
                true,
                schedule.getPeriods().stream()
                        .map(period -> new DoctorWeeklyScheduleResponse.WeeklyPeriod(
                                period.getDayOfWeek(),
                                period.getStartTime(),
                                period.getEndTime()
                        ))
                        .toList()
        );
    }

    private void addWeeklyIntervals(List<int[]> intervals, int start, int end) {
        int minutesPerWeek = 7 * 24 * 60;
        int normalizedStart = start % minutesPerWeek;
        int normalizedEnd = normalizedStart + (end - start);
        if (normalizedEnd <= minutesPerWeek) {
            intervals.add(new int[]{normalizedStart, normalizedEnd});
        } else {
            intervals.add(new int[]{normalizedStart, minutesPerWeek});
            intervals.add(new int[]{0, normalizedEnd - minutesPerWeek});
        }
    }

    private List<DoctorAvailabilityRule> getEffectiveAvailabilityRules(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDate date
    ) {
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();
        List<DoctorAvailabilityRule> dateRules =
                doctorAvailabilityRuleRepository.findRulesForDoctorInDay(
                        hospitalId,
                        doctorId,
                        doctorName,
                        dayStart,
                        dayEnd
                ).stream()
                        .filter(rule -> !isDemoAvailabilityRule(rule))
                        .toList();
        boolean hasDateWorkingHours = dateRules.stream().anyMatch(rule ->
                rule.getRuleType() == DoctorAvailabilityRule.RuleType.WORKING_HOURS);
        boolean fullDayUnavailable = dateRules.stream().anyMatch(rule ->
                rule.getRuleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY
                        && !rule.getStartDateTime().isAfter(dayStart)
                        && !rule.getEndDateTime().isBefore(dayEnd.minusMinutes(1)));
        if (hasDateWorkingHours || fullDayUnavailable) {
            return dateRules;
        }

        List<DoctorAvailabilityRule> effective = new ArrayList<>();
        effective.addAll(dateRules);
        doctorWeeklyScheduleRepository
                .findByHospitalIdAndDoctorId(hospitalId, doctorId)
                .ifPresent(schedule -> {
                    for (DoctorWeeklySchedulePeriod period : schedule.getPeriods()) {
                        LocalDate startDate = null;
                        if (period.getDayOfWeek() == date.getDayOfWeek()) {
                            startDate = date;
                        } else if (period.getEndTime().isBefore(period.getStartTime())
                                && period.getDayOfWeek() == date.minusDays(1).getDayOfWeek()) {
                            startDate = date.minusDays(1);
                        }
                        if (startDate == null) {
                            continue;
                        }

                        LocalDateTime start = startDate.atTime(period.getStartTime());
                        LocalDateTime end = startDate.atTime(period.getEndTime());
                        if (period.getEndTime().isBefore(period.getStartTime())) {
                            end = end.plusDays(1);
                        }
                        if (!start.isBefore(dayEnd) || !end.isAfter(dayStart)) {
                            continue;
                        }

                        DoctorAvailabilityRule weeklyRule = new DoctorAvailabilityRule();
                        weeklyRule.setHospitalId(hospitalId);
                        weeklyRule.setDoctorId(doctorId);
                        weeklyRule.setDoctorName(schedule.getDoctorName());
                        weeklyRule.setRuleType(DoctorAvailabilityRule.RuleType.WORKING_HOURS);
                        weeklyRule.setStartDateTime(start);
                        weeklyRule.setEndDateTime(end);
                        weeklyRule.setActive(true);
                        weeklyRule.setNotes("WEEKLY SCHEDULE");
                        effective.add(weeklyRule);
                    }
                });
        return effective;
    }

    private AppointmentAvailabilityResponse getAvailabilityForSlot(
            Long patientId,
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart
    ) {
        LocalDateTime appointmentEnd = appointmentStart
                .plusMinutes(appointmentDurationMinutes);

        if (isBookingDeadlinePassed(
                appointmentStart.toLocalDate(),
                LocalDateTime.now(bookingClock.withZone(IST))
        )) {
            return new AppointmentAvailabilityResponse(
                    false,
                    false,
                    false,
                    BOOKING_DEADLINE_MESSAGE
            );
        }
        if (hasReachedDailyDoctorCapacity(
                hospitalId,
                doctorId,
                doctorName,
                appointmentStart.toLocalDate()
        )) {
            return new AppointmentAvailabilityResponse(
                    false,
                    false,
                    false,
                    DAILY_CAPACITY_MESSAGE
            );
        }

        boolean patientConflict = hasPatientConflict(
                patientId,
                appointmentStart,
                appointmentEnd
        );
        boolean doctorConflict = hasDoctorConflict(
                hospitalId,
                doctorId,
                doctorName,
                appointmentStart,
                appointmentEnd
        );
        String unavailableMessage = getDoctorAvailabilityBlockReason(
                getEffectiveAvailabilityRules(
                        hospitalId,
                        doctorId,
                        doctorName,
                        appointmentStart.toLocalDate()
                ),
                appointmentStart,
                appointmentEnd
        );
        boolean doctorUnavailable = unavailableMessage != null;

        String message = patientConflict
                ? "You already have an appointment during this time. Please select another time slot."
                : doctorConflict
                        ? "This doctor is already booked during this time. Please select another time slot."
                        : doctorUnavailable
                                ? unavailableMessage
                                : "This time slot is available.";

        return new AppointmentAvailabilityResponse(
                !patientConflict && !doctorConflict && !doctorUnavailable,
                patientConflict,
                doctorConflict || doctorUnavailable,
                message
        );
    }

    private AppointmentDayAvailabilityResponse.AvailabilityPeriod toAvailabilityPeriod(
            DoctorAvailabilityRule rule,
            LocalDateTime dayStart,
            LocalDateTime dayEnd
    ) {
        LocalDateTime periodStart = rule.getStartDateTime().isAfter(dayStart)
                ? rule.getStartDateTime()
                : dayStart;
        LocalDateTime periodEnd = rule.getEndDateTime().isBefore(dayEnd)
                ? rule.getEndDateTime()
                : dayEnd;
        return new AppointmentDayAvailabilityResponse.AvailabilityPeriod(
                periodStart.toLocalTime().toString(),
                periodEnd.equals(dayEnd) ? "24:00" : periodEnd.toLocalTime().toString(),
                rule.getRuleType().name(),
                rule.getNotes()
        );
    }

    private boolean hasAppointmentOverlap(
            List<Appointment> appointments,
            LocalDateTime requestedStart,
            LocalDateTime requestedEnd
    ) {
        return appointments.stream().anyMatch(appointment -> {
            LocalDateTime existingStart = appointment.getAppointmentDateTime();
            LocalDateTime existingEnd = existingStart
                    .plusMinutes(appointmentDurationMinutes);
            return existingStart.isBefore(requestedEnd)
                    && existingEnd.isAfter(requestedStart);
        });
    }

    private void validateRequestTime(LocalDateTime appointmentStart) {
        if (appointmentStart == null) {
            throw new IllegalArgumentException("Appointment date and time is required");
        }
        if (appointmentDurationMinutes <= 0) {
            throw new IllegalStateException("Appointment duration must be positive");
        }
        if (!appointmentStart.isAfter(LocalDateTime.now(
                bookingClock.withZone(ZoneId.of(appointmentTimeZone))
        ))) {
            throw new IllegalArgumentException("Appointment must be in the future");
        }
    }

    static boolean isBookingDeadlinePassed(LocalDate appointmentDate, LocalDateTime nowInIst) {
        LocalDateTime bookingDeadline = appointmentDate
                .minusDays(1)
                .atTime(NEXT_DAY_BOOKING_DEADLINE);
        return !appointmentDate.isBefore(nowInIst.toLocalDate())
                && !nowInIst.isBefore(bookingDeadline);
    }

    private boolean hasReachedDailyDoctorCapacity(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDate appointmentDate
    ) {
        return appointmentRepository.countDoctorAppointmentsForDate(
                hospitalId,
                doctorId,
                doctorName,
                List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED),
                appointmentDate.atStartOfDay(),
                appointmentDate.plusDays(1).atStartOfDay()
        ) >= dailyDoctorAppointmentCapacity;
    }

    private boolean hasPatientConflict(
            Long patientId,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd
    ) {
        return hasPatientConflict(
                patientId,
                appointmentStart,
                appointmentEnd,
                null
        );
    }

    private boolean hasPatientConflict(
            Long patientId,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd,
            Long excludedAppointmentId
    ) {
        LocalDateTime earliestStart = appointmentStart
                .minusMinutes(appointmentDurationMinutes);
        return appointmentRepository.findPatientAppointmentsOverlappingWindow(
                patientId,
                List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED),
                earliestStart,
                appointmentEnd
        ).stream().anyMatch(appointment ->
                !Objects.equals(appointment.getId(), excludedAppointmentId)
        );
    }

    private boolean hasDoctorConflict(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd
    ) {
        return hasDoctorConflict(
                hospitalId,
                doctorId,
                doctorName,
                appointmentStart,
                appointmentEnd,
                null
        );
    }

    private boolean hasDoctorConflict(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd,
            Long excludedAppointmentId
    ) {
        LocalDateTime earliestStart = appointmentStart
                .minusMinutes(appointmentDurationMinutes);
        return appointmentRepository.findDoctorAppointmentsOverlappingWindow(
                hospitalId,
                doctorId,
                doctorName,
                List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED),
                earliestStart,
                appointmentEnd
        ).stream().anyMatch(appointment ->
                !Objects.equals(appointment.getId(), excludedAppointmentId)
        );
    }

    private void validateDoctorAvailability(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd
    ) {
        List<DoctorAvailabilityRule> matchingRules = getEffectiveAvailabilityRules(
                        hospitalId,
                        doctorId,
                        doctorName,
                        appointmentStart.toLocalDate()
                ).stream()
                .filter(rule -> rule.getStartDateTime().isBefore(appointmentEnd)
                        && rule.getEndDateTime().isAfter(appointmentStart))
                .toList();
        String blockReason = getDoctorAvailabilityBlockReason(
                matchingRules,
                appointmentStart,
                appointmentEnd
        );
        if (blockReason != null) {
            logger.warn(
                    "Rejecting appointment outside doctor availability: hospitalId={}, doctorId={}, interval={}..{}, matchedRules={}, reason={}",
                    hospitalId,
                    doctorId,
                    appointmentStart,
                    appointmentEnd,
                    matchingRules.stream()
                            .map(rule -> rule.getRuleType() + "@"
                                    + rule.getStartDateTime() + ".."
                                    + rule.getEndDateTime())
                            .toList(),
                    blockReason
            );
            throw new AppointmentConflictException(
                    "DOCTOR_UNAVAILABLE",
                    blockReason
            );
        }
    }

    private boolean hasDoctorAvailabilityBlock(
            String hospitalId,
            String doctorId,
            String doctorName,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd
    ) {
        List<DoctorAvailabilityRule> rules = getEffectiveAvailabilityRules(
                        hospitalId,
                        doctorId,
                        doctorName,
                        appointmentStart.toLocalDate()
                ).stream()
                .filter(rule -> rule.getStartDateTime().isBefore(appointmentEnd)
                        && rule.getEndDateTime().isAfter(appointmentStart))
                .toList();
        return hasDoctorAvailabilityBlock(rules, appointmentStart, appointmentEnd);
    }

    private String normalizeDoctorId(String doctorId) {
        if (doctorId == null || doctorId.isBlank()) {
            return null;
        }
        String normalized = doctorId.trim();
        if (normalized.length() > 100) {
            throw new IllegalArgumentException("Doctor ID must not exceed 100 characters");
        }
        return normalized;
    }

    private void validateDoctorExistsForAvailability(String hospitalId, String doctorId) {
        if (doctorId != null
                && doctorProfileRepository.findByHospitalIdAndDoctorId(
                        hospitalId, doctorId
                ).isEmpty()) {
            throw new IllegalArgumentException(
                    "The requested doctor does not belong to this hospital"
            );
        }
    }

    private boolean hasDoctorAvailabilityBlock(
            List<DoctorAvailabilityRule> rules,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd
    ) {
        return getDoctorAvailabilityBlockReason(rules, appointmentStart, appointmentEnd) != null;
    }

    private String getDoctorAvailabilityBlockReason(
            List<DoctorAvailabilityRule> rules,
            LocalDateTime appointmentStart,
            LocalDateTime appointmentEnd
    ) {
        boolean withinWorkingHours = false;
        for (DoctorAvailabilityRule rule : rules) {
            if (isDemoAvailabilityRule(rule)) {
                continue;
            }
            boolean overlapsAppointment = rule.getStartDateTime().isBefore(appointmentEnd)
                    && rule.getEndDateTime().isAfter(appointmentStart);
            if (!overlapsAppointment) {
                continue;
            }
            if (rule.getRuleType() == DoctorAvailabilityRule.RuleType.SURGERY) {
                return "This time is not available because it overlaps a recorded surgery.";
            }
            if (rule.getRuleType() == DoctorAvailabilityRule.RuleType.OFF_DUTY) {
                return "This time is not available because the doctor is off duty.";
            }
            if (rule.getRuleType() == DoctorAvailabilityRule.RuleType.BLOCKED) {
                return "This time is not available because it overlaps a recorded blocked period.";
            }
            if (rule.getRuleType() == DoctorAvailabilityRule.RuleType.WORKING_HOURS
                    && !rule.getStartDateTime().isAfter(appointmentStart)
                    && !rule.getEndDateTime().isBefore(appointmentEnd)) {
                withinWorkingHours = true;
            }
        }
        return withinWorkingHours
                ? null
                : "This time is not available because it is outside the doctor's working hours.";
    }

    private boolean isDemoAvailabilityRule(DoctorAvailabilityRule rule) {
        return rule.getNotes() != null
                && rule.getNotes().startsWith(DEMO_AVAILABILITY_NOTE_PREFIX);
    }

    private boolean overlaps(
            LocalDateTime firstStart,
            LocalDateTime firstEnd,
            LocalDateTime secondStart,
            LocalDateTime secondEnd
    ) {
        return firstStart.isBefore(secondEnd) && firstEnd.isAfter(secondStart);
    }

    private boolean coversAllWorkingPeriods(
            List<DoctorAvailabilityRule> workingPeriods,
            List<DoctorAvailabilityRule> blockingPeriods
    ) {
        if (workingPeriods.isEmpty()) {
            return false;
        }
        return workingPeriods.stream().allMatch(working -> {
            LocalDateTime coveredUntil = working.getStartDateTime();
            List<DoctorAvailabilityRule> overlappingBlocks = blockingPeriods.stream()
                    .filter(block -> overlaps(
                            working.getStartDateTime(),
                            working.getEndDateTime(),
                            block.getStartDateTime(),
                            block.getEndDateTime()
                    ))
                    .sorted((first, second) ->
                            first.getStartDateTime().compareTo(second.getStartDateTime()))
                    .toList();
            for (DoctorAvailabilityRule block : overlappingBlocks) {
                if (block.getStartDateTime().isAfter(coveredUntil)) {
                    return false;
                }
                if (block.getEndDateTime().isAfter(coveredUntil)) {
                    coveredUntil = block.getEndDateTime();
                }
                if (!coveredUntil.isBefore(working.getEndDateTime())) {
                    return true;
                }
            }
            return !coveredUntil.isBefore(working.getEndDateTime());
        });
    }

    // -------------------------------------------------
    // Patient appointments
    // -------------------------------------------------

    public List<Appointment> getPatientAppointments(Long patientId) {

        return appointmentRepository
                .findByPatientIdOrderByAppointmentDateTimeDesc(patientId);
    }

    // -------------------------------------------------
    // Hospital appointments
    // -------------------------------------------------

    public List<Appointment> getHospitalAppointments(String hospitalId) {

        Hospital hospital = hospitalRepository.findById(hospitalId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Hospital not found")
                );

        return appointmentRepository
                .findByHospitalIdOrderByAppointmentDateTimeDesc(
                        hospital.getId()
                );
    }

    // -------------------------------------------------
    // Get appointment
    // -------------------------------------------------

    public Appointment getAppointment(Long id) {

        return appointmentRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Appointment not found")
                );
    }

    // -------------------------------------------------
    // Cancel appointment
    // -------------------------------------------------

    @Transactional(
            propagation = Propagation.REQUIRES_NEW,
            isolation = Isolation.READ_COMMITTED
    )
    public Appointment updateAppointmentStatus(
            Long appointmentId,
            User actingUser,
            AppointmentStatus newStatus,
            String reason
    ) {
        if (actingUser == null) {
            throw new IllegalArgumentException("Authentication required");
        }

        Appointment appointment = getAppointment(appointmentId);

        if (actingUser.getRole() == Role.HOSPITAL) {
            String associatedHospitalId = actingUser.getAssociatedHospitalId();
            if (associatedHospitalId == null || !associatedHospitalId.equals(appointment.getHospitalId())) {
                throw new SecurityException("You are not allowed to update appointments for this hospital");
            }

            if (newStatus == AppointmentStatus.CANCELLED) {
                throw new SecurityException("Hospital staff cannot cancel appointments directly");
            }
        } else if (actingUser.getRole() != Role.SUPERADMIN) {
            throw new SecurityException("Only hospital staff and superadmins can update appointment status");
        }

        if (isTimeReservingStatus(newStatus)) {
            userRepository.findByIdForUpdate(appointment.getPatientId())
                    .orElseThrow(() ->
                            new IllegalArgumentException("Patient not found")
                    );
            hospitalRepository.findByIdForUpdate(appointment.getHospitalId())
                    .orElseThrow(() ->
                            new IllegalArgumentException("Hospital not found")
                    );

            LocalDateTime appointmentStart = appointment.getAppointmentDateTime();
            LocalDateTime appointmentEnd = appointmentStart
                    .plusMinutes(appointmentDurationMinutes);

            if (!isTimeReservingStatus(appointment.getStatus())) {
                if (isBookingDeadlinePassed(
                        appointmentStart.toLocalDate(),
                        LocalDateTime.now(bookingClock.withZone(IST))
                )) {
                    throw new AppointmentConflictException(
                            "APPOINTMENT_BOOKING_DEADLINE_PASSED",
                            BOOKING_DEADLINE_MESSAGE
                    );
                }

                String doctorId = normalizeDoctorId(appointment.getDoctorId());
                String doctorName = appointment.getDoctorName().trim();

                if (hasPatientConflict(
                        appointment.getPatientId(),
                        appointmentStart,
                        appointmentEnd,
                        appointment.getId()
                )) {
                    throw new AppointmentConflictException(
                            "PATIENT_APPOINTMENT_CONFLICT",
                            "The patient has another appointment during this time. The status cannot be changed."
                    );
                }

                if (hasDoctorConflict(
                        appointment.getHospitalId(),
                        doctorId,
                        doctorName,
                        appointmentStart,
                        appointmentEnd,
                        appointment.getId()
                )) {
                    throw new AppointmentConflictException(
                            "DOCTOR_APPOINTMENT_CONFLICT",
                            "This doctor has another appointment during this time. The status cannot be changed."
                    );
                }

                if (hasReachedDailyDoctorCapacity(
                        appointment.getHospitalId(),
                        doctorId,
                        doctorName,
                        appointmentStart.toLocalDate()
                )) {
                    throw new AppointmentConflictException(
                            "DOCTOR_DAILY_CAPACITY_REACHED",
                            DAILY_CAPACITY_MESSAGE
                    );
                }
            }
        }

        appointment.setStatus(newStatus);
        appointment.setUpdatedAt(LocalDateTime.now());

        Appointment updated = appointmentRepository.save(appointment);

        if (reason != null && !reason.isBlank()) {
            updated.setReason(reason);
            updated = appointmentRepository.save(updated);
        }

        return updated;
    }

    private boolean isTimeReservingStatus(AppointmentStatus status) {
        return status == AppointmentStatus.PENDING
                || status == AppointmentStatus.CONFIRMED;
    }

    @Transactional
    public Appointment cancelAppointment(
            Long appointmentId,
            Long patientId
    ) {

        Appointment appointment = getAppointment(appointmentId);

        if (!appointment.getPatientId().equals(patientId)) {
            throw new IllegalArgumentException(
                    "You are not allowed to cancel this appointment"
            );
        }

        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new IllegalArgumentException(
                    "Completed appointments cannot be cancelled"
            );
        }

        appointment.setStatus(AppointmentStatus.CANCELLED);

        Appointment cancelled = appointmentRepository.save(appointment);
        notificationService.onAppointmentSaved(cancelled);
        return cancelled;
    }
}
package org.aegishealth.backend.service;

import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailRun;
import org.aegishealth.backend.entity.DailyDoctorEmailRunStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailSmtpStatus;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.aegishealth.backend.repository.DailyDoctorEmailDeliveryRepository;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.LocalTime;
import java.time.Clock;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Component
public class DailyDoctorAppointmentEmailScheduler {

    static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final Logger log = LoggerFactory.getLogger(DailyDoctorAppointmentEmailScheduler.class);
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd-MM-yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter EMAIL_DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd MMMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter SUBJECT_DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd MMMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter EXECUTION_TIME_FORMAT =
            DateTimeFormatter.ofPattern("hh:mm:ss a", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    private static final List<AppointmentStatus> EMAIL_STATUSES =
            List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED);

    private final AppointmentRepository appointmentRepository;
    private final DoctorProfileRepository doctorProfileRepository;
    private final HospitalRepository hospitalRepository;
    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final DailyDoctorEmailDeliveryService deliveryService;
    private final DailyDoctorEmailDeliveryRepository deliveryRepository;
    private final DailyDoctorEmailRunService runService;
    private Clock schedulerClock = Clock.system(IST);

    @Value("${aegis.daily-doctor-email.enabled:false}")
    private boolean enabled;

    @Value("${aegis.daily-doctor-email.max-attempts:3}")
    private int maxAttempts;

    public DailyDoctorAppointmentEmailScheduler(
            AppointmentRepository appointmentRepository,
            DoctorProfileRepository doctorProfileRepository,
            HospitalRepository hospitalRepository,
            PatientRepository patientRepository,
            UserRepository userRepository,
            EmailService emailService,
            DailyDoctorEmailDeliveryService deliveryService,
            DailyDoctorEmailDeliveryRepository deliveryRepository,
            DailyDoctorEmailRunService runService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.doctorProfileRepository = doctorProfileRepository;
        this.hospitalRepository = hospitalRepository;
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.deliveryService = deliveryService;
        this.deliveryRepository = deliveryRepository;
        this.runService = runService;
    }

    @Scheduled(cron = "0 */5 20-21 * * *", zone = "Asia/Kolkata")
    @Scheduled(cron = "0 0 22 * * *", zone = "Asia/Kolkata")
    public void sendDailyAppointmentEmails() {
        if (!enabled) {
            log.info("[AegisHealth Scheduler] Daily appointment email job skipped: disabled.");
            return;
        }

        LocalDateTime executionTime = LocalDateTime.now(schedulerClock);
        if (!isWithinSchedulerWindow(executionTime.toLocalTime())) {
            log.info("[AegisHealth Scheduler] Daily appointment email job skipped: outside the IST evening window.");
            return;
        }
        LocalDate executionDate = executionTime.toLocalDate();
        LocalDate appointmentDate = targetAppointmentDate(executionDate);
        long startNanos = System.nanoTime();
        log.info("[AegisHealth Scheduler] Daily appointment email job started.");
        log.info(
                "Execution Date: {}\nExecution Time: {} IST\nAppointment Date: {}",
                executionTime.toLocalDate().format(DATE_FORMAT),
                executionTime.format(EXECUTION_TIME_FORMAT),
                appointmentDate.format(DATE_FORMAT)
        );

        processDailyRun(appointmentDate, "CRON", startNanos);
    }

    @Scheduled(fixedDelayString = "${aegis.daily-doctor-email.retry-interval-ms:300000}")
    @Async("dailyDoctorEmailExecutor")
    public void retryFailedEmails() {
        if (!enabled) {
            return;
        }
        LocalDateTime executionTime = LocalDateTime.now(schedulerClock);
        if (!isWithinSchedulerWindow(executionTime.toLocalTime())) {
            return;
        }
        retryFailedEmailsForDate(targetAppointmentDate(executionTime.toLocalDate()));
    }

    private void retryFailedEmailsForDate(LocalDate appointmentDate) {
        Optional<DailyDoctorEmailRunService.RunClaim> claim = runService.claim(appointmentDate, "RETRY");
        if (claim.isEmpty()) {
            log.info(
                    "Daily retry processing skipped: another instance owns the run for {}.",
                    appointmentDate.format(DATE_FORMAT)
            );
            return;
        }
        try {
            deliveryService.recoverStaleClaims(appointmentDate);
            LocalDateTime now = LocalDateTime.now(schedulerClock);
            List<DoctorProfile> retryProfiles = deliveryRepository.findByAppointmentDateAndStatusIn(
                            appointmentDate,
                            List.of(DailyDoctorEmailStatus.FAILED, DailyDoctorEmailStatus.PENDING)
                    ).stream()
                    .filter(delivery -> delivery.getAttemptCount() < maxAttempts)
                    .filter(delivery -> delivery.getStatus() == DailyDoctorEmailStatus.PENDING
                            ? delivery.getLeaseExpiresAt() != null && !delivery.getLeaseExpiresAt().isAfter(now)
                            : delivery.getSmtpSubmissionStatus() != DailyDoctorEmailSmtpStatus.PERMANENT_FAILURE
                                    && (delivery.getNextAttemptAt() == null
                                            || !delivery.getNextAttemptAt().isAfter(now)))
                    .map(delivery -> doctorProfileRepository
                            .findByHospitalIdAndDoctorId(delivery.getHospitalId(), delivery.getDoctorId())
                            .orElse(null))
                    .filter(profile -> profile != null)
                    .distinct()
                    .toList();
            if (!retryProfiles.isEmpty()) {
                dispatchForDate(appointmentDate, retryProfiles, claim.get());
            }
            refreshDailyRunStatus(appointmentDate, claim.get());
        } catch (RuntimeException exception) {
            runService.complete(
                    claim.get(),
                    DailyDoctorEmailRunStatus.FAILED,
                    0,
                    0,
                    exception.getClass().getSimpleName()
            );
            throw exception;
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    public void recoverMissedExecutionAfterRestart() {
        if (!enabled) {
            return;
        }
        LocalDateTime executionTime = LocalDateTime.now(schedulerClock);
        if (!isWithinSchedulerWindow(executionTime.toLocalTime())) {
            log.info("[AegisHealth Scheduler] Startup catch-up skipped: outside the IST evening window.");
            return;
        }
        LocalDate executionDate = executionTime.toLocalDate();
        LocalDate appointmentDate = targetAppointmentDate(executionDate);
        Optional<DailyDoctorEmailRun> previousRun = runService.find(appointmentDate);
        if (previousRun.isPresent()
                && previousRun.get().getStatus() == DailyDoctorEmailRunStatus.COMPLETED) {
            log.info(
                    "[AegisHealth Scheduler] Startup recovery skipped: daily run for {} already completed.",
                    appointmentDate.format(DATE_FORMAT)
            );
            return;
        }
        log.info(
                "[AegisHealth Scheduler] Starting next-day catch-up for {} after backend startup.",
                appointmentDate.format(DATE_FORMAT)
        );
        processDailyRun(appointmentDate, "STARTUP_CATCH_UP", System.nanoTime());
    }

    public static LocalDate targetAppointmentDate(LocalDate executionDate) {
        return executionDate.plusDays(1);
    }

    public static LocalDate startupCatchUpAppointmentDate(
            LocalDate executionDate,
            LocalTime executionTime
    ) {
        return isWithinSchedulerWindow(executionTime)
                ? targetAppointmentDate(executionDate)
                : executionDate;
    }

    static boolean isWithinSchedulerWindow(LocalTime executionTime) {
        return !executionTime.isBefore(LocalTime.of(20, 0))
                && !executionTime.isAfter(LocalTime.of(22, 0));
    }

    public void sendForDate(LocalDate date, List<DoctorProfile> profiles) {
        dispatchForDate(date, profiles);
    }

    private DispatchResult dispatchForDate(LocalDate date, List<DoctorProfile> profiles) {
        return dispatchForDate(date, profiles, null);
    }

    private DispatchResult dispatchForDate(
            LocalDate date,
            List<DoctorProfile> profiles,
            DailyDoctorEmailRunService.RunClaim runClaim
    ) {
        int recovered = deliveryService.recoverStaleClaims(date);
        if (recovered > 0) {
            log.warn("Daily email recovery updated {} stale delivery claim(s) for {}.", recovered, date);
        }
        DispatchResult dispatch = loadDispatch(date, profiles);
        List<DoctorProfile> matchingProfiles = doctorProfileRepository.findAll();
        if (matchingProfiles.isEmpty()) {
            matchingProfiles = profiles;
        }
        for (DoctorProfile profile : profiles) {
            if (runClaim != null && !runService.renew(runClaim)) {
                throw new IllegalStateException("Daily email run lease is no longer owned by this instance");
            }
            List<Appointment> doctorAppointments = dispatch.groupedAppointments()
                    .getOrDefault(identity(profile), List.of());
            log.info(
                    "Daily schedule grouped: doctor={}, appointments={}",
                    profile.getDoctorName(),
                    doctorAppointments.size()
            );
            sendForDoctor(
                    profile,
                    date,
                    loadAppointmentsForDoctor(date, profile, matchingProfiles)
            );
        }
        return dispatch;
    }

    private List<Appointment> loadAppointmentsForDoctor(
            LocalDate date,
            DoctorProfile profile,
            List<DoctorProfile> matchingProfiles
    ) {
        List<Appointment> latestAppointments = appointmentRepository.findDailyEmailAppointments(
                date.atStartOfDay(),
                date.plusDays(1).atStartOfDay(),
                EMAIL_STATUSES
        );
        return groupAppointments(latestAppointments, matchingProfiles)
                .getOrDefault(identity(profile), List.of());
    }

    private DispatchResult loadDispatch(LocalDate date, List<DoctorProfile> profiles) {
        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime nextDayStart = date.plusDays(1).atStartOfDay();
        List<Appointment> appointments = appointmentRepository.findDailyEmailAppointments(
                dayStart,
                nextDayStart,
                EMAIL_STATUSES
        );
        Map<DoctorIdentity, List<Appointment>> grouped = groupAppointments(appointments, profiles);
        int assignedAppointmentCount = grouped.values().stream().mapToInt(List::size).sum();
        int unmatchedAppointmentCount = appointments.size() - assignedAppointmentCount;

        log.info(
                "Appointment date {}: {} appointments retrieved; {} doctors identified.",
                date.format(DATE_FORMAT),
                appointments.size(),
                profiles.size()
        );
        if (unmatchedAppointmentCount > 0) {
            log.warn(
                    "Daily schedule grouping skipped {} appointment(s) that could not be matched to a doctor profile for {}.",
                    unmatchedAppointmentCount,
                    date.format(DATE_FORMAT)
            );
        }
        return new DispatchResult(appointments.size(), profiles.size(), unmatchedAppointmentCount, grouped);
    }

    private void processDailyRun(LocalDate date, String source, long startNanos) {
        Optional<DailyDoctorEmailRunService.RunClaim> claim = runService.claim(date, source);
        if (claim.isEmpty()) {
            log.info(
                    "[AegisHealth Scheduler] Daily run skipped: another instance owns the run (date={}, source={}).",
                    date.format(DATE_FORMAT),
                    source
            );
            return;
        }
        String result = "FAILED";
        int appointmentCount = 0;
        int doctorCount = 0;
        try {
            DispatchResult dispatch = dispatchForDate(date, doctorProfileRepository.findAll(), claim.get());
            appointmentCount = dispatch.appointmentCount();
            doctorCount = dispatch.doctorCount();
            RunOutcome outcome = evaluateRunOutcome(date, dispatch);
            boolean completed = runService.complete(
                    claim.get(),
                    outcome.status(),
                    appointmentCount,
                    doctorCount,
                    outcome.failureReason()
            );
            result = completed ? outcome.status().name() : "LEASE_LOST";
        } catch (RuntimeException exception) {
            boolean recorded = runService.complete(
                    claim.get(),
                    DailyDoctorEmailRunStatus.FAILED,
                    appointmentCount,
                    doctorCount,
                    exception.getClass().getSimpleName()
            );
            if (!recorded) {
                log.warn(
                        "[AegisHealth Scheduler] Failed run could not be updated because its lease was lost (date={}, source={}).",
                        date.format(DATE_FORMAT),
                        source
                );
            }
            log.error(
                    "[AegisHealth Scheduler] Daily appointment email run failed (date={}, source={}).",
                    date.format(DATE_FORMAT),
                    source,
                    exception
            );
            throw exception;
        } finally {
            log.info(
                    "[AegisHealth Scheduler] Daily run finished (date={}, source={}, result={}, durationMs={}).",
                    date.format(DATE_FORMAT),
                    source,
                    result,
                    (System.nanoTime() - startNanos) / 1_000_000
            );
        }
    }

    private void refreshDailyRunStatus(
            LocalDate date,
            DailyDoctorEmailRunService.RunClaim runClaim
    ) {
        DispatchResult currentDispatch = loadDispatch(date, doctorProfileRepository.findAll());
        RunOutcome outcome = evaluateRunOutcome(date, currentDispatch);
        boolean completed = runService.complete(
                runClaim,
                outcome.status(),
                currentDispatch.appointmentCount(),
                currentDispatch.doctorCount(),
                outcome.failureReason()
        );
        log.info(
                "[AegisHealth Scheduler] Daily run status recalculated after retry (date={}, status={}).",
                date.format(DATE_FORMAT),
                completed ? outcome.status() : "LEASE_LOST"
        );
    }

    private RunOutcome evaluateRunOutcome(LocalDate date, DispatchResult dispatch) {
        List<DailyDoctorEmailStatus> statuses = List.of(
                DailyDoctorEmailStatus.PENDING,
                DailyDoctorEmailStatus.SUBMITTING,
                DailyDoctorEmailStatus.SENT,
                DailyDoctorEmailStatus.FAILED,
                DailyDoctorEmailStatus.UNKNOWN,
                DailyDoctorEmailStatus.SKIPPED
        );
        Map<DoctorIdentity, org.aegishealth.backend.entity.DailyDoctorEmailDelivery> deliveriesByDoctor =
                new HashMap<>();
        for (org.aegishealth.backend.entity.DailyDoctorEmailDelivery delivery
                : deliveryRepository.findByAppointmentDateAndStatusIn(date, statuses)) {
            deliveriesByDoctor.put(
                    new DoctorIdentity(delivery.getHospitalId(), delivery.getDoctorId()),
                    delivery
            );
        }

        long unresolvedDeliveries = 0;
        long skippedEligibleDoctors = 0;
        for (Map.Entry<DoctorIdentity, List<Appointment>> entry
                : dispatch.groupedAppointments().entrySet()) {
            if (entry.getValue().isEmpty()) {
                continue;
            }
            org.aegishealth.backend.entity.DailyDoctorEmailDelivery delivery =
                    deliveriesByDoctor.get(entry.getKey());
            if (delivery == null || delivery.getStatus() != DailyDoctorEmailStatus.SENT) {
                unresolvedDeliveries++;
                if (delivery != null && delivery.getStatus() == DailyDoctorEmailStatus.SKIPPED) {
                    skippedEligibleDoctors++;
                }
            }
        }

        if (unresolvedDeliveries > 0 || dispatch.unmatchedAppointmentCount() > 0) {
            return new RunOutcome(
                    DailyDoctorEmailRunStatus.PARTIAL,
                    "unresolvedDeliveries=" + unresolvedDeliveries
                            + ", skippedEligibleDoctors=" + skippedEligibleDoctors
                            + ", unmatchedAppointments=" + dispatch.unmatchedAppointmentCount()
            );
        }
        if (dispatch.appointmentCount() == 0) {
            return new RunOutcome(
                    DailyDoctorEmailRunStatus.SKIPPED,
                    "No eligible appointments were found for this date"
            );
        }
        return new RunOutcome(DailyDoctorEmailRunStatus.COMPLETED, null);
    }

    private Map<DoctorIdentity, List<Appointment>> groupAppointments(
            List<Appointment> appointments,
            List<DoctorProfile> profiles
    ) {
        Map<String, List<DoctorProfile>> profilesByHospitalAndName = new HashMap<>();
        Map<DoctorIdentity, DoctorProfile> profilesByIdentity = new HashMap<>();
        for (DoctorProfile profile : profiles) {
            profilesByIdentity.put(identity(profile), profile);
            profilesByHospitalAndName
                    .computeIfAbsent(nameKey(profile.getHospitalId(), profile.getDoctorName()), ignored -> new ArrayList<>())
                    .add(profile);
        }

        Map<DoctorIdentity, List<Appointment>> grouped = new HashMap<>();
        for (Appointment appointment : appointments) {
            DoctorProfile matchedProfile = null;
            if (appointment.getDoctorId() != null && !appointment.getDoctorId().isBlank()) {
                matchedProfile = profilesByIdentity.get(
                        new DoctorIdentity(appointment.getHospitalId(), appointment.getDoctorId())
                );
            } else {
                List<DoctorProfile> matches = profilesByHospitalAndName.getOrDefault(
                        nameKey(appointment.getHospitalId(), appointment.getDoctorName()),
                        List.of()
                );
                if (matches.size() == 1) {
                    matchedProfile = matches.get(0);
                } else if (matches.size() > 1) {
                    log.warn(
                            "Skipping appointment {} for legacy doctor name because it matches multiple profiles at hospital {}",
                            appointment.getId(),
                            appointment.getHospitalId()
                    );
                }
            }
            if (matchedProfile != null) {
                grouped.computeIfAbsent(identity(matchedProfile), ignored -> new ArrayList<>()).add(appointment);
            }
        }
        return grouped;
    }

    private void sendForDoctor(DoctorProfile profile, LocalDate date, List<Appointment> appointments) {
        if (appointments.isEmpty()) {
            deliveryService.recordSkipped(profile, date, 0, "NO_ELIGIBLE_APPOINTMENTS");
            log.info(
                    "Daily appointment email skipped: no eligible appointments (hospitalId={}, doctorId={}, date={}).",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT)
            );
            return;
        }
        if (!isValidEmail(profile.getEmail())) {
            deliveryService.recordSkipped(
                    profile,
                    date,
                    appointments.size(),
                    "MISSING_OR_INVALID_RECIPIENT_EMAIL"
            );
            log.warn(
                    "Skipping daily appointment email: doctor profile has no valid email; persisted as SKIPPED "
                            + "(hospitalId={}, doctorId={}, date={})",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT)
            );
            return;
        }

        Hospital hospital = hospitalRepository.findById(profile.getHospitalId()).orElse(null);
        if (hospital == null) {
            deliveryService.recordSkipped(profile, date, appointments.size(), "HOSPITAL_RECORD_NOT_FOUND");
            log.warn(
                    "Skipping daily appointment email: hospital profile not found; persisted as SKIPPED "
                            + "(hospitalId={}, doctorId={}, date={})",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT)
            );
            return;
        }
        Optional<DailyDoctorEmailDeliveryService.DeliveryClaim> claim = deliveryService.claimAttempt(
                profile,
                date,
                profile.getEmail(),
                appointments.size()
        );
        if (claim.isEmpty()) {
            log.info(
                    "Daily email not sent: delivery already claimed (hospitalId={}, doctorId={}, date={}).",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT)
            );
            return;
        }
        String leaseToken = claim.get().leaseToken();

        List<Appointment> chronologicalAppointments = appointments.stream()
                .sorted(Comparator.comparing(Appointment::getAppointmentDateTime))
                .toList();
        String subject = "AegisHealth – Daily Patient Appointment Schedule | "
                + date.format(SUBJECT_DATE_FORMAT);
        String htmlBody;
        try {
            htmlBody = renderEmail(profile, hospital, chronologicalAppointments, date);
            log.info(
                    "Daily email generation: SUCCESS (doctor={}, appointments={}).",
                    profile.getDoctorName(),
                    chronologicalAppointments.size()
            );
        } catch (RuntimeException exception) {
            deliveryService.markFailed(
                    profile,
                    date,
                    leaseToken,
                    "Email generation failed: " + exception.getClass().getSimpleName(),
                    true
            );
            log.error(
                    "Daily email generation: FAILED; delivery status=FAILED "
                            + "(hospitalId={}, doctorId={}, date={}, error={}).",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT),
                    exception.getClass().getSimpleName()
            );
            return;
        }

        log.info(
                "Submitting daily email to doctor={} recipient={} (hospitalId={}, date={}).",
                profile.getDoctorName(),
                maskEmail(profile.getEmail()),
                profile.getHospitalId(),
                date.format(DATE_FORMAT)
        );
        try {
            if (!deliveryService.markSubmitting(profile, date, leaseToken)) {
                log.warn(
                        "Daily email SMTP submission skipped: claim lease is no longer owned "
                                + "(hospitalId={}, doctorId={}, date={}).",
                        profile.getHospitalId(),
                        profile.getDoctorId(),
                        date.format(DATE_FORMAT)
                );
                return;
            }
            EmailService.EmailResult result = emailService.sendHtmlEmailWithResult(
                    profile.getEmail(),
                    subject,
                    htmlBody
            );
            if (result.outcome() != EmailService.EmailOutcome.SENT) {
                deliveryService.markFailed(
                        profile,
                        date,
                        leaseToken,
                        "SMTP is not configured; email was not submitted",
                        true
                );
                log.warn(
                        "SMTP submission: NOT ATTEMPTED; delivery status=FAILED "
                                + "(SMTP is not configured; hospitalId={}, doctorId={}, date={}).",
                        profile.getHospitalId(),
                        profile.getDoctorId(),
                        date.format(DATE_FORMAT)
                );
                return;
            }
            deliveryService.markSent(profile, date, leaseToken, result.messageId());
            log.info(
                    "SMTP submission: SUCCESS; delivery status=SENT (inbox receipt is not verified) "
                            + "(hospitalId={}, doctorId={}, date={}, messageId={}).",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT),
                    result.messageId() == null ? "unavailable" : result.messageId()
            );
        } catch (Exception exception) {
            deliveryService.markFailed(
                    profile,
                    date,
                    leaseToken,
                    "SMTP submission failed: " + exception.getClass().getSimpleName(),
                    emailService.isPermanentFailure(exception)
            );
            log.error(
                    "SMTP submission: FAILED; delivery status=FAILED "
                            + "(hospitalId={}, doctorId={}, date={}, error={}).",
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date.format(DATE_FORMAT),
                    exception.getClass().getSimpleName()
            );
        }
    }

    private String renderEmail(
            DoctorProfile profile,
            Hospital hospital,
            List<Appointment> appointments,
            LocalDate date
    ) {
        StringBuilder html = new StringBuilder()
                .append("<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">")
                .append("<meta charset=\"UTF-8\"><title>AegisHealth Daily Appointment Schedule</title></head>")
                .append("<body style=\"margin:0;padding:24px;background-color:#f1f5f9;font-family:Arial,sans-serif;color:#172033;\">")
                .append("<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:760px;margin:0 auto;background:#ffffff;border-collapse:collapse;\">")
                .append("<tr><td style=\"padding:24px;background:#0f3d4a;color:#ffffff;\">")
                .append("<div style=\"font-size:13px;font-weight:bold;letter-spacing:1px;\">AEGISHEALTH</div>")
                .append("<div style=\"font-size:22px;font-weight:bold;margin-top:8px;\">Daily Doctor Appointment Schedule</div>")
                .append("</td></tr><tr><td style=\"padding:24px;\">")
                .append("<div style=\"margin:0 0 20px;padding:18px;background:#e6f4f1;border-left:5px solid #0f766e;font-size:20px;font-weight:bold;\">")
                .append("Total Appointments Scheduled: ")
                .append(appointments.size())
                .append("</div>")
                .append("<h2 style=\"margin:0 0 16px;font-size:20px;\">Doctor: ")
                .append(escape(profile.getDoctorName()))
                .append("</h2><p style=\"margin:8px 0;\"><strong>Hospital:</strong> ")
                .append(escape(hospital.getName()))
                .append("</p><p style=\"margin:8px 0;\"><strong>Appointment date:</strong> ")
                .append(escape(date.format(EMAIL_DATE_FORMAT)))
                .append("</p>");

        html.append("<h3 style=\"margin:24px 0 12px;\">Patient Appointment Details</h3>");
        int serialNumber = 1;
        for (Appointment appointment : appointments) {
            html.append("<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" ")
                    .append("style=\"margin:0 0 16px;border:1px solid #cbd5e1;border-collapse:collapse;\">")
                    .append("<tr><td style=\"padding:14px;background:#f8fafc;font-size:17px;font-weight:bold;\">Appointment ")
                    .append(serialNumber++)
                    .append("</td></tr><tr><td style=\"padding:14px;line-height:1.7;\">")
                    .append("<strong>Patient Name:</strong> ")
                    .append(escape(patientName(appointment)))
                    .append("<br><strong>Consultation Requirement:</strong> ")
                    .append(escape(appointment.getReason() == null || appointment.getReason().isBlank()
                            ? "Not provided"
                            : appointment.getReason()))
                    .append("<br><strong>Appointment Date:</strong> ")
                    .append(escape(appointment.getAppointmentDateTime().toLocalDate().format(EMAIL_DATE_FORMAT)))
                    .append("<br><strong>Appointment Time (IST):</strong> ")
                    .append(escape(appointment.getAppointmentDateTime().format(TIME_FORMAT)))
                    .append("<br><strong>Appointment Status:</strong> ")
                    .append(escape(appointment.getStatus().name()))
                    .append("</td></tr></table>");
        }
        return html.append("</td></tr></table></body></html>").toString();
    }

    private String patientName(Appointment appointment) {
        Patient patient = patientRepository.findByUserId(appointment.getPatientId()).orElse(null);
        if (patient != null && patient.getName() != null && !patient.getName().isBlank()) {
            return patient.getName();
        }
        User user = userRepository.findById(appointment.getPatientId()).orElse(null);
        if (user != null && user.getName() != null && !user.getName().isBlank()) {
            return user.getName();
        }
        log.warn("Patient name unavailable for appointment {}", appointment.getId());
        return "Patient name unavailable";
    }

    private boolean isValidEmail(String email) {
        if (email == null || email.isBlank()) {
            return false;
        }
        int atIndex = email.indexOf('@');
        if (atIndex <= 0
                || atIndex != email.lastIndexOf('@')
                || email.indexOf('.', atIndex) < 0
                || email.endsWith(".")) {
            return false;
        }
        try {
            InternetAddress address = new InternetAddress(email);
            address.validate();
            return email.equals(address.getAddress());
        } catch (AddressException exception) {
            return false;
        }
    }

    private String escape(String value) {
        return HtmlUtils.htmlEscape(value == null ? "" : value);
    }

    private String maskEmail(String email) {
        int atIndex = email.indexOf('@');
        return email.substring(0, 1) + "***" + email.substring(atIndex);
    }

    private DoctorIdentity identity(DoctorProfile profile) {
        return new DoctorIdentity(profile.getHospitalId(), profile.getDoctorId());
    }

    private String nameKey(String hospitalId, String doctorName) {
        return hospitalId + "\u0000" + (doctorName == null ? "" : doctorName.trim().toLowerCase(Locale.ROOT));
    }

    private record DoctorIdentity(String hospitalId, String doctorId) {
    }

    private record DispatchResult(
            int appointmentCount,
            int doctorCount,
            int unmatchedAppointmentCount,
            Map<DoctorIdentity, List<Appointment>> groupedAppointments
    ) {
    }

    private record RunOutcome(DailyDoctorEmailRunStatus status, String failureReason) {
    }
}

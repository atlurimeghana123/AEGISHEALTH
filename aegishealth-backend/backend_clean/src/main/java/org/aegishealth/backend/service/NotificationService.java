package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.*;
import org.aegishealth.backend.repository.DoctorUnavailabilityEventRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.NotificationRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.web.util.HtmlUtils;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Orchestrates every patient-facing notification for appointments:
 *   1. "Booking received" email - sent immediately on booking
 *   2. Outcome email (confirmed / pending / rejected) - sent right
 *      after the event-driven orchestration in AppointmentService
 *      decides the appointment's status
 *   3. Reminder SMS / WhatsApp / voice call at 24h, 12h and 5h before
 *      the appointment - triggered by AppointmentReminderScheduler
 *
 * Appointment communication events are stored in the notification outbox
 * and dispatched asynchronously after the booking transaction commits.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private static final DateTimeFormatter DISPLAY_FORMAT =
            DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy 'at' h:mm a");
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy");
    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("h:mm a");
    private static final Pattern E164_PHONE = Pattern.compile("\\+[1-9]\\d{7,14}");
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final String DOCTOR_UNAVAILABLE_EMAIL_SUBJECT =
            "Doctor unavailable - please reschedule your appointment";

    private final EmailService emailService;
    private final SmsNotificationProvider smsService;
    private final WhatsAppNotificationProvider whatsAppService;
    private final VoiceNotificationProvider voiceCallService;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final HospitalRepository hospitalRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${aegis.notifications.demo-mode:true}")
    private boolean demoMode;

    @Value("${aegis.notifications.max-attempts:3}")
    private int maxNotificationAttempts;

    @Value("${aegis.notifications.retry-delay-minutes:30}")
    private int retryDelayMinutes;

    public NotificationService(
            EmailService emailService,
            SmsNotificationProvider smsService,
            WhatsAppNotificationProvider whatsAppService,
            VoiceNotificationProvider voiceCallService,
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            PatientRepository patientRepository,
            HospitalRepository hospitalRepository,
            AppointmentRepository appointmentRepository,
            DoctorUnavailabilityEventRepository doctorUnavailabilityEventRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.emailService = emailService;
        this.smsService = smsService;
        this.whatsAppService = whatsAppService;
        this.voiceCallService = voiceCallService;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.hospitalRepository = hospitalRepository;
        this.appointmentRepository = appointmentRepository;
        this.doctorUnavailabilityEventRepository = doctorUnavailabilityEventRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public void queueDoctorUnavailabilityEmail(
            DoctorUnavailabilityEvent event,
            Appointment appointment
    ) {
        String idempotencyKey = "doctor-unavailability:" + event.getId()
                + ":appointment:" + appointment.getId();
        if (notificationRepository.existsByIdempotencyKey(idempotencyKey)) {
            return;
        }

        User patientUser = userRepository.findById(appointment.getPatientId()).orElse(null);
        Notification notification = new Notification();
        notification.setAppointmentId(appointment.getId());
        notification.setDoctorUnavailabilityEventId(event.getId());
        notification.setPatientId(appointment.getPatientId());
        notification.setChannel(NotificationChannel.EMAIL);
        notification.setType(NotificationType.DOCTOR_UNAVAILABLE);
        notification.setSubject(DOCTOR_UNAVAILABLE_EMAIL_SUBJECT);
        notification.setIdempotencyKey(idempotencyKey);
        notification.setCreatedAt(LocalDateTime.now(IST));

        if (patientUser == null || patientUser.getEmail() == null
                || patientUser.getEmail().isBlank()) {
            notification.setStatus(NotificationStatus.SKIPPED);
            notification.setFailureReason("Patient email address is unavailable");
            notification.setCompletedAt(LocalDateTime.now(IST));
        } else {
            notification.setRecipient(patientUser.getEmail());
            notification.setStatus(NotificationStatus.QUEUED);
        }
        notificationRepository.save(notification);
    }

    @Transactional
    public void onAppointmentSaved(Appointment appointment) {
        NotificationType type = appointment.getStatus() == AppointmentStatus.CANCELLED
                ? NotificationType.APPOINTMENT_CANCELLED
                : switch (appointment.getStatus()) {
                    case CONFIRMED -> NotificationType.APPOINTMENT_CONFIRMED;
                    case PENDING -> NotificationType.APPOINTMENT_PENDING;
                    case REJECTED -> NotificationType.APPOINTMENT_REJECTED;
                    default -> null;
                };
        if (type != null) {
            enqueueChannel(appointment, type, NotificationChannel.SMS);
        }
        eventPublisher.publishEvent(new AppointmentNotificationEvent(appointment.getId()));
    }

    @Async("notificationExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendAppointmentEmails(AppointmentNotificationEvent event) {
        appointmentRepository.findById(event.appointmentId()).ifPresent(appointment -> {
            if (appointment.getStatus() != AppointmentStatus.CANCELLED) {
                notifyBookingReceived(appointment);
            }
            notifyOutcome(appointment);
        });
    }

    // =====================================================
    // 1. BOOKING RECEIVED - immediate acknowledgement email
    // =====================================================

    @Async("notificationExecutor")
    public void notifyBookingReceived(Appointment appointment) {
        withContext(appointment, (patientUser, patient, hospital) -> {
            String subject = "We've received your appointment request";
            String body = "<p>Hi " + patientUser.getName() + ",</p>"
                    + "<p>We've received your appointment request with <b>Dr. " + appointment.getDoctorName()
                    + "</b> at <b>" + hospital.getName() + "</b> on <b>"
                    + appointment.getAppointmentDateTime().format(DISPLAY_FORMAT) + "</b>.</p>"
                    + "<p>Our system is reviewing it now - you'll get a follow-up email shortly confirming, "
                    + "holding it pending hospital review, or letting you know if it couldn't be accommodated.</p>"
                    + "<p>- AegisHealth</p>";

            sendEmail(appointment, patientUser, NotificationType.BOOKING_RECEIVED, subject, body);
        });
    }

    // =====================================================
    // 2. OUTCOME EMAIL - confirmed / pending / rejected
    // =====================================================

    @Async("notificationExecutor")
    public void notifyOutcome(Appointment appointment) {
        withContext(appointment, (patientUser, patient, hospital) -> {
            switch (appointment.getStatus()) {
                case CONFIRMED -> {
                    String subject = "Your appointment is confirmed";
                    String body = "<p>Hi " + patientUser.getName() + ",</p>"
                            + "<p>Good news - your appointment with <b>Dr. " + appointment.getDoctorName()
                            + "</b> at <b>" + hospital.getName() + "</b> on <b>"
                            + appointment.getAppointmentDateTime().format(DISPLAY_FORMAT)
                            + "</b> is <b>confirmed</b>.</p>"
                            + "<p>We'll remind you again 24 hours, 12 hours and 5 hours before your visit.</p>"
                            + "<p>- AegisHealth</p>";
                    sendEmail(appointment, patientUser, NotificationType.APPOINTMENT_CONFIRMED, subject, body);
                }
                case PENDING -> {
                    String subject = "Your appointment is pending hospital review";
                    String body = "<p>Hi " + patientUser.getName() + ",</p>"
                            + "<p>Your appointment request with <b>Dr. " + appointment.getDoctorName()
                            + "</b> at <b>" + hospital.getName() + "</b> on <b>"
                            + appointment.getAppointmentDateTime().format(DISPLAY_FORMAT)
                            + "</b> is currently <b>pending</b> - the hospital is at higher booking volume for that day, "
                            + "so this needs manual confirmation. We'll email you as soon as it's decided.</p>"
                            + "<p>- AegisHealth</p>";
                    sendEmail(appointment, patientUser, NotificationType.APPOINTMENT_PENDING, subject, body);
                }
                case REJECTED -> {
                    String subject = "We couldn't confirm your appointment";
                    String body = "<p>Hi " + patientUser.getName() + ",</p>"
                            + "<p>Unfortunately <b>" + hospital.getName() + "</b> is fully booked for <b>"
                            + appointment.getAppointmentDateTime().format(DISPLAY_FORMAT)
                            + "</b>, so we couldn't confirm your appointment with Dr. " + appointment.getDoctorName() + ".</p>"
                            + "<p>Please try a different date/time or hospital. We're sorry for the inconvenience.</p>"
                            + "<p>- AegisHealth</p>";
                    sendEmail(appointment, patientUser, NotificationType.APPOINTMENT_REJECTED, subject, body);
                }
                case CANCELLED -> {
                    String subject = "Your appointment has been cancelled";
                    String body = "<p>Hi " + patientUser.getName() + ",</p>"
                            + "<p>Your appointment with Dr. " + appointment.getDoctorName()
                            + " at <b>" + hospital.getName() + "</b> on <b>"
                            + appointment.getAppointmentDateTime().format(DISPLAY_FORMAT)
                            + "</b> has been cancelled.</p><p>- AegisHealth</p>";
                    sendEmail(appointment, patientUser, NotificationType.APPOINTMENT_CANCELLED, subject, body);
                }
                default -> log.info("No outcome email defined for status {}", appointment.getStatus());
            }
        });
    }

    // =====================================================
    // 2b. PRESCRIPTION ISSUED - sent right after a hospital/doctor
    //     saves a prescription for an appointment
    // =====================================================

    @Async("notificationExecutor")
    public void notifyPrescriptionIssued(Appointment appointment, Prescription prescription) {
        withContext(appointment, (patientUser, patient, hospital) -> {
            String subject = "Your prescription from " + hospital.getName();

            String medicationsHtml = prescription.getMedications() == null
                    ? ""
                    : prescription.getMedications().replace("\n", "<br>");

            String nextCheckupHtml = prescription.getNextCheckupDate() != null
                    ? "<p><b>Recommended next checkup:</b> "
                        + prescription.getNextCheckupDate().format(DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy"))
                        + "</p>"
                    : "";

            String body = "<p>Hi " + patientUser.getName() + ",</p>"
                    + "<p>Dr. " + appointment.getDoctorName() + " at <b>" + hospital.getName()
                    + "</b> has issued a prescription following your appointment.</p>"
                    + "<p><b>Diagnosis:</b> " + prescription.getDiagnosis() + "</p>"
                    + "<p><b>Medications:</b><br>" + medicationsHtml + "</p>"
                    + (prescription.getInstructions() != null && !prescription.getInstructions().isBlank()
                        ? "<p><b>Instructions:</b> " + prescription.getInstructions() + "</p>"
                        : "")
                    + nextCheckupHtml
                    + "<p>You can also view this anytime in your AegisHealth account under Prescriptions.</p>"
                    + "<p>- AegisHealth</p>";

            sendEmail(appointment, patientUser, NotificationType.PRESCRIPTION_ISSUED, subject, body);
        });
    }

    // =====================================================
    // 3. REMINDERS - 24h / 12h (sms+whatsapp+voice), 5h (sms only)
    // =====================================================

    @Transactional
    public void sendReminder(Appointment appointment, NotificationType reminderType, String windowLabel) {
        if (appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            return;
        }
        enqueueChannel(appointment, reminderType, NotificationChannel.SMS);
        if (reminderType != NotificationType.REMINDER_5H) {
            enqueueChannel(appointment, reminderType, NotificationChannel.WHATSAPP);
            enqueueChannel(appointment, reminderType, NotificationChannel.VOICE_CALL);
        }
    }

    @Transactional
    public void enqueueChannel(Appointment appointment, NotificationType type, NotificationChannel channel) {
        String key = "appointment:" + appointment.getId() + ":" + type.name() + ":" + channel.name();
        if (notificationRepository.existsByIdempotencyKey(key)) {
            return;
        }

        Patient patient = patientRepository.findByUserId(appointment.getPatientId()).orElse(null);
        Notification notification = new Notification();
        notification.setAppointmentId(appointment.getId());
        notification.setPatientId(appointment.getPatientId());
        notification.setChannel(channel);
        notification.setType(type);
        notification.setIdempotencyKey(key);
        notification.setCreatedAt(LocalDateTime.now());

        if (patient == null) {
            notification.setStatus(NotificationStatus.SKIPPED);
            notification.setFailureReason("Patient profile unavailable");
        } else {
            boolean consent = hasConsent(patient, channel);
            if (!consent) {
                notification.setStatus(NotificationStatus.SKIPPED);
                notification.setFailureReason("Patient consent not granted");
            } else if (!isE164(patient.getPhone())) {
                notification.setStatus(NotificationStatus.SKIPPED);
                notification.setFailureReason("Patient phone is not a valid E.164 number");
            } else {
                notification.setRecipient(patient.getPhone());
                notification.setStatus(NotificationStatus.QUEUED);
            }
        }
        notificationRepository.save(notification);
    }

    public void dispatchQueuedNotifications() {
        for (Notification notification :
                notificationRepository.findTop100ByStatusOrderByCreatedAtAsc(NotificationStatus.QUEUED)) {
            dispatchNotification(notification.getId());
        }
    }

    @Async("notificationExecutor")
    @Transactional
    public void dispatchNotification(Long notificationId) {
        Notification notification = notificationRepository.findByIdForUpdate(notificationId).orElse(null);
        if (notification == null || notification.getStatus() != NotificationStatus.QUEUED) {
            return;
        }

        Appointment appointment = notification.getAppointmentId() == null
                ? null
                : appointmentRepository.findById(notification.getAppointmentId()).orElse(null);
        if (appointment == null) {
            finishSkipped(notification, "Appointment unavailable");
            return;
        }
        if (notification.getType() == NotificationType.DOCTOR_UNAVAILABLE) {
            dispatchDoctorUnavailabilityEmail(notification, appointment);
            return;
        }
        if (isReminder(notification.getType()) && appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            finishSkipped(notification, "Appointment is no longer confirmed");
            return;
        }

        Patient patient = patientRepository.findByUserId(notification.getPatientId()).orElse(null);
        if (patient == null) {
            finishSkipped(notification, "Patient profile unavailable");
            return;
        }
        boolean consent = hasConsent(patient, notification.getChannel());
        if (!consent) {
            finishSkipped(notification, "Patient consent was withdrawn");
            return;
        }
        if (!isE164(patient.getPhone())) {
            finishSkipped(notification, "Patient phone is not a valid E.164 number");
            return;
        }

        notification.setRecipient(patient.getPhone());
        if (demoMode) {
            notification.setSimulated(true);
            notification.setStatus(NotificationStatus.SIMULATED);
            notification.setCompletedAt(LocalDateTime.now());
            notificationRepository.save(notification);
            return;
        }

        boolean configured = isProviderConfigured(notification.getChannel());
        if (!configured) {
            finishSkipped(notification, "Communication provider is not configured");
            return;
        }

        notification.setStatus(NotificationStatus.PROCESSING);
        notification.setAttemptCount(notification.getAttemptCount() + 1);
        notification.setLastAttemptAt(LocalDateTime.now());
        notificationRepository.save(notification);

        try {
            Hospital hospital = hospitalRepository.findById(appointment.getHospitalId()).orElse(null);
            if (hospital == null) {
                finishSkipped(notification, "Hospital unavailable");
                return;
            }
            String message = renderMessage(appointment, hospital, notification.getType());
            String providerSid = switch (notification.getChannel()) {
                case SMS -> smsService.sendSms(patient.getPhone(), message);
                case WHATSAPP -> whatsAppService.sendWhatsApp(patient.getPhone(), message);
                case VOICE_CALL -> voiceCallService.makeVoiceCall(patient.getPhone(), message);
                default -> throw new IllegalStateException("Unsupported notification channel");
            };
            notification.setProviderSid(providerSid);
            notification.setStatus(NotificationStatus.ACCEPTED);
            notification.setFailureReason(null);
        } catch (Exception exception) {
            notification.setStatus(NotificationStatus.FAILED);
            notification.setFailureReason("Provider request failed: " + exception.getClass().getSimpleName());
            notification.setCompletedAt(LocalDateTime.now());
            log.warn("Notification {} failed through {} ({})",
                    notification.getId(), notification.getChannel(), exception.getClass().getSimpleName());
        }
        notificationRepository.save(notification);
    }

    @Transactional
    public void requeueRetries() {
        if (maxNotificationAttempts < 1 || retryDelayMinutes < 1) {
            return;
        }
        LocalDateTime before = LocalDateTime.now().minusMinutes(retryDelayMinutes);
        List<Notification> due = notificationRepository
                .findTop100ByStatusInAndAttemptCountLessThanAndLastAttemptAtBeforeOrderByLastAttemptAtAsc(
                        List.of(NotificationStatus.FAILED, NotificationStatus.NO_ANSWER, NotificationStatus.BUSY),
                        maxNotificationAttempts,
                        before
                );
        for (Notification notification : due) {
            Appointment appointment = notification.getAppointmentId() == null
                    ? null
                    : appointmentRepository.findById(notification.getAppointmentId()).orElse(null);
            if (notification.getType() == NotificationType.DOCTOR_UNAVAILABLE) {
                User patientUser = userRepository.findById(notification.getPatientId()).orElse(null);
                boolean activeAppointment = appointment != null
                        && (appointment.getStatus() == AppointmentStatus.PENDING
                            || appointment.getStatus() == AppointmentStatus.CONFIRMED);
                if (notification.getStatus() != NotificationStatus.FAILED
                        || !activeAppointment
                        || notification.getDoctorUnavailabilityEventId() == null
                        || !doctorUnavailabilityEventRepository.existsById(
                                notification.getDoctorUnavailabilityEventId())
                        || patientUser == null || patientUser.getEmail() == null
                        || patientUser.getEmail().isBlank()) {
                    finishSkipped(notification, "Unavailability email is no longer eligible for retry");
                    continue;
                }
                notification.setStatus(NotificationStatus.QUEUED);
                notification.setCompletedAt(null);
                notification.setFailureReason(null);
                continue;
            }
            Patient patient = patientRepository.findByUserId(notification.getPatientId()).orElse(null);
            NotificationChannel channel = notification.getChannel();
            boolean retryableStatus = notification.getStatus() == NotificationStatus.FAILED
                    || (channel == NotificationChannel.VOICE_CALL
                        && (notification.getStatus() == NotificationStatus.NO_ANSWER
                            || notification.getStatus() == NotificationStatus.BUSY));
            if (!retryableStatus
                    || (isReminder(notification.getType())
                        && (appointment == null || appointment.getStatus() != AppointmentStatus.CONFIRMED))
                    || patient == null || !hasConsent(patient, channel)
                    || !isE164(patient.getPhone())) {
                finishSkipped(notification, "Notification is no longer eligible for retry");
                continue;
            }
            notification.setStatus(NotificationStatus.QUEUED);
            notification.setCompletedAt(null);
            notification.setFailureReason(null);
        }
    }

    private void dispatchDoctorUnavailabilityEmail(
            Notification notification,
            Appointment appointment
    ) {
        if (appointment.getStatus() != AppointmentStatus.PENDING
                && appointment.getStatus() != AppointmentStatus.CONFIRMED) {
            finishSkipped(notification, "Appointment is no longer active");
            return;
        }

        DoctorUnavailabilityEvent event = notification.getDoctorUnavailabilityEventId() == null
                ? null
                : doctorUnavailabilityEventRepository
                    .findById(notification.getDoctorUnavailabilityEventId())
                    .orElse(null);
        if (event == null) {
            finishSkipped(notification, "Doctor unavailability event is unavailable");
            return;
        }
        User patientUser = userRepository.findById(notification.getPatientId()).orElse(null);
        if (patientUser == null || patientUser.getEmail() == null
                || patientUser.getEmail().isBlank()) {
            finishSkipped(notification, "Patient email address is unavailable");
            return;
        }
        Hospital hospital = hospitalRepository.findById(appointment.getHospitalId()).orElse(null);
        if (hospital == null) {
            finishSkipped(notification, "Hospital unavailable");
            return;
        }

        notification.setRecipient(patientUser.getEmail());
        notification.setStatus(NotificationStatus.PROCESSING);
        notification.setAttemptCount(notification.getAttemptCount() + 1);
        notification.setLastAttemptAt(LocalDateTime.now(IST));
        notificationRepository.save(notification);

        try {
            EmailService.EmailResult result = emailService.sendHtmlEmailWithResult(
                    patientUser.getEmail(),
                    DOCTOR_UNAVAILABLE_EMAIL_SUBJECT,
                    renderDoctorUnavailabilityEmail(patientUser, appointment, hospital, event)
            );
            if (result.outcome() == EmailService.EmailOutcome.SENT) {
                notification.setStatus(NotificationStatus.SENT);
                notification.setFailureReason(null);
                notification.setProviderSid(result.messageId() != null
                        && result.messageId().length() <= 80 ? result.messageId() : null);
            } else {
                notification.setStatus(NotificationStatus.SKIPPED);
                notification.setFailureReason(
                        "SMTP is not configured; email content was not submitted"
                );
            }
        } catch (Exception exception) {
            notification.setStatus(NotificationStatus.FAILED);
            notification.setFailureReason(
                    "Email provider request failed: " + exception.getClass().getSimpleName()
            );
            log.warn("Doctor unavailability email for notification {} failed ({})",
                    notification.getId(), exception.getClass().getSimpleName());
        }
        notification.setCompletedAt(LocalDateTime.now(IST));
        notificationRepository.save(notification);
    }

    private String renderDoctorUnavailabilityEmail(
            User patientUser,
            Appointment appointment,
            Hospital hospital,
            DoctorUnavailabilityEvent event
    ) {
        String patientName = HtmlUtils.htmlEscape(patientUser.getName());
        String rawDoctorName = appointment.getDoctorName().trim();
        String doctorName = HtmlUtils.htmlEscape(
                rawDoctorName.matches("(?i)^dr\\.?\\s+.*")
                        ? rawDoctorName : "Dr. " + rawDoctorName
        );
        String hospitalName = HtmlUtils.htmlEscape(hospital.getName());
        String reason = HtmlUtils.htmlEscape(event.getReason());
        String appointmentDate = HtmlUtils.htmlEscape(
                appointment.getAppointmentDateTime().format(DISPLAY_FORMAT)
        );
        String unavailabilityType = switch (event.getUnavailabilityType()) {
            case PLANNED -> "Planned unavailability";
            case EMERGENCY -> "Emergency unavailability";
        };
        String unavailableDate = event.getUnavailableDate().format(DATE_FORMAT);
        String unavailablePeriod = event.isFullDay()
                ? unavailableDate + " (full day)"
                : unavailableDate + " from "
                    + event.getStartDateTime().format(TIME_FORMAT) + " to "
                    + event.getEndDateTime().format(TIME_FORMAT);
        String contact = hospital.getContactPhone() == null
                || hospital.getContactPhone().isBlank()
                ? "Please use the hospital contact details in your patient portal."
                : "Please contact " + hospitalName + " at <a href=\"tel:"
                    + HtmlUtils.htmlEscape(hospital.getContactPhone()) + "\">"
                    + HtmlUtils.htmlEscape(hospital.getContactPhone()) + "</a>.";
        String unavailabilityDetails = reason.isBlank()
                ? "The doctor is unavailable during your appointment period."
                : "The doctor is unavailable because of: <b>" + reason + "</b>.";

        return "<p>Dear " + patientName + ",</p>"
                + "<p>We are sorry, but " + doctorName + " at " + hospitalName
                + " is unavailable for your appointment on <b>" + appointmentDate + "</b>. "
                + unavailabilityDetails + "</p>"
                + "<p><b>Update type:</b> " + unavailabilityType + ".</p>"
                + "<p><b>Unavailable period:</b> " + unavailablePeriod + ".</p>"
                + "<p>We sincerely apologize for the inconvenience. Please reschedule through "
                + "the AegisHealth Patient Portal, or contact the hospital for assistance. "
                + contact + "</p>"
                + "<p>If you need urgent medical attention, contact local emergency services "
                + "or visit the nearest emergency department immediately. Do not wait to reschedule.</p>"
                + "<p>- AegisHealth</p>";
    }

    @Transactional
    public boolean updateProviderStatus(String providerSid, String status, NotificationChannel channel) {
        Notification notification = notificationRepository.findByProviderSid(providerSid).orElse(null);
        if (notification == null || (channel != null && notification.getChannel() != channel)
                || (notification.getChannel() != NotificationChannel.SMS
                    && notification.getChannel() != NotificationChannel.WHATSAPP
                    && notification.getChannel() != NotificationChannel.VOICE_CALL)) {
            return false;
        }

        String normalized = status == null ? "" : status.toLowerCase(Locale.ROOT);
        if (notification.getChannel() == NotificationChannel.SMS
                || notification.getChannel() == NotificationChannel.WHATSAPP) {
            switch (normalized) {
                case "queued", "accepted", "sending", "sent" ->
                        notification.setStatus(NotificationStatus.ACCEPTED);
                case "delivered" -> {
                    notification.setStatus(NotificationStatus.DELIVERED);
                    notification.setCompletedAt(LocalDateTime.now());
                }
                case "undelivered", "failed" -> {
                    notification.setStatus(NotificationStatus.FAILED);
                    notification.setFailureReason("Provider reported message delivery failure");
                    notification.setCompletedAt(LocalDateTime.now());
                }
                default -> { return false; }
            }
        } else {
            switch (normalized) {
                case "queued", "initiated", "ringing", "in-progress", "answered" ->
                        notification.setStatus(NotificationStatus.ACCEPTED);
                case "completed" -> {
                    notification.setStatus(NotificationStatus.COMPLETED);
                    notification.setCompletedAt(LocalDateTime.now());
                }
                case "no-answer" -> {
                    notification.setStatus(NotificationStatus.NO_ANSWER);
                    notification.setCompletedAt(LocalDateTime.now());
                }
                case "busy" -> {
                    notification.setStatus(NotificationStatus.BUSY);
                    notification.setCompletedAt(LocalDateTime.now());
                }
                case "failed", "canceled" -> {
                    notification.setStatus(NotificationStatus.FAILED);
                    notification.setFailureReason("Provider reported call failure");
                    notification.setCompletedAt(LocalDateTime.now());
                }
                default -> { return false; }
            }
        }
        notificationRepository.save(notification);
        return true;
    }

    private void finishSkipped(Notification notification, String reason) {
        notification.setStatus(NotificationStatus.SKIPPED);
        notification.setFailureReason(reason);
        notification.setCompletedAt(LocalDateTime.now());
        notificationRepository.save(notification);
    }

    private boolean isE164(String phone) {
        return phone != null && E164_PHONE.matcher(phone).matches();
    }

    private boolean hasConsent(Patient patient, NotificationChannel channel) {
        return switch (channel) {
            case SMS -> patient.isAppointmentSmsConsent();
            case WHATSAPP -> patient.isAppointmentWhatsAppConsent();
            case VOICE_CALL -> patient.isAppointmentVoiceConsent();
            default -> false;
        };
    }

    private boolean isProviderConfigured(NotificationChannel channel) {
        return switch (channel) {
            case SMS -> smsService.isConfigured();
            case WHATSAPP -> whatsAppService.isConfigured();
            case VOICE_CALL -> voiceCallService.isConfigured();
            default -> false;
        };
    }

    private boolean isReminder(NotificationType type) {
        return type == NotificationType.REMINDER_24H
                || type == NotificationType.REMINDER_12H
                || type == NotificationType.REMINDER_5H;
    }

    private String renderMessage(Appointment appointment, Hospital hospital, NotificationType type) {
        String event = switch (type) {
            case REMINDER_24H -> "is tomorrow";
            case REMINDER_12H -> "is in about 12 hours";
            case REMINDER_5H -> "is in about 5 hours";
            case APPOINTMENT_CANCELLED -> "has been cancelled";
            case APPOINTMENT_CONFIRMED -> "is confirmed";
            case APPOINTMENT_PENDING -> "is pending hospital review";
            case APPOINTMENT_REJECTED -> "could not be confirmed";
            default -> "has been updated";
        };
        return "AegisHealth: Your appointment with Dr. " + appointment.getDoctorName()
                + " at " + hospital.getName() + " on "
                + appointment.getAppointmentDateTime().format(DISPLAY_FORMAT) + " " + event + ".";
    }

    // =====================================================
    // Helpers
    // =====================================================

    private void sendEmail(Appointment appointment, User patientUser, NotificationType type,
                            String subject, String htmlBody) {
        String to = patientUser.getEmail();
        try {
            EmailService.EmailOutcome outcome = emailService.sendHtmlEmail(to, subject, htmlBody);

            if (outcome == EmailService.EmailOutcome.SENT) {
                log(appointment, patientUser, NotificationChannel.EMAIL, type, to, subject, htmlBody,
                        NotificationStatus.SENT, null);
            } else {
                log(appointment, patientUser, NotificationChannel.EMAIL, type, to, subject, htmlBody,
                        NotificationStatus.SKIPPED,
                        "SMTP_USERNAME, SMTP_PASSWORD, and SMTP_FROM_EMAIL are not configured in the backend environment.");
            }
        } catch (Exception e) {
            log.warn("Failed to send {} email for appointment {} ({})",
                    type, appointment.getId(), e.getClass().getSimpleName());
            log(appointment, patientUser, NotificationChannel.EMAIL, type, to, subject, null,
                    NotificationStatus.FAILED, "Email provider request failed: " + e.getClass().getSimpleName());
        }
    }

    private void log(Appointment appointment, User patientUser, NotificationChannel channel, NotificationType type,
                      String recipient, String subject, String message, NotificationStatus status, String failureReason) {
        Notification notification = new Notification(
                appointment.getId(),
                patientUser.getId(),
                channel,
                type,
                recipient,
                subject,
                null,
                status,
                failureReason == null ? null : failureReason.substring(0, Math.min(failureReason.length(), 100))
        );
        notificationRepository.save(notification);
    }

    @FunctionalInterface
    private interface ContextAction {
        void run(User patientUser, Patient patient, Hospital hospital);
    }

    private void withContext(Appointment appointment, ContextAction action) {
        try {
            User patientUser = userRepository.findById(appointment.getPatientId())
                    .orElseThrow(() -> new IllegalStateException("Patient user not found: " + appointment.getPatientId()));

            Patient patient = patientRepository.findByUserId(appointment.getPatientId()).orElse(null);

            Hospital hospital = hospitalRepository.findById(appointment.getHospitalId())
                    .orElseThrow(() -> new IllegalStateException("Hospital not found: " + appointment.getHospitalId()));

            action.run(patientUser, patient, hospital);
        } catch (Exception e) {
            log.warn("Could not resolve notification context for appointment {} ({})",
                    appointment.getId(), e.getClass().getSimpleName());
        }
    }
}

package org.aegishealth.backend.controller;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.Notification;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.NotificationChannel;
import org.aegishealth.backend.dto.CommunicationPreferencesRequest;
import org.aegishealth.backend.dto.CommunicationPreferencesResponse;
import org.aegishealth.backend.dto.NotificationResponse;
import org.aegishealth.backend.config.TwilioConfig;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.NotificationRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.aegishealth.backend.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.time.LocalDateTime;

/**
 * Read-only view over the notifications table, so the frontend can show
 * "email sent", "reminder sent 2 hours ago", etc. next to an appointment.
 */
@RestController
@RequestMapping("/api/notifications")
@CrossOrigin
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AppointmentService appointmentService;
    private final PatientRepository patientRepository;
    private final NotificationService notificationService;
    private final TwilioConfig twilioConfig;

    public NotificationController(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            AppointmentService appointmentService,
            PatientRepository patientRepository,
            NotificationService notificationService,
            TwilioConfig twilioConfig
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.appointmentService = appointmentService;
        this.patientRepository = patientRepository;
        this.notificationService = notificationService;
        this.twilioConfig = twilioConfig;
    }

    // =====================================================
    // GET MY NOTIFICATIONS - PATIENT ONLY
    // =====================================================

    @GetMapping("/my")
    public ResponseEntity<?> getMyNotifications() {
        User currentUser = getAuthenticatedUser();
        if (currentUser.getRole() != Role.PATIENT) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Patient access required"));
        }

        List<Notification> notifications =
                notificationRepository.findByPatientIdOrderByCreatedAtDesc(currentUser.getId());

        return ResponseEntity.ok(notifications.stream().map(NotificationResponse::from).toList());
    }

    @GetMapping("/preferences")
    public ResponseEntity<?> getPreferences() {
        User user = getAuthenticatedUser();
        if (user.getRole() != Role.PATIENT) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Patient access required"));
        }
        return patientRepository.findByUserId(user.getId())
                .<ResponseEntity<?>>map(patient -> ResponseEntity.ok(CommunicationPreferencesResponse.from(patient)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("success", false, "message", "Patient profile not found")));
    }

    @PutMapping("/preferences")
    public ResponseEntity<?> updatePreferences(@Valid @RequestBody CommunicationPreferencesRequest request) {
        User user = getAuthenticatedUser();
        if (user.getRole() != Role.PATIENT) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Patient access required"));
        }
        Patient patient = patientRepository.findByUserId(user.getId()).orElse(null);
        if (patient == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", "Patient profile not found"));
        }
        LocalDateTime now = LocalDateTime.now();
        if (patient.isAppointmentSmsConsent() != request.appointmentSmsConsent()) {
            patient.setAppointmentSmsConsent(request.appointmentSmsConsent());
            patient.setAppointmentSmsConsentUpdatedAt(now);
        }
        if (patient.isAppointmentVoiceConsent() != request.appointmentVoiceConsent()) {
            patient.setAppointmentVoiceConsent(request.appointmentVoiceConsent());
            patient.setAppointmentVoiceConsentUpdatedAt(now);
        }
        if (patient.isAppointmentWhatsAppConsent() != request.appointmentWhatsAppConsent()) {
            patient.setAppointmentWhatsAppConsent(request.appointmentWhatsAppConsent());
            patient.setAppointmentWhatsAppConsentUpdatedAt(now);
        }
        if (patient.isHospitalAnnouncementConsent() != request.hospitalAnnouncementConsent()) {
            patient.setHospitalAnnouncementConsent(request.hospitalAnnouncementConsent());
            patient.setHospitalAnnouncementConsentUpdatedAt(now);
        }
        return ResponseEntity.ok(CommunicationPreferencesResponse.from(patientRepository.save(patient)));
    }

    // =====================================================
    // GET NOTIFICATIONS FOR ONE APPOINTMENT
    // (patient sees only their own; hospital only their own; admin any)
    // =====================================================

    @GetMapping("/appointment/{appointmentId}")
    public ResponseEntity<?> getAppointmentNotifications(@PathVariable Long appointmentId) {
        try {
            User currentUser = getAuthenticatedUser();
            Appointment appointment = appointmentService.getAppointment(appointmentId);

            if (currentUser.getRole() == Role.PATIENT
                    && !appointment.getPatientId().equals(currentUser.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("success", false, "message", "You are not allowed to view these notifications"));
            }

            if (currentUser.getRole() == Role.HOSPITAL
                    && (currentUser.getAssociatedHospitalId() == null
                        || !currentUser.getAssociatedHospitalId().equals(appointment.getHospitalId()))) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("success", false, "message", "You are not allowed to view these notifications"));
            }

            List<Notification> notifications =
                    notificationRepository.findByAppointmentIdOrderByCreatedAtDesc(appointmentId);

            return ResponseEntity.ok(notifications.stream().map(NotificationResponse::from).toList());

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @PostMapping("/webhooks/twilio/sms")
    public ResponseEntity<?> smsStatusCallback(
            @RequestHeader(value = "X-Twilio-Signature", required = false) String signature,
            @RequestParam Map<String, String> form
    ) {
        if (!twilioConfig.isValidSignature(
                "/api/notifications/webhooks/twilio/sms", form, signature)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Invalid provider signature"));
        }
        boolean updated = notificationService.updateProviderStatus(
                form.get("MessageSid"), form.get("MessageStatus"), null);
        return updated ? ResponseEntity.noContent().build()
                : ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }

    @PostMapping("/webhooks/twilio/voice")
    public ResponseEntity<?> voiceStatusCallback(
            @RequestHeader(value = "X-Twilio-Signature", required = false) String signature,
            @RequestParam Map<String, String> form
    ) {
        if (!twilioConfig.isValidSignature(
                "/api/notifications/webhooks/twilio/voice", form, signature)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Invalid provider signature"));
        }
        boolean updated = notificationService.updateProviderStatus(
                form.get("CallSid"), form.get("CallStatus"), NotificationChannel.VOICE_CALL);
        return updated ? ResponseEntity.noContent().build()
                : ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }

    private User getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || "anonymousUser".equals(authentication.getName())) {
            throw new IllegalArgumentException("Authentication required");
        }

        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found"));
    }
}

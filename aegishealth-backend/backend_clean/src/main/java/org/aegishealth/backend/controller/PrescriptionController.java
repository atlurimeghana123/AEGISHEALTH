package org.aegishealth.backend.controller;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.Prescription;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.aegishealth.backend.service.PrescriptionService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prescriptions")
@CrossOrigin
public class PrescriptionController {

    private final PrescriptionService prescriptionService;
    private final AppointmentService appointmentService;
    private final UserRepository userRepository;

    public PrescriptionController(
            PrescriptionService prescriptionService,
            AppointmentService appointmentService,
            UserRepository userRepository
    ) {
        this.prescriptionService = prescriptionService;
        this.appointmentService = appointmentService;
        this.userRepository = userRepository;
    }

    // =====================================================
    // CREATE - HOSPITAL ONLY, must own the appointment
    // =====================================================

    public static class PrescriptionRequest {
        public Long appointmentId;
        public String diagnosis;
        public String medications;
        public String instructions;
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        public LocalDate nextCheckupDate;
    }

    @PostMapping
    public ResponseEntity<?> createPrescription(@RequestBody PrescriptionRequest request) {
        try {
            User currentUser = getAuthenticatedUser();

            if (currentUser.getRole() != Role.HOSPITAL) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("success", false, "message", "Only hospital accounts can issue prescriptions"));
            }

            if (request.appointmentId == null) {
                return ResponseEntity.badRequest()
                        .body(Map.of("success", false, "message", "appointmentId is required"));
            }

            Appointment appointment = appointmentService.getAppointment(request.appointmentId);

            if (currentUser.getAssociatedHospitalId() == null
                    || !currentUser.getAssociatedHospitalId().equals(appointment.getHospitalId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("success", false, "message", "This appointment does not belong to your hospital"));
            }

            Prescription prescription = prescriptionService.createPrescription(
                    request.appointmentId,
                    request.diagnosis,
                    request.medications,
                    request.instructions,
                    request.nextCheckupDate
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(prescription);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    // =====================================================
    // GET MY PRESCRIPTIONS - PATIENT ONLY
    // =====================================================

    @GetMapping("/patient/my")
    public ResponseEntity<?> getMyPrescriptions() {
        User currentUser = getAuthenticatedUser();
        List<Prescription> prescriptions = prescriptionService.getPatientPrescriptions(currentUser.getId());
        return ResponseEntity.ok(prescriptions);
    }

    // =====================================================
    // GET HOSPITAL'S ISSUED PRESCRIPTIONS - HOSPITAL ONLY
    // =====================================================

    @GetMapping("/hospital")
    public ResponseEntity<?> getHospitalPrescriptions() {
        User currentUser = getAuthenticatedUser();

        if (currentUser.getRole() != Role.HOSPITAL || currentUser.getAssociatedHospitalId() == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Only hospital accounts can view this"));
        }

        List<Prescription> prescriptions =
                prescriptionService.getHospitalPrescriptions(currentUser.getAssociatedHospitalId());
        return ResponseEntity.ok(prescriptions);
    }

    // =====================================================
    // GET PRESCRIPTION FOR ONE APPOINTMENT
    // =====================================================

    @GetMapping("/appointment/{appointmentId}")
    public ResponseEntity<?> getByAppointment(@PathVariable Long appointmentId) {
        try {
            User currentUser = getAuthenticatedUser();
            Appointment appointment = appointmentService.getAppointment(appointmentId);

            boolean isOwnerPatient = currentUser.getRole() == Role.PATIENT
                    && appointment.getPatientId().equals(currentUser.getId());

            boolean isOwnerHospital = currentUser.getRole() == Role.HOSPITAL
                    && currentUser.getAssociatedHospitalId() != null
                    && currentUser.getAssociatedHospitalId().equals(appointment.getHospitalId());

            if (!isOwnerPatient && !isOwnerHospital && currentUser.getRole() != Role.SUPERADMIN) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("success", false, "message", "You are not allowed to view this prescription"));
            }

            Prescription prescription = prescriptionService.getByAppointmentId(appointmentId);
            return ResponseEntity.ok(prescription);

        } catch (IllegalArgumentException | org.aegishealth.backend.exception.BadRequestException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "message", e.getMessage()));
        }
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

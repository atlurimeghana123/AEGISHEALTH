package org.aegishealth.backend.controller;

import jakarta.validation.Valid;
import org.aegishealth.backend.dto.AppointmentAvailabilityResponse;
import org.aegishealth.backend.dto.AppointmentDayAvailabilityResponse;
import org.aegishealth.backend.dto.AppointmentRequest;
import org.aegishealth.backend.dto.DoctorAvailabilityRuleRequest;
import org.aegishealth.backend.dto.DoctorAvailabilityRuleResponse;
import org.aegishealth.backend.dto.DoctorWeeklyScheduleRequest;
import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AppointmentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin
public class AppointmentController {

    private final AppointmentService appointmentService;
    private final UserRepository userRepository;

    public AppointmentController(
            AppointmentService appointmentService,
            UserRepository userRepository
    ) {
        this.appointmentService = appointmentService;
        this.userRepository = userRepository;
    }

    // =====================================================
    // BOOK APPOINTMENT - PATIENT ONLY
    // =====================================================

    @PostMapping
    public ResponseEntity<?> bookAppointment(
            @Valid @RequestBody AppointmentRequest request
    ) {

        try {

            System.out.println("======================================");
            System.out.println("BOOK APPOINTMENT REQUEST RECEIVED");
            System.out.println("Hospital ID: " + request.getHospitalId());
            System.out.println("Doctor: " + request.getDoctorName());
            System.out.println(
                    "Date/Time: " + request.getAppointmentDateTime()
            );
            System.out.println("Reason: " + request.getReason());
            System.out.println("======================================");

            User patient = getAuthenticatedUser();

            System.out.println(
                    "Authenticated patient: " + patient.getEmail()
            );
            System.out.println(
                    "Patient ID: " + patient.getId()
            );
            System.out.println(
                    "Patient role: " + patient.getRole()
            );

            if (patient.getRole() != Role.PATIENT) {

                return ResponseEntity
                        .status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "success", false,
                                "message",
                                "Only patients can book appointments"
                        ));
            }

            Appointment appointment =
                    appointmentService.bookAppointment(
                            patient.getId(),
                            request
                    );

            System.out.println(
                    "APPOINTMENT CREATED: "
                            + appointment.getId()
            );

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(appointment);

        } catch (org.aegishealth.backend.exception.AppointmentConflictException e) {

            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "success", false,
                            "code", e.getCode(),
                            "message", e.getMessage()
                    ));

        } catch (IllegalArgumentException e) {

            e.printStackTrace();

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "success", false,
                            "message",
                            e.getMessage() == null
                                    ? "Invalid appointment request"
                                    : e.getMessage()
                    ));

        } catch (Exception e) {

            e.printStackTrace();

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "success", false,
                            "message", "Failed to book appointment",
                            "error",
                            e.getMessage() == null
                                    ? e.getClass().getSimpleName()
                                    : e.getMessage()
                    ));
        }
    }

    @GetMapping("/availability")
    public ResponseEntity<?> checkAvailability(
            @RequestParam String hospitalId,
            @RequestParam(required = false) String doctorId,
            @RequestParam String doctorName,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime appointmentDateTime
    ) {
        try {
            User patient = getAuthenticatedUser();

            if (patient.getRole() != Role.PATIENT) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                        "success", false,
                        "message", "Only patients can check appointment availability"
                ));
            }

            AppointmentAvailabilityResponse availability =
                    appointmentService.checkAvailability(
                            patient.getId(),
                            hospitalId,
                            doctorId,
                            doctorName,
                            appointmentDateTime
                    );

            return ResponseEntity.ok(availability);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @GetMapping("/availability/day")
    public ResponseEntity<?> checkDayAvailability(
            @RequestParam String hospitalId,
            @RequestParam(required = false) String doctorId,
            @RequestParam String doctorName,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date
    ) {
        try {
            User patient = getAuthenticatedUser();

            if (patient.getRole() != Role.PATIENT) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                        "success", false,
                        "message", "Only patients can check appointment availability"
                ));
            }

            AppointmentDayAvailabilityResponse availability =
                    appointmentService.checkDayAvailability(
                            patient.getId(),
                            hospitalId,
                            doctorId,
                            doctorName,
                            date
                    );
            return ResponseEntity.ok(availability);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/hospital/{hospitalId}/doctors/{doctorId}/availability")
    public ResponseEntity<?> saveDoctorAvailability(
            @PathVariable String hospitalId,
            @PathVariable String doctorId,
            @RequestBody DoctorAvailabilityRuleRequest request
    ) {
        try {
            User hospitalUser = getAuthenticatedUser();
            return ResponseEntity.ok(appointmentService.saveHospitalDoctorAvailability(
                    hospitalUser,
                    hospitalId,
                    doctorId,
                    request == null ? null : request.doctorName(),
                    request
            ));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @GetMapping("/hospital/{hospitalId}/doctors/{doctorId}/availability")
    public ResponseEntity<?> getDoctorAvailabilityRules(
            @PathVariable String hospitalId,
            @PathVariable String doctorId
    ) {
        try {
            User hospitalUser = getAuthenticatedUser();
            List<DoctorAvailabilityRuleResponse> rules =
                    appointmentService.getHospitalDoctorAvailabilityRules(
                            hospitalUser, hospitalId, doctorId
                    );
            return ResponseEntity.ok(rules);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @GetMapping("/hospital/{hospitalId}/doctors/{doctorId}/weekly-schedule")
    public ResponseEntity<?> getDoctorWeeklySchedule(
            @PathVariable String hospitalId,
            @PathVariable String doctorId
    ) {
        try {
            User hospitalUser = getAuthenticatedUser();
            return ResponseEntity.ok(appointmentService.getHospitalDoctorWeeklySchedule(
                    hospitalUser,
                    hospitalId,
                    doctorId
            ));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @PutMapping("/hospital/{hospitalId}/doctors/{doctorId}/weekly-schedule")
    public ResponseEntity<?> saveDoctorWeeklySchedule(
            @PathVariable String hospitalId,
            @PathVariable String doctorId,
            @RequestBody DoctorWeeklyScheduleRequest request
    ) {
        try {
            User hospitalUser = getAuthenticatedUser();
            return ResponseEntity.ok(appointmentService.saveHospitalDoctorWeeklySchedule(
                    hospitalUser,
                    hospitalId,
                    doctorId,
                    request
            ));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    // =====================================================
    // GET MY APPOINTMENTS - PATIENT ONLY
    // =====================================================

    @GetMapping("/my")
    public ResponseEntity<?> getMyAppointments() {

        try {

            User patient = getAuthenticatedUser();

            if (patient.getRole() != Role.PATIENT) {

                return ResponseEntity
                        .status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "success", false,
                                "message",
                                "Only patients can access patient appointments"
                        ));
            }

            List<Appointment> appointments =
                    appointmentService.getPatientAppointments(
                            patient.getId()
                    );

            return ResponseEntity.ok(appointments);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "success", false,
                            "message", e.getMessage()
                    ));
        }
    }

    // =====================================================
    // GET HOSPITAL APPOINTMENTS - HOSPITAL ONLY
    // =====================================================

    @GetMapping("/hospital")
    public ResponseEntity<?> getHospitalAppointments() {

        try {

            User hospitalUser = getAuthenticatedUser();

            if (hospitalUser.getRole() != Role.HOSPITAL) {

                return ResponseEntity
                        .status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "success", false,
                                "message",
                                "Only hospital users can access hospital appointments"
                        ));
            }

            String hospitalId =
                    hospitalUser.getAssociatedHospitalId();

            if (hospitalId == null || hospitalId.isBlank()) {

                return ResponseEntity
                        .badRequest()
                        .body(Map.of(
                                "success", false,
                                "message",
                                "Hospital account is not associated with a hospital"
                        ));
            }

            List<Appointment> appointments =
                    appointmentService.getHospitalAppointments(
                            hospitalId
                    );

            return ResponseEntity.ok(appointments);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "success", false,
                            "message", e.getMessage()
                    ));
        }
    }

    // =====================================================
    // GET SINGLE APPOINTMENT
    // =====================================================

    @GetMapping("/{id:[0-9]+}")
    public ResponseEntity<?> getAppointment(
            @PathVariable Long id
    ) {

        try {

            User currentUser = getAuthenticatedUser();

            Appointment appointment =
                    appointmentService.getAppointment(id);

            // -------------------------------------------------
            // PATIENT -> ONLY THEIR OWN APPOINTMENTS
            // -------------------------------------------------

            if (currentUser.getRole() == Role.PATIENT) {

                if (!appointment.getPatientId()
                        .equals(currentUser.getId())) {

                    return ResponseEntity
                            .status(HttpStatus.FORBIDDEN)
                            .body(Map.of(
                                    "success", false,
                                    "message",
                                    "You are not allowed to access this appointment"
                            ));
                }
            }

            // -------------------------------------------------
            // HOSPITAL -> ONLY THEIR HOSPITAL APPOINTMENTS
            // -------------------------------------------------

            if (currentUser.getRole() == Role.HOSPITAL) {

                if (currentUser.getAssociatedHospitalId() == null
                        || !currentUser
                        .getAssociatedHospitalId()
                        .equals(appointment.getHospitalId())) {

                    return ResponseEntity
                            .status(HttpStatus.FORBIDDEN)
                            .body(Map.of(
                                    "success", false,
                                    "message",
                                    "You are not allowed to access this appointment"
                            ));
                }
            }

            // -------------------------------------------------
            // SUPERADMIN -> CAN ACCESS ANY APPOINTMENT
            // -------------------------------------------------

            return ResponseEntity.ok(appointment);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(Map.of(
                            "success", false,
                            "message", e.getMessage()
                    ));
        }
    }

    // =====================================================
    // CANCEL APPOINTMENT - PATIENT ONLY
    // =====================================================

    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancelAppointment(
            @PathVariable Long id
    ) {

        try {

            User patient = getAuthenticatedUser();

            if (patient.getRole() != Role.PATIENT) {

                return ResponseEntity
                        .status(HttpStatus.FORBIDDEN)
                        .body(Map.of(
                                "success", false,
                                "message",
                                "Only patients can cancel appointments"
                        ));
            }

            Appointment appointment =
                    appointmentService.cancelAppointment(
                            id,
                            patient.getId()
                    );

            return ResponseEntity.ok(appointment);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "success", false,
                            "message", e.getMessage()
                    ));
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateAppointmentStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Object> payload
    ) {
        try {
            User actingUser = getAuthenticatedUser();

            String statusValue = payload != null ? String.valueOf(payload.getOrDefault("status", "")) : "";
            String reason = payload != null && payload.get("reason") != null ? String.valueOf(payload.get("reason")) : null;

            AppointmentStatus status;
            try {
                status = AppointmentStatus.valueOf(statusValue.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(Map.of(
                        "success", false,
                        "message", "Invalid appointment status"
                ));
            }

            Appointment appointment = appointmentService.updateAppointmentStatus(id, actingUser, status, reason);
            return ResponseEntity.ok(appointment);
        } catch (org.aegishealth.backend.exception.AppointmentConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "success", false,
                    "code", e.getCode(),
                    "message", e.getMessage()
            ));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    // =====================================================
    // GET AUTHENTICATED USER
    // =====================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || "anonymousUser".equals(authentication.getName())) {

            throw new IllegalArgumentException(
                    "Authentication required"
            );
        }

        return userRepository
                .findByEmailIgnoreCase(
                        authentication.getName()
                )
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Authenticated user not found"
                        )
                );
    }
}
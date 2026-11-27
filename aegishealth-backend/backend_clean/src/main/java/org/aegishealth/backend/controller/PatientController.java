package org.aegishealth.backend.controller;

import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.repository.PatientRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientRepository patientRepository;

    public PatientController(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    /**
     * Returns the profile of the currently authenticated patient.
     *
     * The patient's email comes from the authenticated JWT/Spring
     * Security context. The frontend does not send a patient ID,
     * which prevents one patient from requesting another patient's
     * profile simply by changing an ID.
     */
    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(Authentication authentication) {

        if (authentication == null
                || authentication.getName() == null
                || authentication.getName().trim().isEmpty()) {

            return ResponseEntity.status(401)
                    .body(Map.of(
                            "message",
                            "Authentication is required to access the patient profile."
                    ));
        }

        String email = authentication.getName().trim();

        Patient patient = patientRepository
                .findByUserEmailIgnoreCase(email)
                .orElse(null);

        if (patient == null) {
            return ResponseEntity.status(404)
                    .body(Map.of(
                            "message",
                            "Patient profile was not found for the authenticated user."
                    ));
        }

        Map<String, Object> response = new HashMap<>();

        response.put("id", patient.getId());
        response.put("userId", patient.getUser().getId());
        response.put("patientCode", patient.getPatientCode());
        response.put("name", patient.getName());
        response.put("phone", patient.getPhone());
        response.put("email", patient.getUser().getEmail());
        response.put("age", patient.getAge());
        response.put("gender", patient.getGender());
        response.put("bloodGroup", patient.getBloodGroup());
        response.put("address", patient.getAddress());
        response.put("emergencyContact", patient.getEmergencyContact());

        return ResponseEntity.ok(response);
    }
}
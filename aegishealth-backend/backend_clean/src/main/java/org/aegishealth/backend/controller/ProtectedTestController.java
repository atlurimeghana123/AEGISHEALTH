package org.aegishealth.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import org.aegishealth.backend.security.HospitalAccessGuard;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class ProtectedTestController {

    private final HospitalAccessGuard hospitalAccessGuard;

    public ProtectedTestController(HospitalAccessGuard hospitalAccessGuard) {
        this.hospitalAccessGuard = hospitalAccessGuard;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "backend", "Spring Boot 3.2 (Java 17)",
                "database", "H2 / JPA active",
                "timestamp", System.currentTimeMillis()
        ));
    }

    @GetMapping("/admin/test")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<Map<String, Object>> adminTest(Authentication authentication) {
        return ResponseEntity.ok(Map.of(
                "authorized", true,
                "role", "SUPERADMIN",
                "user", authentication.getName(),
                "message", "SuperAdmin Incident Command access verified successfully"
        ));
    }

    @GetMapping("/hospital/test")
    @PreAuthorize("hasRole('HOSPITAL')")
    public ResponseEntity<Map<String, Object>> hospitalTest(Authentication authentication) {
        return ResponseEntity.ok(Map.of(
                "authorized", true,
                "role", "HOSPITAL",
                "user", authentication.getName(),
                "message", "Hospital Operations console access verified successfully"
        ));
    }

    @GetMapping("/hospital/{hospitalId}/test")
    @PreAuthorize("hasRole('HOSPITAL')")
    public ResponseEntity<Map<String, Object>> hospitalOwnDataTest(
            Authentication authentication, @PathVariable String hospitalId) {
        String verifiedHospitalId = hospitalAccessGuard.requireOwnHospital(authentication, hospitalId);
        return ResponseEntity.ok(Map.of(
                "authorized", true,
                "hospitalId", verifiedHospitalId,
                "message", "Hospital identity verified against authenticated principal"
        ));
    }

    @GetMapping("/patient/test")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<Map<String, Object>> patientTest(Authentication authentication) {
        return ResponseEntity.ok(Map.of(
                "authorized", true,
                "role", "PATIENT",
                "user", authentication.getName(),
                "message", "Patient portal access verified successfully"
        ));
    }
}

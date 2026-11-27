package org.aegishealth.backend.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.aegishealth.backend.dto.HospitalCredentialResponse;
import org.aegishealth.backend.dto.HospitalRegistrationRequest;
import org.aegishealth.backend.dto.HospitalResponse;
import org.aegishealth.backend.service.HospitalService;
import org.aegishealth.backend.security.HospitalAccessGuard;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api")
public class HospitalController {

    private final HospitalService hospitalService;
    private final HospitalAccessGuard hospitalAccessGuard;

    public HospitalController(HospitalService hospitalService, HospitalAccessGuard hospitalAccessGuard) {
        this.hospitalService = hospitalService;
        this.hospitalAccessGuard = hospitalAccessGuard;
    }

    @GetMapping("/hospitals")
    public ResponseEntity<List<HospitalResponse>> getApprovedHospitals() {
        return ResponseEntity.ok(hospitalService.getApprovedHospitals());
    }

    @GetMapping("/hospital/me")
    @PreAuthorize("hasRole('HOSPITAL')")
    public ResponseEntity<HospitalResponse> getOwnHospital(Authentication authentication) {
        String hospitalId = hospitalAccessGuard.requireOwnHospital(authentication,
                ((org.aegishealth.backend.security.UserDetailsImpl) authentication.getPrincipal())
                        .getAssociatedHospitalId());
        return ResponseEntity.ok(hospitalService.getHospital(hospitalId));
    }

    @PostMapping("/hospitals/registration")
    public ResponseEntity<HospitalResponse> submitRegistration(
            @Valid @RequestBody HospitalRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                hospitalService.registerHospital(request)
        );
    }

    @GetMapping("/admin/hospitals")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<List<HospitalResponse>> getAllHospitals() {
        return ResponseEntity.ok(hospitalService.getAllHospitals());
    }

    @PostMapping("/admin/hospitals")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<HospitalResponse> registerHospital(
            @Valid @RequestBody HospitalRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                hospitalService.registerHospital(request)
        );
    }

    @PutMapping("/admin/hospitals/{hospitalId}/status")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<HospitalResponse> updateStatus(
            @PathVariable String hospitalId,
            @Valid @RequestBody HospitalStatusRequest request) {
        return ResponseEntity.ok(
                hospitalService.updateApprovalStatus(hospitalId, request.status())
        );
    }

    @PostMapping("/admin/hospitals/{hospitalId}/credentials")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<HospitalCredentialResponse> provisionCredentials(
            @PathVariable String hospitalId) {
        return ResponseEntity.ok(hospitalService.provisionCredentials(hospitalId));
    }

    public record HospitalStatusRequest(@NotBlank String status) {
    }
}

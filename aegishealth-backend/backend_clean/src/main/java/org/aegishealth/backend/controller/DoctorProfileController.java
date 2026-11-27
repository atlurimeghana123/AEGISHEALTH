package org.aegishealth.backend.controller;

import jakarta.validation.Valid;
import org.aegishealth.backend.dto.DoctorEmailRequest;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.security.HospitalAccessGuard;
import org.aegishealth.backend.security.UserDetailsImpl;
import org.aegishealth.backend.service.DoctorProfileService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/hospital/doctors")
public class DoctorProfileController {

    private final DoctorProfileService doctorProfileService;
    private final HospitalAccessGuard hospitalAccessGuard;

    public DoctorProfileController(
            DoctorProfileService doctorProfileService,
            HospitalAccessGuard hospitalAccessGuard
    ) {
        this.doctorProfileService = doctorProfileService;
        this.hospitalAccessGuard = hospitalAccessGuard;
    }

    @PutMapping("/{doctorId}/email")
    @PreAuthorize("hasRole('HOSPITAL')")
    public DoctorEmailResponse updateDoctorEmail(
            @PathVariable String doctorId,
            @Valid @RequestBody DoctorEmailRequest request,
            Authentication authentication
    ) {
        UserDetailsImpl principal = (UserDetailsImpl) authentication.getPrincipal();
        String hospitalId = hospitalAccessGuard.requireOwnHospital(
                authentication,
                principal.getAssociatedHospitalId()
        );
        DoctorProfile profile = doctorProfileService.updateEmail(
                hospitalId,
                doctorId,
                request.email()
        );
        return new DoctorEmailResponse(
                profile.getHospitalId(),
                profile.getDoctorId(),
                profile.getDoctorName(),
                profile.getEmail()
        );
    }

    @GetMapping("/{doctorId}/email")
    @PreAuthorize("hasRole('HOSPITAL')")
    public DoctorEmailResponse getDoctorEmail(
            @PathVariable String doctorId,
            Authentication authentication
    ) {
        UserDetailsImpl principal = (UserDetailsImpl) authentication.getPrincipal();
        String hospitalId = hospitalAccessGuard.requireOwnHospital(
                authentication,
                principal.getAssociatedHospitalId()
        );
        DoctorProfile profile = doctorProfileService.getDoctorEmail(hospitalId, doctorId);
        return new DoctorEmailResponse(
                profile.getHospitalId(),
                profile.getDoctorId(),
                profile.getDoctorName(),
                profile.getEmail()
        );
    }

    public record DoctorEmailResponse(
            String hospitalId,
            String doctorId,
            String doctorName,
            String email
    ) {
    }
}

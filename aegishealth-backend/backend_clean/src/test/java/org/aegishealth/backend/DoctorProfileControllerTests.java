package org.aegishealth.backend;

import org.aegishealth.backend.controller.DoctorProfileController;
import org.aegishealth.backend.dto.DoctorEmailRequest;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.security.HospitalAccessGuard;
import org.aegishealth.backend.security.UserDetailsImpl;
import org.aegishealth.backend.service.DoctorProfileService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@SpringJUnitConfig(DoctorProfileControllerTests.TestConfig.class)
class DoctorProfileControllerTests {

    @Autowired private DoctorProfileController controller;
    @Autowired private DoctorProfileService doctorProfileService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void hospitalAdministratorRetrievesSavedEmail() {
        authenticate("hospital-1", "HOSPITAL");
        DoctorProfile profile = profile("hospital-1", "doctor-1", "asha@example.org");
        when(doctorProfileService.getDoctorEmail("hospital-1", "doctor-1"))
                .thenReturn(profile);

        var result = controller.getDoctorEmail("doctor-1", SecurityContextHolder.getContext().getAuthentication());

        assertEquals("asha@example.org", result.email());
        assertEquals("hospital-1", result.hospitalId());
    }

    @Test
    void hospitalAdministratorReceivesNullWhenEmailIsNotConfigured() {
        authenticate("hospital-1", "HOSPITAL");
        when(doctorProfileService.getDoctorEmail("hospital-1", "doctor-1"))
                .thenReturn(profile("hospital-1", "doctor-1", null));

        var result = controller.getDoctorEmail("doctor-1", SecurityContextHolder.getContext().getAuthentication());

        assertNull(result.email());
    }

    @Test
    void hospitalAdministratorCanUpdateOwnDoctorsEmail() {
        authenticate("hospital-1", "HOSPITAL");
        DoctorProfile profile = profile("hospital-1", "doctor-1", "asha@example.org");
        when(doctorProfileService.updateEmail("hospital-1", "doctor-1", "asha@example.org"))
                .thenReturn(profile);

        var result = controller.updateDoctorEmail(
                "doctor-1",
                new DoctorEmailRequest("asha@example.org"),
                SecurityContextHolder.getContext().getAuthentication()
        );

        assertEquals("asha@example.org", result.email());
        verify(doctorProfileService).updateEmail("hospital-1", "doctor-1", "asha@example.org");
    }

    @Test
    void unknownOrOtherHospitalDoctorCannotBeRetrieved() {
        authenticate("hospital-1", "HOSPITAL");
        when(doctorProfileService.getDoctorEmail("hospital-1", "doctor-other"))
                .thenThrow(new BadRequestException("Doctor profile not found"));

        assertThrows(BadRequestException.class, () ->
                controller.getDoctorEmail(
                        "doctor-other",
                        SecurityContextHolder.getContext().getAuthentication()
                ));
        verify(doctorProfileService).getDoctorEmail("hospital-1", "doctor-other");
    }

    @Test
    void unauthenticatedRequestIsRejectedByMethodSecurity() {
        assertThrows(org.springframework.security.authentication.AuthenticationCredentialsNotFoundException.class, () ->
                controller.getDoctorEmail("doctor-1", null));
    }

    @Test
    void nonHospitalRoleIsRejectedByMethodSecurity() {
        authenticate("hospital-1", "PATIENT");

        assertThrows(AccessDeniedException.class, () ->
                controller.getDoctorEmail("doctor-1", SecurityContextHolder.getContext().getAuthentication()));
    }

    @Test
    void nonHospitalRoleCannotUpdateDoctorEmail() {
        authenticate("hospital-1", "PATIENT");

        assertThrows(AccessDeniedException.class, () ->
                controller.updateDoctorEmail(
                        "doctor-1",
                        new DoctorEmailRequest("asha@example.org"),
                        SecurityContextHolder.getContext().getAuthentication()
                ));
    }

    private void authenticate(String hospitalId, String role) {
        org.aegishealth.backend.entity.User user = new org.aegishealth.backend.entity.User();
        user.setEmail("admin@example.test");
        user.setPassword("not-used");
        user.setName("Hospital Admin");
        user.setRole(org.aegishealth.backend.entity.Role.valueOf(role));
        user.setAssociatedHospitalId(hospitalId);
        user.setActive(true);
        UserDetailsImpl principal = new UserDetailsImpl(user);
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(
                        principal,
                        null,
                        principal.getAuthorities()
                )
        );
    }

    private DoctorProfile profile(String hospitalId, String doctorId, String email) {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId(hospitalId);
        profile.setDoctorId(doctorId);
        profile.setDoctorName("Dr. Asha");
        profile.setEmail(email);
        return profile;
    }

    @Configuration
    @EnableMethodSecurity
    static class TestConfig {
        @Bean
        DoctorProfileService doctorProfileService() {
            return mock(DoctorProfileService.class);
        }

        @Bean
        HospitalAccessGuard hospitalAccessGuard() {
            return new HospitalAccessGuard();
        }

        @Bean
        DoctorProfileController doctorProfileController(
                DoctorProfileService doctorProfileService,
                HospitalAccessGuard hospitalAccessGuard
        ) {
            return new DoctorProfileController(doctorProfileService, hospitalAccessGuard);
        }
    }
}

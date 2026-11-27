package org.aegishealth.backend;

import org.aegishealth.backend.config.DatabaseSeeder;
import org.aegishealth.backend.dto.LoginRequest;
import org.aegishealth.backend.dto.LoginResponse;
import org.aegishealth.backend.dto.HospitalRegistrationRequest;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.security.JwtUtils;
import org.aegishealth.backend.security.HospitalAccessGuard;
import org.aegishealth.backend.security.UserDetailsImpl;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.service.AuthService;
import org.aegishealth.backend.service.HospitalService;
import org.aegishealth.backend.exception.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
    "server.port=0",
    "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1;MODE=MySQL",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
    "aegis.jwt.secret=test-only-secret-for-aegis-health-at-least-32-bytes"
})
@AutoConfigureMockMvc
@Transactional
class AegisHealthApplicationTests {

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HospitalRepository hospitalRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Autowired
    private DatabaseSeeder databaseSeeder;

    @Autowired
    private HospitalService hospitalService;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private HospitalAccessGuard hospitalAccessGuard;

    @Test
    void contextLoads() {
        assertNotNull(authService);
        assertNotNull(jwtUtils);
        assertNotNull(passwordEncoder);
        assertEquals(20, hospitalRepository.count());
        assertEquals(20, userRepository.findAll().stream()
                .filter(user -> user.getRole() == Role.HOSPITAL)
                .count());
        assertTrue(patientRepository.count() >= 1);
    }

    @Test
    void allTwentyRosterHospitalsHaveDistinctLinkedHospitalUsers() {
        Set<String> loginEmails = new HashSet<>();
        for (int index = 1; index <= 20; index++) {
            String hospitalId = "hosp_" + index;
            var hospital = hospitalRepository.findById(hospitalId).orElseThrow();
            User hospitalUser = hospital.getUser();

            assertNotNull(hospitalUser, hospitalId + " must have a linked login");
            assertEquals(Role.HOSPITAL, hospitalUser.getRole());
            assertEquals(hospitalId, hospitalUser.getAssociatedHospitalId());
            assertTrue(loginEmails.add(hospitalUser.getEmail()), "Hospital login emails must be unique");
            assertEquals(hospitalUser.getId(),
                    userRepository.findByEmailIgnoreCase(hospitalUser.getEmail()).orElseThrow().getId());

            if (index == 8) {
                assertEquals("PENDING", hospital.getStatus());
            } else {
                assertEquals("APPROVED", hospital.getStatus());
            }
            if (index >= 9) {
                assertFalse(hospitalUser.isActive(), "New roster accounts require credential provisioning");
                assertTrue(hospitalUser.isCredentialSetupRequired());
            }
        }
        assertEquals(20, loginEmails.size());
    }

    @Test
    void hospitalListsExposeCorrectApprovedAndTotalCounts() {
        assertEquals(19, hospitalService.getApprovedHospitals().size());
        assertEquals(20, hospitalService.getAllHospitals().size());
    }

    @Test
    void publicHospitalEndpointReturnsOnlyApprovedHospitals() throws Exception {
        mockMvc.perform(get("/api/hospitals"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(19))
                .andExpect(jsonPath("$[*].status", everyItem(is("APPROVED"))));
    }

    @Test
    void testDatabaseSeederIdempotencyNoDuplicates() {
        long initialUserCount = userRepository.count();
        long initialHospitalCount = hospitalRepository.count();
        long initialPatientCount = patientRepository.count();
        String originalHospitalPassword = userRepository.findByEmailIgnoreCase("adyar.heart@healthops.org")
                .orElseThrow().getPassword();

        // Simulate application restart by triggering seeder run again
        databaseSeeder.run();

        assertEquals(initialUserCount, userRepository.count(), "User count must not change on restart/re-seed");
        assertEquals(initialHospitalCount, hospitalRepository.count(), "Hospital count must not change on restart/re-seed");
        assertEquals(initialPatientCount, patientRepository.count(), "Patient count must not change on restart/re-seed");
        assertEquals(originalHospitalPassword,
                userRepository.findByEmailIgnoreCase("adyar.heart@healthops.org").orElseThrow().getPassword(),
                "Re-seeding must not replace a hospital password");
    }

    @Test
    void initialHospitalCredentialProvisioningIsOneTimeAndUsesPasswordHashing() {
        User original = userRepository.findByEmailIgnoreCase("adyar.heart@healthops.org").orElseThrow();
        String originalPassword = original.getPassword();
        boolean originalActive = original.isActive();
        boolean originalSetupRequired = original.isCredentialSetupRequired();

        try {
            var credential = hospitalService.provisionCredentials("hosp_9");
        User user = userRepository.findByEmailIgnoreCase(credential.email()).orElseThrow();

        assertTrue(user.isActive());
        assertFalse(user.isCredentialSetupRequired());
        assertTrue(passwordEncoder.matches(credential.temporaryPassword(), user.getPassword()));
        assertFalse(credential.temporaryPassword().equals(user.getPassword()));
        assertThrows(BadRequestException.class, () -> hospitalService.provisionCredentials("hosp_9"));
        } finally {
            User restored = userRepository.findByEmailIgnoreCase("adyar.heart@healthops.org").orElseThrow();
            restored.setPassword(originalPassword);
            restored.setActive(originalActive);
            restored.setCredentialSetupRequired(originalSetupRequired);
            userRepository.save(restored);
        }
    }

    @Test
    void hospitalRegistrationIsPersistedPendingAndRequiresApprovalBeforeLogin() {
        var registered = hospitalService.registerHospital(new HospitalRegistrationRequest(
                "new.facility@healthops.org",
                "NEW-FACILITY-TEST",
                "New Facility Test",
                "Test facility",
                "123 Health Road, Chennai",
                13.01,
                80.21,
                "General Hospital",
                "+91 44 2000 0000",
                null,
                List.of("General Medicine")
        ));
        assertEquals("PENDING", registered.status());
        assertFalse(registered.loginEnabled());

        var credential = hospitalService.provisionCredentials(registered.id());
        assertThrows(DisabledException.class, () -> authService.authenticateUser(
                new LoginRequest(credential.email(), credential.temporaryPassword())));

        hospitalService.updateApprovalStatus(registered.id(), "APPROVED");
        LoginResponse response = authService.authenticateUser(
                new LoginRequest(credential.email(), credential.temporaryPassword()));
        assertEquals(registered.id(), response.getAssociatedHospitalId());
        assertEquals("HOSPITAL", response.getRole());
    }

    @Test
    void superAdminHospitalApprovalStatusIsPersisted() {
        hospitalService.updateApprovalStatus("hosp_1", "REJECTED");
        assertEquals("REJECTED", hospitalRepository.findById("hosp_1").orElseThrow().getStatus());

        hospitalService.updateApprovalStatus("hosp_1", "APPROVED");
        assertEquals("APPROVED", hospitalRepository.findById("hosp_1").orElseThrow().getStatus());
        assertThrows(BadRequestException.class,
                () -> hospitalService.updateApprovalStatus("hosp_1", "PENDING"));
    }

    @Test
    void rejectedHospitalCannotKeepUsingAnExistingJwt() throws Exception {
        LoginResponse response = authService.authenticateUser(
                new LoginRequest("hosp_1@aegishealth.org", "MetroApex@2026"));
        String bearerToken = "Bearer " + response.getToken();

        mockMvc.perform(get("/api/hospital/me").header("Authorization", bearerToken))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.id")
                        .value("hosp_1"));
        mockMvc.perform(get("/api/hospital/hosp_2/test").header("Authorization", bearerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/hospital/test").header("Authorization", bearerToken))
                .andExpect(status().isOk());

        hospitalService.updateApprovalStatus("hosp_1", "REJECTED");
        try {
            mockMvc.perform(get("/api/hospital/test").header("Authorization", bearerToken))
                    .andExpect(status().isUnauthorized());
        } finally {
            hospitalService.updateApprovalStatus("hosp_1", "APPROVED");
        }
    }

    @Test
    void testSuperAdminAuthentication() {
        LoginResponse response = authService.authenticateUser(
                new LoginRequest("admin@aegishealth.org", "SuperAdmin@2026")
        );
        assertNotNull(response);
        assertNotNull(response.getToken());
        assertEquals("SUPERADMIN", response.getRole());
        assertTrue(jwtUtils.validateJwtToken(response.getToken()));
        assertEquals("admin@aegishealth.org", jwtUtils.getEmailFromJwtToken(response.getToken()));
    }

    @Test
    void testPatientAuthentication() {
        LoginResponse response = authService.authenticateUser(
                new LoginRequest("patient@aegishealth.org", "Patient@2026")
        );
        assertNotNull(response);
        assertNotNull(response.getToken());
        assertEquals("PATIENT", response.getRole());
        assertTrue(jwtUtils.validateJwtToken(response.getToken()));
        assertEquals("patient@aegishealth.org", jwtUtils.getEmailFromJwtToken(response.getToken()));
    }

    @Test
    void testAllSevenHospitalLogins() {
        String[][] hospitals = {
            {"hosp_1@aegishealth.org", "MetroApex@2026", "hosp_1"},
            {"hosp_2@aegishealth.org", "StJude@2026", "hosp_2"},
            {"hosp_3@aegishealth.org", "ApolloReg@2026", "hosp_3"},
            {"hosp_4@aegishealth.org", "CityTrauma@2026", "hosp_4"},
            {"hosp_5@aegishealth.org", "Highland@2026", "hosp_5"},
            {"hosp_6@aegishealth.org", "Bayfront@2026", "hosp_6"},
            {"hosp_7@aegishealth.org", "Tambaram@2026", "hosp_7"}
        };

        for (String[] hosp : hospitals) {
            LoginResponse response = authService.authenticateUser(
                    new LoginRequest(hosp[0], hosp[1])
            );
            assertNotNull(response, "Response should not be null for " + hosp[0]);
            assertNotNull(response.getToken(), "Token should be issued for " + hosp[0]);
            assertEquals("HOSPITAL", response.getRole(), "Role must be HOSPITAL for " + hosp[0]);
            assertEquals(hosp[2], response.getAssociatedHospitalId(), "Hospital ID must match for " + hosp[0]);
            assertTrue(jwtUtils.validateJwtToken(response.getToken()), "JWT must be valid for " + hosp[0]);
            assertEquals(hosp[0], jwtUtils.getEmailFromJwtToken(response.getToken()));
            assertEquals(hosp[2], jwtUtils.getHospitalIdFromJwtToken(response.getToken()));
        }
    }

    @Test
    void testInvalidCredentialsThrowsException() {
        assertThrows(BadCredentialsException.class, () -> {
            authService.authenticateUser(new LoginRequest("admin@aegishealth.org", "WrongPassword!"));
        });

        assertThrows(BadCredentialsException.class, () -> {
            authService.authenticateUser(new LoginRequest("nonexistent@aegishealth.org", "Password123"));
        });
    }

    @Test
    void testPendingAccreditationBlocked() {
        assertThrows(RuntimeException.class, () -> {
            authService.authenticateUser(new LoginRequest("hosp_8@aegishealth.org", "Velachery@2026"));
        });
    }

    @Test
    void testHospitalIdentityGuardRejectsForeignHospitalId() {
        User hospitalUser = new User("isolation@aegishealth.org", "unused", "Isolation Test", Role.HOSPITAL, "hosp_1", null);
        UserDetailsImpl principal = new UserDetailsImpl(hospitalUser);
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());

        assertEquals("hosp_1", hospitalAccessGuard.requireOwnHospital(authentication, "hosp_1"));
        assertThrows(AccessDeniedException.class,
                () -> hospitalAccessGuard.requireOwnHospital(authentication, "hosp_2"));
    }
}

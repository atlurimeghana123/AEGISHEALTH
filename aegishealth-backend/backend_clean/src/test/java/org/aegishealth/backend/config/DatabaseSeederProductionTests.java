package org.aegishealth.backend.config;

import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DatabaseSeederProductionTests {

    private static final String INITIAL_SUPERADMIN_PASSWORD = "production-test-superadmin-password";
    private final RecordingPasswordEncoder passwordEncoder = new RecordingPasswordEncoder();

    @Test
    void productionUsesRandomPasswordsForSeededDemoAccounts() {
        SeederFixture fixture = createProductionSeeder(Map.of(), true);

        fixture.seeder().run();

        Map<String, User> seededUsers = new HashMap<>();
        fixture.savedUsers().forEach(user -> seededUsers.put(user.getEmail(), user));
        User superAdmin = seededUsers.get("admin@aegishealth.org");
        assertNotNull(superAdmin);
        assertTrue(passwordEncoder.matches(
                INITIAL_SUPERADMIN_PASSWORD,
                superAdmin.getPassword()
        ));

        Map<String, String> localPasswords = new HashMap<>();
        localPasswords.put("patient@aegishealth.org", "Patient@2026");
        localPasswords.put("hosp_1@aegishealth.org", "MetroApex@2026");
        localPasswords.put("hosp_2@aegishealth.org", "StJude@2026");
        localPasswords.put("hosp_3@aegishealth.org", "ApolloReg@2026");
        localPasswords.put("hosp_4@aegishealth.org", "CityTrauma@2026");
        localPasswords.put("hosp_5@aegishealth.org", "Highland@2026");
        localPasswords.put("hosp_6@aegishealth.org", "Bayfront@2026");
        localPasswords.put("hosp_7@aegishealth.org", "Tambaram@2026");
        localPasswords.put("hosp_8@aegishealth.org", "Velachery@2026");

        Set<String> generatedPasswords = new HashSet<>();
        localPasswords.forEach((email, localPassword) -> {
            User seededUser = seededUsers.get(email);
            assertNotNull(seededUser, "Expected seeded account " + email);
            String generatedPassword = passwordEncoder.rawPasswordFor(seededUser.getPassword());
            assertNotNull(generatedPassword, "Expected a generated password for " + email);
            assertTrue(generatedPassword.matches("[A-Za-z0-9_-]{43}"),
                    "Production password should contain 256 random bits: " + email);
            assertTrue(generatedPasswords.add(generatedPassword),
                    "Production accounts should receive distinct passwords");
            assertNotEquals(localPassword, generatedPassword,
                    "Production account must not use its predictable local password: " + email);
        });
    }

    @Test
    void productionDoesNotOverwriteExistingAccountPasswords() {
        Map<String, User> existingUsers = new HashMap<>();
        existingUsers.put("admin@aegishealth.org", existingUser(
                "admin@aegishealth.org", Role.SUPERADMIN, null));
        existingUsers.put("patient@aegishealth.org", existingUser(
                "patient@aegishealth.org", Role.PATIENT, null));
        existingUsers.put("hosp_1@aegishealth.org", existingUser(
                "hosp_1@aegishealth.org", Role.HOSPITAL, "hosp_1"));
        Map<String, String> existingPasswordHashes = new HashMap<>();
        existingUsers.forEach((email, user) -> existingPasswordHashes.put(email, user.getPassword()));

        SeederFixture fixture = createProductionSeeder(existingUsers, true);
        fixture.seeder().run();

        existingPasswordHashes.forEach((email, passwordHash) ->
                assertEquals(passwordHash, existingUsers.get(email).getPassword(),
                        "Existing password must not be overwritten for " + email));
    }

    @Test
    void productionRequiresInitialSuperAdminPassword() {
        SeederFixture fixture = createProductionSeeder(Map.of(), false);

        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> fixture.seeder().run()
        );

        assertTrue(exception.getMessage().contains("AEGIS_INITIAL_SUPERADMIN_PASSWORD"));
    }

    private User existingUser(String email, Role role, String hospitalId) {
        return new User(email, passwordEncoder.encode("pre-existing-password"), "Existing User", role, hospitalId, null);
    }

    private SeederFixture createProductionSeeder(Map<String, User> existingUsers, boolean provideSuperAdminPassword) {
        UserRepository userRepository = mock(UserRepository.class);
        HospitalRepository hospitalRepository = mock(HospitalRepository.class);
        PatientRepository patientRepository = mock(PatientRepository.class);
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("production");
        if (provideSuperAdminPassword) {
            environment.setProperty("AEGIS_INITIAL_SUPERADMIN_PASSWORD", INITIAL_SUPERADMIN_PASSWORD);
        }

        List<User> savedUsers = new ArrayList<>();
        when(userRepository.findByEmailIgnoreCase(anyString())).thenAnswer(invocation ->
                Optional.ofNullable(existingUsers.get(
                        invocation.<String>getArgument(0).toLowerCase(Locale.ROOT))));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            savedUsers.add(user);
            return user;
        });
        when(hospitalRepository.findById(anyString())).thenReturn(Optional.empty());
        when(hospitalRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(patientRepository.findByUserEmailIgnoreCase(anyString())).thenReturn(Optional.empty());
        when(patientRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        DatabaseSeeder seeder = new DatabaseSeeder(
                userRepository,
                hospitalRepository,
                patientRepository,
                passwordEncoder,
                environment
        );
        return new SeederFixture(seeder, savedUsers);
    }

    private record SeederFixture(DatabaseSeeder seeder, List<User> savedUsers) {
    }

    private static class RecordingPasswordEncoder implements PasswordEncoder {
        private final PasswordEncoder delegate = new BCryptPasswordEncoder(4);
        private final Map<String, String> rawPasswordsByHash = new HashMap<>();

        @Override
        public String encode(CharSequence rawPassword) {
            String encodedPassword = delegate.encode(rawPassword);
            rawPasswordsByHash.put(encodedPassword, rawPassword.toString());
            return encodedPassword;
        }

        @Override
        public boolean matches(CharSequence rawPassword, String encodedPassword) {
            return delegate.matches(rawPassword, encodedPassword);
        }

        private String rawPasswordFor(String encodedPassword) {
            return rawPasswordsByHash.get(encodedPassword);
        }
    }
}

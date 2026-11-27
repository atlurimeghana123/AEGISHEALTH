package org.aegishealth.backend;

import org.aegishealth.backend.security.JwtUtils;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.env.Environment;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtUtilsTests {

    @TempDir
    Path temporaryHome;

    @Test
    void generatesAndReusesPersistentLocalSecret() throws Exception {
        String previousHome = System.getProperty("user.home");
        System.setProperty("user.home", temporaryHome.toString());
        try {
            JwtUtils firstInstance = new JwtUtils(environment());
            ReflectionTestUtils.setField(firstInstance, "jwtSecret", "");
            ReflectionTestUtils.invokeMethod(firstInstance, "validateSecret");
            String generatedSecret = (String) ReflectionTestUtils.getField(firstInstance, "jwtSecret");

            JwtUtils secondInstance = new JwtUtils(environment());
            ReflectionTestUtils.setField(secondInstance, "jwtSecret", "");
            ReflectionTestUtils.invokeMethod(secondInstance, "validateSecret");

            assertTrue(generatedSecret.length() >= 32);
            assertEquals(generatedSecret, ReflectionTestUtils.getField(secondInstance, "jwtSecret"));
            assertTrue(Files.exists(temporaryHome.resolve(".aegishealth").resolve("jwt.secret")));
        } finally {
            if (previousHome == null) {
                System.clearProperty("user.home");
            } else {
                System.setProperty("user.home", previousHome);
            }
        }
    }

    @Test
    void productionProfileRequiresConfiguredSecret() {
        Environment environment = environment("production");
        JwtUtils jwtUtils = new JwtUtils(environment);
        ReflectionTestUtils.setField(jwtUtils, "jwtSecret", "");

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> ReflectionTestUtils.invokeMethod(jwtUtils, "validateSecret")
        );

        assertTrue(error.getMessage().contains("AEGIS_JWT_SECRET"));
    }

    private Environment environment(String... activeProfiles) {
        Environment environment = mock(Environment.class);
        when(environment.getActiveProfiles()).thenReturn(activeProfiles);
        return environment;
    }
}

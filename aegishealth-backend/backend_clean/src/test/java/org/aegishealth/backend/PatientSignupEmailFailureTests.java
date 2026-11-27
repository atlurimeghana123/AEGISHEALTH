package org.aegishealth.backend;

import org.aegishealth.backend.controller.AuthController;
import org.aegishealth.backend.dto.PatientRegistrationRequest;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.exception.EmailDeliveryException;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.security.JwtUtils;
import org.aegishealth.backend.service.AuthService;
import org.aegishealth.backend.service.OtpService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PatientSignupEmailFailureTests {

    @Test
    void registrationKeepsAccountWhenVerificationEmailDeliveryFails() {
        UserRepository userRepository = mock(UserRepository.class);
        PatientRepository patientRepository = mock(PatientRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        OtpService otpService = mock(OtpService.class);
        when(userRepository.existsByEmailIgnoreCase("patient@example.test")).thenReturn(false);
        when(passwordEncoder.encode("secure-password")).thenReturn("encoded-password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        doThrow(new EmailDeliveryException("delivery failed"))
                .when(otpService).sendSignupOtp("patient@example.test", "Test Patient");

        AuthService authService = new AuthService(
                mock(AuthenticationManager.class),
                userRepository,
                mock(HospitalRepository.class),
                patientRepository,
                mock(JwtUtils.class),
                passwordEncoder,
                otpService
        );

        assertFalse(authService.registerPatient(patientRegistrationRequest()));
        verify(userRepository).save(any(User.class));
        verify(patientRepository).save(any(Patient.class));
    }

    @Test
    void registrationReturnsServiceUnavailableWhenVerificationEmailWasNotSent() {
        AuthService authService = mock(AuthService.class);
        when(authService.registerPatient(any(PatientRegistrationRequest.class))).thenReturn(false);
        AuthController controller = new AuthController(
                authService,
                mock(OtpService.class),
                mock(UserRepository.class)
        );

        var response = controller.registerPatient(patientRegistrationRequest());

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
        assertFalse(Boolean.TRUE.equals(response.getBody().get("success")));
        assertTrue(response.getBody().get("message").toString().contains("account was created"));
    }

    private PatientRegistrationRequest patientRegistrationRequest() {
        PatientRegistrationRequest request = new PatientRegistrationRequest();
        request.setName("Test Patient");
        request.setEmail("patient@example.test");
        request.setPassword("secure-password");
        request.setPhone("1234567890");
        request.setAge(30);
        request.setGender("Other");
        request.setBloodGroup("O+");
        return request;
    }
}

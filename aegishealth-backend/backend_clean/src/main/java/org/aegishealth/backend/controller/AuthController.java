package org.aegishealth.backend.controller;

import jakarta.validation.Valid;
import org.aegishealth.backend.dto.LoginRequest;
import org.aegishealth.backend.dto.LoginResponse;
import org.aegishealth.backend.dto.PatientRegistrationRequest;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.AuthService;
import org.aegishealth.backend.service.OtpService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final OtpService otpService;
    private final UserRepository userRepository;

    public AuthController(AuthService authService, OtpService otpService, UserRepository userRepository) {
        this.authService = authService;
        this.otpService = otpService;
        this.userRepository = userRepository;
    }

    /**
     * Existing login endpoint.
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest loginRequest) {

        LoginResponse response =
                authService.authenticateUser(loginRequest);

        return ResponseEntity.ok(response);
    }

    /**
     * Public Patient registration endpoint.
     */
    @PostMapping("/register/patient")
    public ResponseEntity<Map<String, Object>> registerPatient(
            @Valid @RequestBody PatientRegistrationRequest request) {

        boolean verificationEmailSent = authService.registerPatient(request);
        if (!verificationEmailSent) {
            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of(
                            "success", false,
                            "message", "Patient account was created, but the verification email could not be sent. Please request a new code."
                    ));
        }

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "success", true,
                        "message", "Patient account created successfully. Check your email for a verification code."
                ));
    }

    /**
     * Re-sends the email verification code. Used both right after signup
     * (if the first email didn't arrive) and from the login screen when
     * a user with an unverified email tries to sign in.
     */
    @PostMapping("/otp/resend")
    public ResponseEntity<Map<String, Object>> resendOtp(@RequestBody Map<String, String> body) {
        String email = body.get("email");

        if (email == null || email.isBlank()) {
            throw new BadRequestException("Email is required");
        }

        User user = userRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new BadRequestException("No account found with this email"));

        if (user.isEmailVerified()) {
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "This email is already verified - you can log in."
            ));
        }

        otpService.sendSignupOtp(user.getEmail(), user.getName());

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Verification code sent."
        ));
    }

    /**
     * Verifies a code and, on success, marks the account's email as verified.
     */
    @PostMapping("/otp/verify")
    public ResponseEntity<Map<String, Object>> verifyOtp(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String otp = body.get("otp");

        if (email == null || email.isBlank() || otp == null || otp.isBlank()) {
            throw new BadRequestException("Email and OTP are required");
        }

        otpService.verifyOtp(email, otp);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Email verified successfully. You can now log in."
        ));
    }
}
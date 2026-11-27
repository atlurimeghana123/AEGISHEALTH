package org.aegishealth.backend.service;

import org.aegishealth.backend.dto.LoginRequest;
import org.aegishealth.backend.dto.LoginResponse;
import org.aegishealth.backend.dto.PatientRegistrationRequest;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.exception.EmailNotVerifiedException;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.security.JwtUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final HospitalRepository hospitalRepository;
    private final PatientRepository patientRepository;
    private final JwtUtils jwtUtils;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;

    public AuthService(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            HospitalRepository hospitalRepository,
            PatientRepository patientRepository,
            JwtUtils jwtUtils,
            PasswordEncoder passwordEncoder,
            OtpService otpService) {

        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.hospitalRepository = hospitalRepository;
        this.patientRepository = patientRepository;
        this.jwtUtils = jwtUtils;
        this.passwordEncoder = passwordEncoder;
        this.otpService = otpService;
    }

    /**
     * Authenticate an existing user and generate JWT.
     */
    public LoginResponse authenticateUser(LoginRequest loginRequest) {

        String email = loginRequest.getEmail().trim();

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new BadCredentialsException("Invalid email or password"));

        // Check whether the user account is active.
        if (!user.isActive()) {
            throw new DisabledException("User account is inactive");
        }

        // Hospital users must belong to an approved hospital.
        if (user.getRole() == Role.HOSPITAL) {
            String hospitalId = user.getAssociatedHospitalId();
            if (hospitalId == null || hospitalId.isBlank()) {
                throw new DisabledException("Hospital account is not associated with a hospital.");
            }

            Hospital hospital = hospitalRepository.findById(hospitalId)
                    .orElseThrow(() -> new DisabledException(
                            "Hospital account is not associated with a registered hospital."
                    ));
            if (!"APPROVED".equalsIgnoreCase(hospital.getStatus())) {
                throw new DisabledException(
                        "Hospital account is not approved for operational access."
                );
            }
            if (hospital.getUser() == null
                    || !user.getId().equals(hospital.getUser().getId())) {
                throw new DisabledException(
                        "Hospital account identity does not match the registered hospital."
                );
            }
        }

        Authentication authentication;

        try {

            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            email,
                            loginRequest.getPassword()
                    )
            );

        } catch (BadCredentialsException e) {

            throw new BadCredentialsException(
                    "Invalid email or password"
            );
        }

        // Email must be verified before we issue a token. Checked only
        // after a correct password, so an attacker probing emails can't
        // use this to tell which addresses exist.
        if (!user.isEmailVerified()) {
            throw new EmailNotVerifiedException(
                    "Please verify your email before logging in. " +
                    "Check your inbox for the verification code, or request a new one."
            );
        }

        SecurityContextHolder
                .getContext()
                .setAuthentication(authentication);

        String jwt = jwtUtils.generateJwtToken(
                user.getEmail(),
                user.getRole().name(),
                user.getId(),
                user.getAssociatedHospitalId()
        );

        return new LoginResponse(
                jwt,
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getRole().name(),
                user.getAssociatedHospitalId(),
                user.getAvatar()
        );
    }

    /**
     * Register a new Patient account.
     *
     * Creates both:
     * 1. app_users record
     * 2. patients record
     *
     * The operation is transactional, so both records are
     * created together or neither is created.
     */
    @Transactional
    public void registerPatient(PatientRegistrationRequest request) {

        String email = request.getEmail()
                .trim()
                .toLowerCase();

        // Prevent duplicate accounts.
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new org.aegishealth.backend.exception.BadRequestException(
                    "An account with this email already exists"
            );
        }

        // Create the User record. New self-registered patients start
        // unverified - they must confirm the OTP we email them below
        // before they're allowed to log in (see authenticateUser).
        User user = new User(
                email,
                passwordEncoder.encode(request.getPassword()),
                request.getName().trim(),
                Role.PATIENT,
                null,
                null
        );
        user.setEmailVerified(false);

        User savedUser = userRepository.save(user);

        // Create the Patient profile linked to the User.
        Patient patient = new Patient(
                savedUser,
                generatePatientCode(),
                request.getName().trim(),
                request.getPhone().trim(),
                request.getAge(),
                request.getGender().trim(),
                request.getBloodGroup().trim().toUpperCase(),
                cleanOptionalValue(request.getAddress()),
                cleanOptionalValue(request.getEmergencyContact())
        );

        patientRepository.save(patient);

        // Fire the verification email immediately after the account exists.
        // Wrapped so a transient email-provider failure doesn't roll back
        // the account that was just created - the user can still hit
        // "resend code" on the verification screen to retry.
        try {
            otpService.sendSignupOtp(email, request.getName().trim());
        } catch (Exception e) {
            // Account still exists and is unverified; resend will retry this.
        }
    }

    /**
     * Generates a unique patient code.
     */
    private String generatePatientCode() {

        return "PAT-"
                + UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase();
    }

    /**
     * Converts optional empty strings into null.
     */
    private String cleanOptionalValue(String value) {

        if (value == null || value.trim().isEmpty()) {
            return null;
        }

        return value.trim();
    }
}
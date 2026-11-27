package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.EmailOtp;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.repository.OtpRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

/**
 * Generates, emails, and verifies 6-digit one-time codes used to confirm
 * a patient actually owns the email address they signed up with.
 *
 * The code is never stored in plain text - only its BCrypt hash (via the
 * same PasswordEncoder used for login passwords) - so a database leak
 * doesn't expose active codes.
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);

    private static final int OTP_LENGTH = 6;
    private static final int EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final OtpRepository otpRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    public OtpService(
            OtpRepository otpRepository,
            UserRepository userRepository,
            EmailService emailService,
            PasswordEncoder passwordEncoder
    ) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Generates a new code, stores its hash, and emails the plain code
     * to the given address. Enforces a cooldown so a user (or a script)
     * can't spam an inbox with codes.
     */
    public void sendSignupOtp(String email, String name) {
        String cleanEmail = email.trim().toLowerCase();

        otpRepository.findTopByEmailOrderByCreatedAtDesc(cleanEmail).ifPresent(last -> {
            LocalDateTime canResendAt = last.getCreatedAt().plusSeconds(RESEND_COOLDOWN_SECONDS);
            if (canResendAt.isAfter(LocalDateTime.now())) {
                long secondsLeft = ChronoUnit.SECONDS.between(LocalDateTime.now(), canResendAt);
                throw new BadRequestException(
                        "Please wait " + Math.max(secondsLeft, 1) + " more second(s) before requesting another code.");
            }
        });

        String code = generateCode();

        EmailOtp otp = new EmailOtp();
        otp.setEmail(cleanEmail);
        otp.setOtpHash(passwordEncoder.encode(code));
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(EXPIRY_MINUTES));
        otp.setConsumed(false);
        otp.setAttempts(0);
        otpRepository.save(otp);

        String subject = "Your AegisHealth verification code";
        String body = "<p>Hi " + name + ",</p>"
                + "<p>Your verification code is:</p>"
                + "<p style=\"font-size:32px;letter-spacing:8px;font-weight:bold;\">" + code + "</p>"
                + "<p>This code expires in " + EXPIRY_MINUTES + " minutes. If you didn't request this, "
                + "you can safely ignore this email.</p>"
                + "<p>- AegisHealth</p>";

        try {
            emailService.sendHtmlEmail(cleanEmail, subject, body);
        } catch (Exception e) {
            // Don't let an email provider hiccup block the signup flow -
            // the code is already saved, the user can hit "resend" once
            // the provider is back up. This is a genuine send failure
            // (not the "not configured yet" case, which never throws).
            log.error("Failed to send signup OTP email to {}", cleanEmail, e);
            throw new BadRequestException(
                    "Could not send the verification email right now. Please try resending in a moment.");
        }
    }

    /**
     * Verifies a code for the given email. On success, marks the OTP
     * consumed and flips the matching User's emailVerified flag to true.
     * Throws BadRequestException with a user-facing reason on any failure.
     */
    public void verifyOtp(String email, String code) {
        String cleanEmail = email.trim().toLowerCase();
        String cleanCode = code == null ? "" : code.trim();

        EmailOtp otp = otpRepository.findTopByEmailAndConsumedFalseOrderByCreatedAtDesc(cleanEmail)
                .orElseThrow(() -> new BadRequestException(
                        "No active verification code found for this email. Please request a new one."));

        if (otp.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("This code has expired. Please request a new one.");
        }

        if (otp.getAttempts() >= MAX_ATTEMPTS) {
            throw new BadRequestException("Too many incorrect attempts. Please request a new code.");
        }

        if (!passwordEncoder.matches(cleanCode, otp.getOtpHash())) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            int attemptsLeft = MAX_ATTEMPTS - otp.getAttempts();
            throw new BadRequestException(
                    "Incorrect code. " + Math.max(attemptsLeft, 0) + " attempt(s) left.");
        }

        otp.setConsumed(true);
        otpRepository.save(otp);

        Optional<User> maybeUser = userRepository.findByEmailIgnoreCase(cleanEmail);
        if (maybeUser.isPresent() && !maybeUser.get().isEmailVerified()) {
            User user = maybeUser.get();
            user.setEmailVerified(true);
            userRepository.save(user);
        }
    }

    private String generateCode() {
        int max = (int) Math.pow(10, OTP_LENGTH);
        int code = random.nextInt(max);
        return String.format("%0" + OTP_LENGTH + "d", code);
    }
}

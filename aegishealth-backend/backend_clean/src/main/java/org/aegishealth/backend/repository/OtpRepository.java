package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.EmailOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OtpRepository extends JpaRepository<EmailOtp, Long> {

    // Used for the resend cooldown - the most recent OTP request for
    // this email, consumed or not.
    Optional<EmailOtp> findTopByEmailOrderByCreatedAtDesc(String email);

    // Used for verification - only the most recent code that hasn't
    // already been used.
    Optional<EmailOtp> findTopByEmailAndConsumedFalseOrderByCreatedAtDesc(String email);
}

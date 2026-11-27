package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.DailyDoctorEmailDelivery;
import org.aegishealth.backend.entity.DailyDoctorEmailSmtpStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailStatus;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.repository.DailyDoctorEmailDeliveryRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

@Service
public class DailyDoctorEmailDeliveryService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private final DailyDoctorEmailDeliveryRepository deliveryRepository;

    @Value("${aegis.daily-doctor-email.max-attempts:3}")
    private int maxAttempts;

    @Value("${aegis.daily-doctor-email.lease-duration-ms:900000}")
    private long leaseDurationMs;

    @Value("${aegis.daily-doctor-email.retry-backoff-ms:300000}")
    private long retryBackoffMs;

    public DailyDoctorEmailDeliveryService(DailyDoctorEmailDeliveryRepository deliveryRepository) {
        this.deliveryRepository = deliveryRepository;
    }

    public boolean claim(DoctorProfile profile, LocalDate appointmentDate) {
        return claimAttempt(profile, appointmentDate, profile.getEmail(), 0).isPresent();
    }

    public Optional<DeliveryClaim> claimAttempt(
            DoctorProfile profile,
            LocalDate appointmentDate,
            String recipientEmail,
            int appointmentCount
    ) {
        if (maxAttempts < 1) {
            return Optional.empty();
        }

        LocalDateTime now = LocalDateTime.now(IST);
        LocalDateTime leaseExpiresAt = now.plusNanos(leaseDurationMs * 1_000_000);
        String leaseToken = UUID.randomUUID().toString();
        Optional<DailyDoctorEmailDelivery> existing = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(),
                        profile.getDoctorId(),
                        appointmentDate
                );

        if (existing.isEmpty()) {
            DailyDoctorEmailDelivery delivery = new DailyDoctorEmailDelivery();
            delivery.setHospitalId(profile.getHospitalId());
            delivery.setDoctorId(profile.getDoctorId());
            delivery.setAppointmentDate(appointmentDate);
            delivery.setStatus(DailyDoctorEmailStatus.PENDING);
            delivery.setRecipientEmail(recipientEmail);
            delivery.setAppointmentCount(appointmentCount);
            delivery.setAttemptCount(1);
            delivery.setLastAttemptAt(now);
            delivery.setSmtpSubmissionStatus(DailyDoctorEmailSmtpStatus.NOT_ATTEMPTED);
            delivery.setLeaseToken(leaseToken);
            delivery.setLeaseExpiresAt(leaseExpiresAt);
            delivery.setCreatedAt(now);
            delivery.setUpdatedAt(now);
            try {
                deliveryRepository.saveAndFlush(delivery);
                return Optional.of(new DeliveryClaim(leaseToken, 1));
            } catch (DataIntegrityViolationException concurrentInsert) {
                if (deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(),
                        profile.getDoctorId(),
                        appointmentDate
                ).isEmpty()) {
                    throw concurrentInsert;
                }
            }
        }

        int reclaimed = deliveryRepository.claimFailedDelivery(
                profile.getHospitalId(),
                profile.getDoctorId(),
                appointmentDate,
                DailyDoctorEmailStatus.FAILED,
                DailyDoctorEmailStatus.PENDING,
                DailyDoctorEmailSmtpStatus.NOT_ATTEMPTED,
                DailyDoctorEmailSmtpStatus.PERMANENT_FAILURE,
                maxAttempts,
                now,
                leaseToken,
                leaseExpiresAt,
                recipientEmail,
                appointmentCount
        );
        if (reclaimed == 1) {
            return deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                            profile.getHospitalId(), profile.getDoctorId(), appointmentDate
                    )
                    .map(delivery -> new DeliveryClaim(leaseToken, delivery.getAttemptCount()));
        }

        reclaimed = deliveryRepository.reclaimStalePendingDelivery(
                profile.getHospitalId(),
                profile.getDoctorId(),
                appointmentDate,
                DailyDoctorEmailStatus.PENDING,
                DailyDoctorEmailSmtpStatus.NOT_ATTEMPTED,
                maxAttempts,
                now,
                leaseToken,
                leaseExpiresAt,
                recipientEmail,
                appointmentCount
        );
        if (reclaimed == 1) {
            return deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                            profile.getHospitalId(), profile.getDoctorId(), appointmentDate
                    )
                    .map(delivery -> new DeliveryClaim(leaseToken, delivery.getAttemptCount()));
        }

        reclaimed = deliveryRepository.claimSkippedDelivery(
                profile.getHospitalId(),
                profile.getDoctorId(),
                appointmentDate,
                DailyDoctorEmailStatus.SKIPPED,
                DailyDoctorEmailStatus.PENDING,
                DailyDoctorEmailSmtpStatus.NOT_ATTEMPTED,
                maxAttempts,
                now,
                leaseToken,
                leaseExpiresAt,
                recipientEmail,
                appointmentCount
        );
        if (reclaimed == 1) {
            return deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                            profile.getHospitalId(), profile.getDoctorId(), appointmentDate
                    )
                    .map(delivery -> new DeliveryClaim(leaseToken, delivery.getAttemptCount()));
        }
        return Optional.empty();
    }

    public void recordSkipped(
            DoctorProfile profile,
            LocalDate appointmentDate,
            int appointmentCount,
            String reason
    ) {
            LocalDateTime now = LocalDateTime.now(IST);
            int updated = deliveryRepository.markDeliverySkipped(
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    appointmentDate,
                    DailyDoctorEmailStatus.SKIPPED,
                    DailyDoctorEmailStatus.FAILED,
                    maxAttempts,
                    reason,
                appointmentCount,
                now
        );
        if (updated > 0 || deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                profile.getHospitalId(), profile.getDoctorId(), appointmentDate
        ).isPresent()) {
            return;
        }

        DailyDoctorEmailDelivery delivery = new DailyDoctorEmailDelivery();
        delivery.setHospitalId(profile.getHospitalId());
        delivery.setDoctorId(profile.getDoctorId());
        delivery.setAppointmentDate(appointmentDate);
        delivery.setStatus(DailyDoctorEmailStatus.SKIPPED);
        delivery.setFailureReason(reason);
        delivery.setRecipientEmail(null);
        delivery.setAppointmentCount(appointmentCount);
        delivery.setAttemptCount(0);
        delivery.setSmtpSubmissionStatus(DailyDoctorEmailSmtpStatus.NOT_ATTEMPTED);
        delivery.setCreatedAt(now);
        delivery.setUpdatedAt(now);
        try {
            deliveryRepository.saveAndFlush(delivery);
        } catch (DataIntegrityViolationException concurrentCreate) {
            if (deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                    profile.getHospitalId(), profile.getDoctorId(), appointmentDate
            ).isEmpty()) {
                throw concurrentCreate;
            }
            deliveryRepository.markDeliverySkipped(
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    appointmentDate,
                    DailyDoctorEmailStatus.SKIPPED,
                    DailyDoctorEmailStatus.FAILED,
                    maxAttempts,
                    reason,
                    appointmentCount,
                    now
            );
        }
    }

    public boolean markSubmitting(DoctorProfile profile, LocalDate date, String leaseToken) {
        return deliveryRepository.markSubmitting(
                profile.getHospitalId(),
                profile.getDoctorId(),
                date,
                DailyDoctorEmailStatus.PENDING,
                DailyDoctorEmailStatus.SUBMITTING,
                DailyDoctorEmailSmtpStatus.SUBMITTING,
                LocalDateTime.now(IST),
                leaseToken
        ) == 1;
    }

    public void markSent(DoctorProfile profile, LocalDate appointmentDate, String leaseToken, String messageId) {
        updateClaimed(
                profile,
                appointmentDate,
                leaseToken,
                DailyDoctorEmailStatus.SENT,
                null,
                DailyDoctorEmailSmtpStatus.ACCEPTED,
                messageId,
                null
        );
    }

    public void markSent(DoctorProfile profile, LocalDate appointmentDate) {
        DailyDoctorEmailDelivery delivery = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(), profile.getDoctorId(), appointmentDate
                )
                .orElseThrow(() -> new IllegalStateException("Daily doctor email delivery claim was not found"));
        markSent(profile, appointmentDate, delivery.getLeaseToken(), delivery.getMessageId());
    }

    public void markFailed(
            DoctorProfile profile,
            LocalDate appointmentDate,
            String leaseToken,
            String failureReason,
            boolean permanent
    ) {
        String safeReason = failureReason == null
                ? "Email delivery failed"
                : failureReason.substring(0, Math.min(failureReason.length(), 500));
        LocalDateTime now = LocalDateTime.now(IST);
        LocalDateTime retryAt = permanent ? null : now.plusNanos(retryBackoffMs * 1_000_000);
        updateClaimed(
                profile,
                appointmentDate,
                leaseToken,
                DailyDoctorEmailStatus.FAILED,
                safeReason,
                permanent
                        ? DailyDoctorEmailSmtpStatus.PERMANENT_FAILURE
                        : DailyDoctorEmailSmtpStatus.FAILED,
                null,
                retryAt
        );
    }

    public void markFailed(DoctorProfile profile, LocalDate appointmentDate, String failureReason) {
        DailyDoctorEmailDelivery delivery = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(), profile.getDoctorId(), appointmentDate
                )
                .orElseThrow(() -> new IllegalStateException("Daily doctor email delivery claim was not found"));
        markFailed(profile, appointmentDate, delivery.getLeaseToken(), failureReason, false);
    }

    public int recoverStaleClaims(LocalDate date) {
        LocalDateTime now = LocalDateTime.now(IST);
        int ambiguous = deliveryRepository.markExpiredSubmittingUnknown(
                date,
                DailyDoctorEmailStatus.SUBMITTING,
                DailyDoctorEmailStatus.UNKNOWN,
                DailyDoctorEmailSmtpStatus.UNKNOWN,
                "SMTP submission may have succeeded before the process stopped; manual reconciliation required",
                now
        );
        int exhausted = deliveryRepository.failExpiredPendingAtAttemptLimit(
                date,
                DailyDoctorEmailStatus.PENDING,
                DailyDoctorEmailStatus.FAILED,
                DailyDoctorEmailSmtpStatus.FAILED,
                "Pre-SMTP processing lease expired after maximum attempts",
                now,
                maxAttempts
        );
        return ambiguous + exhausted;
    }

    private void updateClaimed(
            DoctorProfile profile,
            LocalDate appointmentDate,
            String leaseToken,
            DailyDoctorEmailStatus status,
            String failureReason,
            DailyDoctorEmailSmtpStatus smtpStatus,
            String messageId,
            LocalDateTime nextAttemptAt
    ) {
        int updated = deliveryRepository.updateClaimedDelivery(
                profile.getHospitalId(),
                profile.getDoctorId(),
                appointmentDate,
                status,
                failureReason,
                smtpStatus,
                messageId,
                nextAttemptAt,
                LocalDateTime.now(IST),
                leaseToken
        );
        if (updated != 1) {
            throw new IllegalStateException("Daily doctor email claim is no longer owned by this attempt");
        }
    }

    public record DeliveryClaim(String leaseToken, int attemptNumber) {
    }
}

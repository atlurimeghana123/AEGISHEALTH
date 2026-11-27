package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.DailyDoctorEmailDelivery;
import org.aegishealth.backend.entity.DailyDoctorEmailSmtpStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface DailyDoctorEmailDeliveryRepository
        extends JpaRepository<DailyDoctorEmailDelivery, Long> {

    Optional<DailyDoctorEmailDelivery> findByHospitalIdAndDoctorIdAndAppointmentDate(
            String hospitalId,
            String doctorId,
            LocalDate appointmentDate
    );

    List<DailyDoctorEmailDelivery> findByAppointmentDateAndStatus(
            LocalDate appointmentDate,
            DailyDoctorEmailStatus status
    );

    List<DailyDoctorEmailDelivery> findByAppointmentDateAndStatusAndAttemptCountLessThan(
            LocalDate appointmentDate,
            DailyDoctorEmailStatus status,
            int maxAttempts
    );

    List<DailyDoctorEmailDelivery> findByAppointmentDateAndStatusIn(
            LocalDate appointmentDate,
            List<DailyDoctorEmailStatus> statuses
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :pending,
                d.failureReason = null,
                d.attemptCount = d.attemptCount + 1,
                d.lastAttemptAt = :now,
                d.leaseToken = :leaseToken,
                d.leaseExpiresAt = :leaseExpiresAt,
                d.recipientEmail = :recipientEmail,
                d.appointmentCount = :appointmentCount,
                d.smtpSubmissionStatus = :notAttempted,
                d.messageId = null,
                d.nextAttemptAt = null,
                d.updatedAt = :now
            where d.hospitalId = :hospitalId
              and d.doctorId = :doctorId
              and d.appointmentDate = :appointmentDate
              and d.status = :skipped
              and d.attemptCount < :maxAttempts
            """)
    int claimSkippedDelivery(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("skipped") DailyDoctorEmailStatus skipped,
            @Param("pending") DailyDoctorEmailStatus pending,
            @Param("notAttempted") DailyDoctorEmailSmtpStatus notAttempted,
            @Param("maxAttempts") int maxAttempts,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken,
            @Param("leaseExpiresAt") LocalDateTime leaseExpiresAt,
            @Param("recipientEmail") String recipientEmail,
            @Param("appointmentCount") int appointmentCount
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :skipped,
                d.failureReason = :failureReason,
                d.appointmentCount = :appointmentCount,
                d.recipientEmail = null,
                d.nextAttemptAt = null,
                d.updatedAt = :now
            where d.hospitalId = :hospitalId
              and d.doctorId = :doctorId
              and d.appointmentDate = :appointmentDate
              and (
                    d.status = :skipped
                    or (d.status = :failed and d.attemptCount < :maxAttempts)
              )
            """)
    int markDeliverySkipped(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("skipped") DailyDoctorEmailStatus skipped,
            @Param("failed") DailyDoctorEmailStatus failed,
            @Param("maxAttempts") int maxAttempts,
            @Param("failureReason") String failureReason,
            @Param("appointmentCount") int appointmentCount,
            @Param("now") LocalDateTime now
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :pending,
                d.failureReason = null,
                d.attemptCount = d.attemptCount + 1,
                d.lastAttemptAt = :now,
                d.leaseToken = :leaseToken,
                d.leaseExpiresAt = :leaseExpiresAt,
                d.recipientEmail = :recipientEmail,
                d.appointmentCount = :appointmentCount,
                d.smtpSubmissionStatus = :notAttempted,
                d.messageId = null,
                d.nextAttemptAt = null,
                d.updatedAt = :now
            where d.hospitalId = :hospitalId
              and d.doctorId = :doctorId
              and d.appointmentDate = :appointmentDate
              and d.status = :failed
              and d.attemptCount < :maxAttempts
              and (d.smtpSubmissionStatus is null or d.smtpSubmissionStatus <> :permanentFailure)
              and (d.nextAttemptAt is null or d.nextAttemptAt <= :now)
            """)
    int claimFailedDelivery(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("failed") DailyDoctorEmailStatus failed,
            @Param("pending") DailyDoctorEmailStatus pending,
            @Param("notAttempted") DailyDoctorEmailSmtpStatus notAttempted,
            @Param("permanentFailure") DailyDoctorEmailSmtpStatus permanentFailure,
            @Param("maxAttempts") int maxAttempts,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken,
            @Param("leaseExpiresAt") LocalDateTime leaseExpiresAt,
            @Param("recipientEmail") String recipientEmail,
            @Param("appointmentCount") int appointmentCount
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :pending,
                d.failureReason = null,
                d.attemptCount = d.attemptCount + 1,
                d.lastAttemptAt = :now,
                d.leaseToken = :leaseToken,
                d.leaseExpiresAt = :leaseExpiresAt,
                d.recipientEmail = :recipientEmail,
                d.appointmentCount = :appointmentCount,
                d.smtpSubmissionStatus = :notAttempted,
                d.messageId = null,
                d.nextAttemptAt = null,
                d.updatedAt = :now
            where d.hospitalId = :hospitalId
              and d.doctorId = :doctorId
              and d.appointmentDate = :appointmentDate
              and d.status = :pending
              and d.leaseExpiresAt <= :now
              and d.attemptCount < :maxAttempts
            """)
    int reclaimStalePendingDelivery(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("pending") DailyDoctorEmailStatus pending,
            @Param("notAttempted") DailyDoctorEmailSmtpStatus notAttempted,
            @Param("maxAttempts") int maxAttempts,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken,
            @Param("leaseExpiresAt") LocalDateTime leaseExpiresAt,
            @Param("recipientEmail") String recipientEmail,
            @Param("appointmentCount") int appointmentCount
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :status,
                d.failureReason = :failureReason,
                d.smtpSubmissionStatus = :smtpSubmissionStatus,
                d.messageId = :messageId,
                d.nextAttemptAt = :nextAttemptAt,
                d.leaseToken = null,
                d.leaseExpiresAt = null,
                d.updatedAt = :now
            where d.hospitalId = :hospitalId
              and d.doctorId = :doctorId
              and d.appointmentDate = :appointmentDate
              and d.leaseToken = :leaseToken
            """)
    int updateClaimedDelivery(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("status") DailyDoctorEmailStatus status,
            @Param("failureReason") String failureReason,
            @Param("smtpSubmissionStatus") DailyDoctorEmailSmtpStatus smtpSubmissionStatus,
            @Param("messageId") String messageId,
            @Param("nextAttemptAt") LocalDateTime nextAttemptAt,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :submitting,
                d.smtpSubmissionStatus = :smtpSubmitting,
                d.updatedAt = :now
            where d.hospitalId = :hospitalId
              and d.doctorId = :doctorId
              and d.appointmentDate = :appointmentDate
              and d.status = :pending
              and d.leaseToken = :leaseToken
            """)
    int markSubmitting(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("pending") DailyDoctorEmailStatus pending,
            @Param("submitting") DailyDoctorEmailStatus submitting,
            @Param("smtpSubmitting") DailyDoctorEmailSmtpStatus smtpSubmitting,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :unknown,
                d.smtpSubmissionStatus = :smtpUnknown,
                d.failureReason = :failureReason,
                d.leaseToken = null,
                d.leaseExpiresAt = null,
                d.updatedAt = :now
            where d.appointmentDate = :appointmentDate
              and d.status = :submitting
              and d.leaseExpiresAt <= :now
            """)
    int markExpiredSubmittingUnknown(
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("submitting") DailyDoctorEmailStatus submitting,
            @Param("unknown") DailyDoctorEmailStatus unknown,
            @Param("smtpUnknown") DailyDoctorEmailSmtpStatus smtpUnknown,
            @Param("failureReason") String failureReason,
            @Param("now") LocalDateTime now
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailDelivery d
            set d.status = :failed,
                d.smtpSubmissionStatus = :smtpFailed,
                d.failureReason = :failureReason,
                d.leaseToken = null,
                d.leaseExpiresAt = null,
                d.updatedAt = :now
            where d.appointmentDate = :appointmentDate
              and d.status = :pending
              and d.leaseExpiresAt <= :now
              and d.attemptCount >= :maxAttempts
            """)
    int failExpiredPendingAtAttemptLimit(
            @Param("appointmentDate") LocalDate appointmentDate,
            @Param("pending") DailyDoctorEmailStatus pending,
            @Param("failed") DailyDoctorEmailStatus failed,
            @Param("smtpFailed") DailyDoctorEmailSmtpStatus smtpFailed,
            @Param("failureReason") String failureReason,
            @Param("now") LocalDateTime now,
            @Param("maxAttempts") int maxAttempts
    );
}

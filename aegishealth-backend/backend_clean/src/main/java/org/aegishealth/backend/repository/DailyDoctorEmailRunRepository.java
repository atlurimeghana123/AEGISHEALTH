package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.DailyDoctorEmailRun;
import org.aegishealth.backend.entity.DailyDoctorEmailRunStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;

public interface DailyDoctorEmailRunRepository extends JpaRepository<DailyDoctorEmailRun, LocalDate> {

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailRun r
            set r.status = :running,
                r.executionSource = :source,
                r.startedAt = :now,
                r.completedAt = null,
                r.failureReason = null,
                r.leaseToken = :leaseToken,
                r.leaseExpiresAt = :leaseExpiresAt,
                r.updatedAt = :now
            where r.appointmentDate = :date
              and r.status <> :missed
              and (
                    r.leaseToken is null
                    or r.leaseExpiresAt is null
                    or r.leaseExpiresAt <= :now
              )
            """)
    int claimExpiredRun(
            @Param("date") LocalDate date,
            @Param("running") DailyDoctorEmailRunStatus running,
            @Param("missed") DailyDoctorEmailRunStatus missed,
            @Param("source") String source,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken,
            @Param("leaseExpiresAt") LocalDateTime leaseExpiresAt
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailRun r
            set r.leaseExpiresAt = :leaseExpiresAt,
                r.updatedAt = :now
            where r.appointmentDate = :date
              and r.status = :running
              and r.leaseToken = :leaseToken
              and r.leaseExpiresAt > :now
            """)
    int renewRunLease(
            @Param("date") LocalDate date,
            @Param("running") DailyDoctorEmailRunStatus running,
            @Param("leaseToken") String leaseToken,
            @Param("now") LocalDateTime now,
            @Param("leaseExpiresAt") LocalDateTime leaseExpiresAt
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Transactional
    @Query("""
            update DailyDoctorEmailRun r
            set r.status = :status,
                r.appointmentCount = :appointmentCount,
                r.doctorCount = :doctorCount,
                r.completedAt = :now,
                r.failureReason = :failureReason,
                r.leaseToken = null,
                r.leaseExpiresAt = null,
                r.updatedAt = :now
            where r.appointmentDate = :date
              and r.status = :running
              and r.leaseToken = :leaseToken
              and r.leaseExpiresAt > :now
            """)
    int completeClaimedRun(
            @Param("date") LocalDate date,
            @Param("running") DailyDoctorEmailRunStatus running,
            @Param("status") DailyDoctorEmailRunStatus status,
            @Param("appointmentCount") int appointmentCount,
            @Param("doctorCount") int doctorCount,
            @Param("failureReason") String failureReason,
            @Param("now") LocalDateTime now,
            @Param("leaseToken") String leaseToken
    );
}

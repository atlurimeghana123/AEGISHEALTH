package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.DailyDoctorEmailRun;
import org.aegishealth.backend.entity.DailyDoctorEmailRunStatus;
import org.aegishealth.backend.repository.DailyDoctorEmailRunRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

@Service
public class DailyDoctorEmailRunService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private final DailyDoctorEmailRunRepository runRepository;

    @Value("${aegis.daily-doctor-email.run-lease-duration-ms:900000}")
    private long leaseDurationMs;

    public DailyDoctorEmailRunService(DailyDoctorEmailRunRepository runRepository) {
        this.runRepository = runRepository;
    }

    public Optional<DailyDoctorEmailRun> find(LocalDate date) {
        return runRepository.findById(date);
    }

    public Optional<RunClaim> claim(LocalDate date, String source) {
        LocalDateTime now = LocalDateTime.now(IST);
        LocalDateTime leaseExpiresAt = now.plusNanos(leaseDurationMs * 1_000_000);
        String leaseToken = UUID.randomUUID().toString();
        Optional<DailyDoctorEmailRun> existing = runRepository.findById(date);

        if (existing.isEmpty()) {
            DailyDoctorEmailRun run = newRun(date, now);
            run.setStatus(DailyDoctorEmailRunStatus.RUNNING);
            run.setExecutionSource(source);
            run.setLeaseToken(leaseToken);
            run.setLeaseExpiresAt(leaseExpiresAt);
            try {
                runRepository.saveAndFlush(run);
                return Optional.of(new RunClaim(date, source, leaseToken));
            } catch (DataIntegrityViolationException concurrentCreate) {
                if (runRepository.findById(date).isEmpty()) {
                    throw concurrentCreate;
                }
            }
        }

        int claimed = runRepository.claimExpiredRun(
                date,
                DailyDoctorEmailRunStatus.RUNNING,
                DailyDoctorEmailRunStatus.MISSED,
                source,
                now,
                leaseToken,
                leaseExpiresAt
        );
        return claimed == 1
                ? Optional.of(new RunClaim(date, source, leaseToken))
                : Optional.empty();
    }

    public boolean renew(RunClaim claim) {
        LocalDateTime now = LocalDateTime.now(IST);
        return runRepository.renewRunLease(
                claim.appointmentDate(),
                DailyDoctorEmailRunStatus.RUNNING,
                claim.leaseToken(),
                now,
                now.plusNanos(leaseDurationMs * 1_000_000)
        ) == 1;
    }

    public boolean complete(
            RunClaim claim,
            DailyDoctorEmailRunStatus status,
            int appointmentCount,
            int doctorCount,
            String failureReason
    ) {
        return runRepository.completeClaimedRun(
                claim.appointmentDate(),
                DailyDoctorEmailRunStatus.RUNNING,
                status,
                appointmentCount,
                doctorCount,
                failureReason,
                LocalDateTime.now(IST),
                claim.leaseToken()
        ) == 1;
    }

    public void markMissed(LocalDate date) {
        LocalDateTime now = LocalDateTime.now(IST);
        DailyDoctorEmailRun missed = newRun(date, now);
        missed.setStatus(DailyDoctorEmailRunStatus.MISSED);
        missed.setExecutionSource("STARTUP_CHECK");
        missed.setCompletedAt(now);
        missed.setFailureReason("Scheduled execution was missed; outdated appointment summaries are not sent");
        try {
            runRepository.saveAndFlush(missed);
        } catch (DataIntegrityViolationException concurrentRecord) {
            if (runRepository.findById(date).isEmpty()) {
                throw concurrentRecord;
            }
        }
    }

    private DailyDoctorEmailRun newRun(LocalDate date, LocalDateTime now) {
        DailyDoctorEmailRun run = new DailyDoctorEmailRun();
        run.setAppointmentDate(date);
        run.setAppointmentCount(0);
        run.setDoctorCount(0);
        run.setStartedAt(now);
        run.setCreatedAt(now);
        run.setUpdatedAt(now);
        run.setExecutionSource("UNKNOWN");
        run.setStatus(DailyDoctorEmailRunStatus.RUNNING);
        return run;
    }

    public record RunClaim(LocalDate appointmentDate, String executionSource, String leaseToken) {
    }
}

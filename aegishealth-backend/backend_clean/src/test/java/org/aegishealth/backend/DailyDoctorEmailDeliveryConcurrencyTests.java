package org.aegishealth.backend;

import org.aegishealth.backend.entity.DailyDoctorEmailDelivery;
import org.aegishealth.backend.entity.DailyDoctorEmailSmtpStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailRun;
import org.aegishealth.backend.entity.DailyDoctorEmailRunStatus;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.repository.DailyDoctorEmailDeliveryRepository;
import org.aegishealth.backend.repository.DailyDoctorEmailRunRepository;
import org.aegishealth.backend.service.DailyDoctorEmailDeliveryService;
import org.aegishealth.backend.service.DailyDoctorEmailRunService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:daily-email-claims-testdb;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import({DailyDoctorEmailDeliveryService.class, DailyDoctorEmailRunService.class})
class DailyDoctorEmailDeliveryConcurrencyTests {

    @Autowired private DailyDoctorEmailDeliveryService deliveryService;
    @Autowired private DailyDoctorEmailDeliveryRepository deliveryRepository;
    @Autowired private DailyDoctorEmailRunRepository runRepository;
    @Autowired private DailyDoctorEmailRunService runService;
    @Autowired private TestEntityManager entityManager;

    @BeforeEach
    void configureBoundedTestRetries() {
        ReflectionTestUtils.setField(deliveryService, "maxAttempts", 3);
        ReflectionTestUtils.setField(deliveryService, "retryBackoffMs", 0L);
        ReflectionTestUtils.setField(runService, "leaseDurationMs", 900_000L);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void concurrentClaimsCreateOnlyOneDelivery() throws Exception {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-concurrent");
        profile.setDoctorName("Dr. Asha");
        LocalDate date = LocalDate.of(2026, 11, 2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = executor.submit(() -> {
                start.await();
                return deliveryService.claim(profile, date);
            });
            Future<Boolean> second = executor.submit(() -> {
                start.await();
                return deliveryService.claim(profile, date);
            });
            start.countDown();

            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
            assertEquals(
                    DailyDoctorEmailStatus.PENDING,
                    deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                            profile.getHospitalId(),
                            profile.getDoctorId(),
                            date
                    ).orElseThrow().getStatus()
            );
            deliveryService.markFailed(profile, date, "second attempt failed");
            org.junit.jupiter.api.Assertions.assertTrue(deliveryService.claim(profile, date));
            deliveryService.markFailed(profile, date, "third attempt failed");
            org.junit.jupiter.api.Assertions.assertTrue(deliveryService.claim(profile, date));
            deliveryService.markFailed(profile, date, "maximum attempt reached");
            org.junit.jupiter.api.Assertions.assertFalse(deliveryService.claim(profile, date));
            assertEquals(3, deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                    profile.getHospitalId(),
                    profile.getDoctorId(),
                    date
            ).orElseThrow().getAttemptCount());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void failedDeliveryCanBeReclaimedOnceForRetry() {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-retry");
        profile.setDoctorName("Dr. Asha");
        LocalDate date = LocalDate.of(2026, 11, 2);
        DailyDoctorEmailDelivery failed = new DailyDoctorEmailDelivery();
        failed.setHospitalId(profile.getHospitalId());
        failed.setDoctorId(profile.getDoctorId());
        failed.setAppointmentDate(date);
        failed.setStatus(DailyDoctorEmailStatus.FAILED);
        failed.setFailureReason("temporary failure");
        deliveryRepository.saveAndFlush(failed);

        org.junit.jupiter.api.Assertions.assertTrue(deliveryService.claim(profile, date));
        org.junit.jupiter.api.Assertions.assertFalse(deliveryService.claim(profile, date));
        entityManager.clear();
        assertEquals(
                DailyDoctorEmailStatus.PENDING,
                deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(),
                        profile.getDoctorId(),
                        date
                ).orElseThrow().getStatus()
        );
    }

    @Test
    void sentDeliveryIsNeverReclaimed() {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-sent");
        profile.setDoctorName("Dr. Asha");
        LocalDate date = LocalDate.of(2026, 11, 2);
        DailyDoctorEmailDelivery sent = new DailyDoctorEmailDelivery();
        sent.setHospitalId(profile.getHospitalId());
        sent.setDoctorId(profile.getDoctorId());
        sent.setAppointmentDate(date);
        sent.setStatus(DailyDoctorEmailStatus.SENT);
        sent.setAttemptCount(1);
        deliveryRepository.saveAndFlush(sent);

        org.junit.jupiter.api.Assertions.assertFalse(deliveryService.claim(profile, date));
        assertEquals(
                DailyDoctorEmailStatus.SENT,
                deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(),
                        profile.getDoctorId(),
                        date
                ).orElseThrow().getStatus()
        );
    }

    @Test
    void skippedDeliveryIsPersistedAndCanBeClaimedAfterTheProblemIsCorrected() {
        DoctorProfile profile = doctor("doctor-skipped");
        LocalDate date = LocalDate.of(2026, 11, 4);
        deliveryService.recordSkipped(profile, date, 2, "MISSING_OR_INVALID_RECIPIENT_EMAIL");

        DailyDoctorEmailDelivery skipped = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(profile.getHospitalId(), profile.getDoctorId(), date)
                .orElseThrow();
        assertEquals(DailyDoctorEmailStatus.SKIPPED, skipped.getStatus());
        assertEquals("MISSING_OR_INVALID_RECIPIENT_EMAIL", skipped.getFailureReason());
        assertEquals(2, skipped.getAppointmentCount());
        assertEquals(0, skipped.getAttemptCount());
        assertNull(skipped.getRecipientEmail());

        DailyDoctorEmailDeliveryService.DeliveryClaim claim = deliveryService
                .claimAttempt(profile, date, profile.getEmail(), 2)
                .orElseThrow();
        assertEquals(1, claim.attemptNumber());
        assertEquals(
                DailyDoctorEmailStatus.PENDING,
                deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(), profile.getDoctorId(), date
                ).orElseThrow().getStatus()
        );
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void twoIndependentServiceInstancesCannotClaimTheSameDoctorDate() throws Exception {
        DoctorProfile profile = doctor("doctor-two-instances");
        LocalDate date = LocalDate.of(2026, 11, 4);
        DailyDoctorEmailDeliveryService secondInstance =
                new DailyDoctorEmailDeliveryService(deliveryRepository);
        ReflectionTestUtils.setField(secondInstance, "maxAttempts", 3);
        ReflectionTestUtils.setField(secondInstance, "retryBackoffMs", 0L);
        ReflectionTestUtils.setField(secondInstance, "leaseDurationMs", 900_000L);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = executor.submit(() -> {
                start.await();
                return deliveryService.claimAttempt(profile, date, profile.getEmail(), 1).isPresent();
            });
            Future<Boolean> second = executor.submit(() -> {
                start.await();
                return secondInstance.claimAttempt(profile, date, profile.getEmail(), 1).isPresent();
            });
            start.countDown();
            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
            DailyDoctorEmailDelivery delivery = deliveryRepository
                    .findByHospitalIdAndDoctorIdAndAppointmentDate(
                            profile.getHospitalId(), profile.getDoctorId(), date
                    )
                    .orElseThrow();
            assertEquals(1, delivery.getAttemptCount());
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void concurrentWindowTriggersClaimASkippedDoctorOnlyOnce() throws Exception {
        DoctorProfile profile = doctor("doctor-skipped-concurrent");
        LocalDate date = LocalDate.of(2026, 11, 4);
        deliveryService.recordSkipped(profile, date, 1, "NO_ELIGIBLE_APPOINTMENTS");
        DailyDoctorEmailDeliveryService secondInstance =
                new DailyDoctorEmailDeliveryService(deliveryRepository);
        ReflectionTestUtils.setField(secondInstance, "maxAttempts", 3);
        ReflectionTestUtils.setField(secondInstance, "retryBackoffMs", 0L);
        ReflectionTestUtils.setField(secondInstance, "leaseDurationMs", 900_000L);

        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = executor.submit(() -> {
                start.await();
                return deliveryService.claimAttempt(profile, date, profile.getEmail(), 1).isPresent();
            });
            Future<Boolean> second = executor.submit(() -> {
                start.await();
                return secondInstance.claimAttempt(profile, date, profile.getEmail(), 1).isPresent();
            });
            start.countDown();

            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
            assertEquals(
                    1,
                    deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                            profile.getHospitalId(), profile.getDoctorId(), date
                    ).orElseThrow().getAttemptCount()
            );
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void failedDeliveryIsRetryableOnlyUntilThreeTotalAttempts() {
        DoctorProfile profile = doctor("doctor-three-attempts");
        LocalDate date = LocalDate.of(2026, 11, 4);

        DailyDoctorEmailDeliveryService.DeliveryClaim attemptOne = deliveryService
                .claimAttempt(profile, date, profile.getEmail(), 1)
                .orElseThrow();
        deliveryService.markFailed(profile, date, attemptOne.leaseToken(), "transient failure one", false);

        DailyDoctorEmailDeliveryService.DeliveryClaim attemptTwo = deliveryService
                .claimAttempt(profile, date, profile.getEmail(), 1)
                .orElseThrow();
        deliveryService.markFailed(profile, date, attemptTwo.leaseToken(), "transient failure two", false);

        DailyDoctorEmailDeliveryService.DeliveryClaim attemptThree = deliveryService
                .claimAttempt(profile, date, profile.getEmail(), 1)
                .orElseThrow();
        deliveryService.markFailed(profile, date, attemptThree.leaseToken(), "transient failure three", false);

        assertTrue(deliveryService.claimAttempt(profile, date, profile.getEmail(), 1).isEmpty());
        DailyDoctorEmailDelivery delivery = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(profile.getHospitalId(), profile.getDoctorId(), date)
                .orElseThrow();
        assertEquals(3, delivery.getAttemptCount());
        assertEquals(DailyDoctorEmailStatus.FAILED, delivery.getStatus());
        assertEquals("transient failure three", delivery.getFailureReason());
    }

    @Test
    void stalePreSmtpPendingClaimCanBeReclaimedWithANewLease() {
        DoctorProfile profile = doctor("doctor-stale-pending");
        LocalDate date = LocalDate.of(2026, 11, 4);
        DailyDoctorEmailDeliveryService.DeliveryClaim firstClaim = deliveryService
                .claimAttempt(profile, date, "test@example.test", 2)
                .orElseThrow();
        DailyDoctorEmailDelivery delivery = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(profile.getHospitalId(), profile.getDoctorId(), date)
                .orElseThrow();
        delivery.setLeaseExpiresAt(java.time.LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")).minusSeconds(1));
        deliveryRepository.saveAndFlush(delivery);

        DailyDoctorEmailDeliveryService.DeliveryClaim recoveredClaim = deliveryService
                .claimAttempt(profile, date, "test@example.test", 2)
                .orElseThrow();

        assertNotEquals(firstClaim.leaseToken(), recoveredClaim.leaseToken());
        assertEquals(2, recoveredClaim.attemptNumber());
        assertEquals(
                recoveredClaim.leaseToken(),
                deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(), profile.getDoctorId(), date
                ).orElseThrow().getLeaseToken()
        );
    }

    @Test
    void expiredSmtpSubmissionIsMarkedUnknownAndIsNotAutomaticallyRetried() {
        DoctorProfile profile = doctor("doctor-ambiguous");
        LocalDate date = LocalDate.of(2026, 11, 4);
        DailyDoctorEmailDeliveryService.DeliveryClaim claim = deliveryService
                .claimAttempt(profile, date, "test@example.test", 1)
                .orElseThrow();
        org.junit.jupiter.api.Assertions.assertTrue(deliveryService.markSubmitting(profile, date, claim.leaseToken()));

        DailyDoctorEmailDelivery delivery = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(profile.getHospitalId(), profile.getDoctorId(), date)
                .orElseThrow();
        delivery.setLeaseExpiresAt(java.time.LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")).minusSeconds(1));
        deliveryRepository.saveAndFlush(delivery);

        assertEquals(1, deliveryService.recoverStaleClaims(date));
        entityManager.clear();
        assertEquals(
                DailyDoctorEmailStatus.UNKNOWN,
                deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(), profile.getDoctorId(), date
                ).orElseThrow().getStatus()
        );
        assertTrue(deliveryService.claimAttempt(profile, date, "test@example.test", 1).isEmpty());
    }

    @Test
    void permanentSmtpFailureIsNotRetried() {
        DoctorProfile profile = doctor("doctor-permanent");
        LocalDate date = LocalDate.of(2026, 11, 4);
        DailyDoctorEmailDeliveryService.DeliveryClaim claim = deliveryService
                .claimAttempt(profile, date, "test@example.test", 1)
                .orElseThrow();
        deliveryService.markFailed(profile, date, claim.leaseToken(), "invalid recipient", true);

        assertTrue(deliveryService.claimAttempt(profile, date, "test@example.test", 1).isEmpty());
        DailyDoctorEmailDelivery record = deliveryRepository
                .findByHospitalIdAndDoctorIdAndAppointmentDate(profile.getHospitalId(), profile.getDoctorId(), date)
                .orElseThrow();
        assertEquals(DailyDoctorEmailSmtpStatus.PERMANENT_FAILURE, record.getSmtpSubmissionStatus());
        assertEquals("invalid recipient", record.getFailureReason());
        assertEquals(1, record.getAttemptCount());
    }

    @Test
    void runStatusPersistsCompletedAndMissedDates() {
        LocalDate completedDate = LocalDate.of(2026, 11, 4);
        DailyDoctorEmailRunService.RunClaim claim = runService.claim(completedDate, "CRON").orElseThrow();
        assertTrue(runService.complete(claim, DailyDoctorEmailRunStatus.COMPLETED, 2, 1, null));
        runService.markMissed(completedDate.minusDays(1));

        DailyDoctorEmailRun completed = runRepository.findById(completedDate).orElseThrow();
        DailyDoctorEmailRun missed = runRepository.findById(completedDate.minusDays(1)).orElseThrow();
        assertEquals(DailyDoctorEmailRunStatus.COMPLETED, completed.getStatus());
        assertEquals(2, completed.getAppointmentCount());
        assertEquals(1, completed.getDoctorCount());
        assertEquals(DailyDoctorEmailRunStatus.MISSED, missed.getStatus());
        assertTrue(missed.getFailureReason().contains("outdated"));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void concurrentInstancesCanClaimTheSameDailyRunOnlyOnce() throws Exception {
        DailyDoctorEmailRunService secondInstance = new DailyDoctorEmailRunService(runRepository);
        ReflectionTestUtils.setField(secondInstance, "leaseDurationMs", 900_000L);
        LocalDate date = LocalDate.of(2026, 11, 5);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = executor.submit(() -> {
                start.await();
                return runService.claim(date, "CRON").isPresent();
            });
            Future<Boolean> second = executor.submit(() -> {
                start.await();
                return secondInstance.claim(date, "CRON").isPresent();
            });
            start.countDown();

            assertEquals(1, (first.get() ? 1 : 0) + (second.get() ? 1 : 0));
            DailyDoctorEmailRun run = runRepository.findById(date).orElseThrow();
            assertEquals(DailyDoctorEmailRunStatus.RUNNING, run.getStatus());
            assertTrue(run.getLeaseToken() != null);
            assertTrue(run.getLeaseExpiresAt() != null);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void activeRunLeaseBlocksASecondInstance() {
        DailyDoctorEmailRunService secondInstance = new DailyDoctorEmailRunService(runRepository);
        ReflectionTestUtils.setField(secondInstance, "leaseDurationMs", 900_000L);
        LocalDate date = LocalDate.of(2026, 11, 6);

        assertTrue(runService.claim(date, "CRON").isPresent());
        assertTrue(secondInstance.claim(date, "CRON").isEmpty());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void expiredRunLeaseCanBeReclaimedAndOldOwnerCannotUpdateIt() {
        DailyDoctorEmailRunService secondInstance = new DailyDoctorEmailRunService(runRepository);
        ReflectionTestUtils.setField(secondInstance, "leaseDurationMs", 900_000L);
        LocalDate date = LocalDate.of(2026, 11, 7);
        DailyDoctorEmailRunService.RunClaim oldOwner = runService.claim(date, "CRON").orElseThrow();

        DailyDoctorEmailRun run = runRepository.findById(date).orElseThrow();
        run.setLeaseExpiresAt(java.time.LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")).minusSeconds(1));
        runRepository.saveAndFlush(run);

        DailyDoctorEmailRunService.RunClaim newOwner = secondInstance.claim(date, "STARTUP_CATCH_UP")
                .orElseThrow();
        assertNotEquals(oldOwner.leaseToken(), newOwner.leaseToken());
        assertFalse(runService.complete(oldOwner, DailyDoctorEmailRunStatus.COMPLETED, 1, 1, null));
        assertTrue(secondInstance.complete(newOwner, DailyDoctorEmailRunStatus.PARTIAL, 1, 1, "unresolved"));

        DailyDoctorEmailRun stored = runRepository.findById(date).orElseThrow();
        assertEquals(DailyDoctorEmailRunStatus.PARTIAL, stored.getStatus());
        assertEquals(1, stored.getAppointmentCount());
        assertNull(stored.getLeaseToken());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void reclaimingRunWithSentDeliveryDoesNotMakeSentDeliveryClaimableAgain() {
        DoctorProfile profile = doctor("doctor-sent-on-resume");
        LocalDate date = LocalDate.of(2026, 11, 8);
        DailyDoctorEmailDelivery sent = new DailyDoctorEmailDelivery();
        sent.setHospitalId(profile.getHospitalId());
        sent.setDoctorId(profile.getDoctorId());
        sent.setAppointmentDate(date);
        sent.setStatus(DailyDoctorEmailStatus.SENT);
        sent.setAttemptCount(1);
        sent.setSmtpSubmissionStatus(DailyDoctorEmailSmtpStatus.ACCEPTED);
        deliveryRepository.saveAndFlush(sent);

        DailyDoctorEmailRunService.RunClaim oldOwner = runService.claim(date, "CRON").orElseThrow();
        DailyDoctorEmailRun run = runRepository.findById(date).orElseThrow();
        run.setLeaseExpiresAt(java.time.LocalDateTime.now(java.time.ZoneId.of("Asia/Kolkata")).minusSeconds(1));
        runRepository.saveAndFlush(run);
        DailyDoctorEmailRunService.RunClaim recoveredOwner = runService.claim(date, "STARTUP_CATCH_UP")
                .orElseThrow();

        assertNotEquals(oldOwner.leaseToken(), recoveredOwner.leaseToken());
        assertTrue(deliveryService.claimAttempt(profile, date, profile.getEmail(), 1).isEmpty());
        assertEquals(
                DailyDoctorEmailStatus.SENT,
                deliveryRepository.findByHospitalIdAndDoctorIdAndAppointmentDate(
                        profile.getHospitalId(), profile.getDoctorId(), date
                ).orElseThrow().getStatus()
        );
    }

    private DoctorProfile doctor(String doctorId) {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId(doctorId);
        profile.setDoctorName("Dr. Synthetic");
        profile.setEmail("test@example.test");
        return profile;
    }
}

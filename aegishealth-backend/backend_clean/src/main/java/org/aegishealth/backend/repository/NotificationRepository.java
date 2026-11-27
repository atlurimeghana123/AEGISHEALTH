package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.Notification;
import org.aegishealth.backend.entity.NotificationStatus;
import org.aegishealth.backend.entity.NotificationChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByAppointmentIdOrderByCreatedAtDesc(Long appointmentId);

    boolean existsByIdempotencyKey(String idempotencyKey);

    Optional<Notification> findByProviderSid(String providerSid);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select n from Notification n where n.id = :id")
    Optional<Notification> findByIdForUpdate(@Param("id") Long id);

    List<Notification> findTop100ByStatusOrderByCreatedAtAsc(
            NotificationStatus status
    );

    List<Notification> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    List<Notification> findTop100ByStatusInAndAttemptCountLessThanAndLastAttemptAtBeforeOrderByLastAttemptAtAsc(
            List<NotificationStatus> statuses,
            int attemptCount,
            java.time.LocalDateTime lastAttemptBefore
    );
}

package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.DoctorUnavailabilityEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DoctorUnavailabilityEventRepository
        extends JpaRepository<DoctorUnavailabilityEvent, Long> {
}

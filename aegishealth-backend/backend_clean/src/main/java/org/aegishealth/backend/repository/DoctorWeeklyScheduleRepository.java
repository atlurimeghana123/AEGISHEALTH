package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.DoctorWeeklySchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DoctorWeeklyScheduleRepository extends JpaRepository<DoctorWeeklySchedule, Long> {

    Optional<DoctorWeeklySchedule> findByHospitalIdAndDoctorId(
            String hospitalId,
            String doctorId
    );
}

package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.DoctorProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;

public interface DoctorProfileRepository extends JpaRepository<DoctorProfile, Long> {

    Optional<DoctorProfile> findByHospitalIdAndDoctorId(String hospitalId, String doctorId);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    List<DoctorProfile> findByHospitalId(String hospitalId);

    List<DoctorProfile> findByHospitalIdAndDoctorNameIgnoreCase(String hospitalId, String doctorName);

}

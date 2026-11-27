package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {

    List<Prescription> findByPatientIdOrderByCreatedAtDesc(Long patientId);

    List<Prescription> findByHospitalIdOrderByCreatedAtDesc(String hospitalId);

    Optional<Prescription> findByAppointmentId(Long appointmentId);
}

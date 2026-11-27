package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    Optional<Patient> findByUserEmailIgnoreCase(String email);

    // Appointment.patientId actually stores the app_users.id (see AppointmentService),
    // so this is how notification sending looks up the patient's phone number.
    Optional<Patient> findByUserId(Long userId);
}

package org.aegishealth.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A prescription a hospital/doctor issues after seeing a patient for
 * a given appointment: diagnosis, medications, free-form instructions,
 * and an optional recommended next-checkup date.
 *
 * Stored in MySQL table: prescriptions
 */
@Entity
@Table(name = "prescriptions")
public class Prescription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "appointment_id", nullable = false)
    private Long appointmentId;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(name = "hospital_id", nullable = false, length = 50)
    private String hospitalId;

    @Column(name = "doctor_name", nullable = false, length = 150)
    private String doctorName;

    @Column(nullable = false, length = 1000)
    private String diagnosis;

    // Free-form text, one medication per line (name, dosage, frequency, duration)
    @Column(nullable = false, length = 2000)
    private String medications;

    @Column(length = 2000)
    private String instructions;

    @Column(name = "next_checkup_date")
    private LocalDate nextCheckupDate;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Prescription() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }

    public Long getPatientId() { return patientId; }
    public void setPatientId(Long patientId) { this.patientId = patientId; }

    public String getHospitalId() { return hospitalId; }
    public void setHospitalId(String hospitalId) { this.hospitalId = hospitalId; }

    public String getDoctorName() { return doctorName; }
    public void setDoctorName(String doctorName) { this.doctorName = doctorName; }

    public String getDiagnosis() { return diagnosis; }
    public void setDiagnosis(String diagnosis) { this.diagnosis = diagnosis; }

    public String getMedications() { return medications; }
    public void setMedications(String medications) { this.medications = medications; }

    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }

    public LocalDate getNextCheckupDate() { return nextCheckupDate; }
    public void setNextCheckupDate(LocalDate nextCheckupDate) { this.nextCheckupDate = nextCheckupDate; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.Prescription;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.repository.PrescriptionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class PrescriptionService {

    private final PrescriptionRepository prescriptionRepository;
    private final AppointmentService appointmentService;
    private final NotificationService notificationService;

    public PrescriptionService(
            PrescriptionRepository prescriptionRepository,
            AppointmentService appointmentService,
            NotificationService notificationService
    ) {
        this.prescriptionRepository = prescriptionRepository;
        this.appointmentService = appointmentService;
        this.notificationService = notificationService;
    }

    /**
     * Issues a prescription for a given appointment. Only the hospital
     * that owns the appointment may do this (enforced in the controller,
     * which checks the caller's associatedHospitalId before calling this).
     * Immediately emails the patient a copy, including the next checkup
     * date if one was given.
     */
    @Transactional
    public Prescription createPrescription(
            Long appointmentId,
            String diagnosis,
            String medications,
            String instructions,
            LocalDate nextCheckupDate
    ) {
        if (diagnosis == null || diagnosis.isBlank()) {
            throw new BadRequestException("Diagnosis is required");
        }
        if (medications == null || medications.isBlank()) {
            throw new BadRequestException("At least one medication is required");
        }

        Appointment appointment = appointmentService.getAppointment(appointmentId);

        Prescription prescription = new Prescription();
        prescription.setAppointmentId(appointment.getId());
        prescription.setPatientId(appointment.getPatientId());
        prescription.setHospitalId(appointment.getHospitalId());
        prescription.setDoctorName(appointment.getDoctorName());
        prescription.setDiagnosis(diagnosis.trim());
        prescription.setMedications(medications.trim());
        prescription.setInstructions(instructions == null ? null : instructions.trim());
        prescription.setNextCheckupDate(nextCheckupDate);

        Prescription saved = prescriptionRepository.save(prescription);

        notificationService.notifyPrescriptionIssued(appointment, saved);

        return saved;
    }

    public List<Prescription> getPatientPrescriptions(Long patientId) {
        return prescriptionRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    public List<Prescription> getHospitalPrescriptions(String hospitalId) {
        return prescriptionRepository.findByHospitalIdOrderByCreatedAtDesc(hospitalId);
    }

    public Prescription getByAppointmentId(Long appointmentId) {
        return prescriptionRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new BadRequestException("No prescription found for this appointment"));
    }

    public boolean existsForAppointment(Long appointmentId) {
        return prescriptionRepository.findByAppointmentId(appointmentId).isPresent();
    }
}

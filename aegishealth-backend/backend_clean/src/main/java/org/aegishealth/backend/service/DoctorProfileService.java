package org.aegishealth.backend.service;

import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class DoctorProfileService {

    private final DoctorProfileRepository doctorProfileRepository;

    public DoctorProfileService(DoctorProfileRepository doctorProfileRepository) {
        this.doctorProfileRepository = doctorProfileRepository;
    }

    @Transactional
    public DoctorProfile updateEmail(String hospitalId, String doctorId, String email) {
        if (hospitalId == null || hospitalId.isBlank()
                || doctorId == null || doctorId.isBlank() || doctorId.length() > 100) {
            throw new BadRequestException("A valid hospital and doctor ID are required");
        }
        DoctorProfile profile = doctorProfileRepository
                .findByHospitalIdAndDoctorId(hospitalId, doctorId)
                .orElseThrow(() -> new BadRequestException("Doctor profile not found"));
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        if (doctorProfileRepository.existsByEmailIgnoreCaseAndIdNot(normalizedEmail, profile.getId())) {
            throw new BadRequestException("This email address is already assigned to another doctor");
        }
        profile.setEmail(normalizedEmail);
        return doctorProfileRepository.save(profile);
    }

    @Transactional(readOnly = true)
    public DoctorProfile getDoctorEmail(String hospitalId, String doctorId) {
        if (hospitalId == null || hospitalId.isBlank()
                || doctorId == null || doctorId.isBlank() || doctorId.length() > 100) {
            throw new BadRequestException("A valid hospital and doctor ID are required");
        }
        return doctorProfileRepository
                .findByHospitalIdAndDoctorId(hospitalId, doctorId)
                .orElseThrow(() -> new BadRequestException("Doctor profile not found"));
    }
}

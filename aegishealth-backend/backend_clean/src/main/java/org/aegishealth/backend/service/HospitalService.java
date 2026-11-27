package org.aegishealth.backend.service;

import org.aegishealth.backend.dto.HospitalCredentialResponse;
import org.aegishealth.backend.dto.HospitalRegistrationRequest;
import org.aegishealth.backend.dto.HospitalResponse;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class HospitalService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final HospitalRepository hospitalRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public HospitalService(
            HospitalRepository hospitalRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.hospitalRepository = hospitalRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<HospitalResponse> getApprovedHospitals() {
        return hospitalRepository.findAll().stream()
                .filter(hospital -> "APPROVED".equalsIgnoreCase(hospital.getStatus()))
                .map(hospital -> toResponse(hospital, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public HospitalResponse getHospital(String hospitalId) {
        Hospital hospital = hospitalRepository.findById(hospitalId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Hospital not found."
                ));
        return toResponse(hospital, true);
    }

    @Transactional(readOnly = true)
    public List<HospitalResponse> getAllHospitals() {
        return hospitalRepository.findAll().stream()
                .map(hospital -> toResponse(hospital, true))
                .toList();
    }

    @Transactional
    public HospitalResponse registerHospital(HospitalRegistrationRequest request) {
        String loginEmail = request.loginEmail().trim().toLowerCase(Locale.ROOT);
        String hospitalCode = request.hospitalCode().trim().toUpperCase(Locale.ROOT);

        if (userRepository.findByEmailIgnoreCase(loginEmail).isPresent()) {
            throw new BadRequestException("A user already exists with this login email.");
        }
        boolean hospitalCodeExists = hospitalRepository.findAll().stream()
                .anyMatch(hospital -> hospitalCode.equalsIgnoreCase(hospital.getHospitalCode()));
        if (hospitalCodeExists) {
            throw new BadRequestException("A hospital already exists with this hospital code.");
        }

        String hospitalId = "hosp_" + UUID.randomUUID().toString().replace("-", "");
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String bootstrapPassword = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        User user = new User(
                loginEmail,
                passwordEncoder.encode(bootstrapPassword),
                request.name().trim() + " Admin",
                Role.HOSPITAL,
                hospitalId,
                null
        );
        user.setActive(false);
        user.setCredentialSetupRequired(true);
        user = userRepository.save(user);

        String specialties = String.join(",", request.specialties().stream()
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .toList());
        if (specialties.isBlank()) {
            throw new BadRequestException("At least one hospital specialty is required.");
        }

        Hospital hospital = new Hospital(
                hospitalId,
                user,
                hospitalCode,
                request.name().trim(),
                request.tagline() == null ? "" : request.tagline().trim(),
                request.address().trim(),
                request.latitude(),
                request.longitude(),
                "PENDING",
                request.tier().trim(),
                request.contactPhone().trim(),
                request.email() == null || request.email().isBlank()
                        ? loginEmail
                        : request.email().trim().toLowerCase(Locale.ROOT),
                specialties
        );
        return toResponse(hospitalRepository.save(hospital), true);
    }

    @Transactional
    public HospitalResponse updateApprovalStatus(String hospitalId, String requestedStatus) {
        String status = requestedStatus == null ? "" : requestedStatus.trim().toUpperCase();
        if (!"APPROVED".equals(status) && !"REJECTED".equals(status)) {
            throw new BadRequestException("Hospital status must be APPROVED or REJECTED.");
        }

        Hospital hospital = hospitalRepository.findByIdForUpdate(hospitalId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Hospital not found."
                ));
        hospital.setStatus(status);
        return toResponse(hospitalRepository.save(hospital), true);
    }

    @Transactional
    public HospitalCredentialResponse provisionCredentials(String hospitalId) {
        Hospital hospital = hospitalRepository.findByIdForUpdate(hospitalId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Hospital not found."
                ));

        if ("REJECTED".equalsIgnoreCase(hospital.getStatus())) {
            throw new BadRequestException("Credentials cannot be provisioned for a rejected hospital.");
        }

        User user = hospital.getUser();
        if (user == null
                || user.getRole() != Role.HOSPITAL
                || !hospitalId.equals(user.getAssociatedHospitalId())) {
            throw new BadRequestException("Hospital login identity is missing or inconsistent.");
        }
        if (!user.isCredentialSetupRequired()) {
            throw new BadRequestException("This hospital account is not eligible for initial credential provisioning.");
        }

        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String temporaryPassword = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        user.setPassword(passwordEncoder.encode(temporaryPassword));
        user.setActive(true);
        user.setCredentialSetupRequired(false);
        userRepository.save(user);

        return new HospitalCredentialResponse(
                hospitalId,
                user.getEmail(),
                temporaryPassword
        );
    }

    private HospitalResponse toResponse(Hospital hospital, boolean includeLoginEmail) {
        User user = hospital.getUser();
        String[] specialties = hospital.getSpecialties() == null
                || hospital.getSpecialties().isBlank()
                ? new String[0]
                : hospital.getSpecialties().split("\\s*,\\s*");

        return new HospitalResponse(
                hospital.getId(),
                user == null || user.getId() == null ? null : String.valueOf(user.getId()),
                hospital.getHospitalCode(),
                hospital.getName(),
                hospital.getTagline(),
                hospital.getAddress(),
                new HospitalResponse.Coordinates(hospital.getLatitude(), hospital.getLongitude()),
                hospital.getStatus(),
                hospital.getTier(),
                hospital.getContactPhone(),
                hospital.getContactPhone(),
                hospital.getEmail(),
                includeLoginEmail && user != null ? user.getEmail() : null,
                user != null && user.isActive(),
                specialties,
                ""
        );
    }
}

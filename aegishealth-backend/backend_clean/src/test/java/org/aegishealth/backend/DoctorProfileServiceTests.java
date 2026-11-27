package org.aegishealth.backend;

import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.exception.BadRequestException;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.service.DoctorProfileService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DoctorProfileServiceTests {

    @Mock private DoctorProfileRepository doctorProfileRepository;

    @Test
    void updatesOnlyTheRequestedHospitalDoctorAndRejectsSharedEmail() {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-1");
        profile.setDoctorName("Dr. Asha");
        profile.setEmail("old@example.org");
        org.springframework.test.util.ReflectionTestUtils.setField(profile, "id", 7L);
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doctor-1"))
                .thenReturn(Optional.of(profile));
        when(doctorProfileRepository.existsByEmailIgnoreCaseAndIdNot("new@example.org", 7L))
                .thenReturn(false);
        when(doctorProfileRepository.save(profile)).thenReturn(profile);

        DoctorProfile updated = new DoctorProfileService(doctorProfileRepository)
                .updateEmail("hospital-1", "doctor-1", " new@example.org ");

        assertEquals("new@example.org", updated.getEmail());
        verify(doctorProfileRepository).save(profile);
    }

    @Test
    void rejectsEmailAlreadyAssignedToAnotherDoctor() {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-1");
        org.springframework.test.util.ReflectionTestUtils.setField(profile, "id", 7L);
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doctor-1"))
                .thenReturn(Optional.of(profile));
        when(doctorProfileRepository.existsByEmailIgnoreCaseAndIdNot("shared@example.org", 7L))
                .thenReturn(true);

        assertThrows(BadRequestException.class, () ->
                new DoctorProfileService(doctorProfileRepository)
                        .updateEmail("hospital-1", "doctor-1", "shared@example.org"));
    }

    @Test
    void rejectsInvalidDoctorIdentity() {
        DoctorProfileService service = new DoctorProfileService(doctorProfileRepository);

        assertThrows(BadRequestException.class, () ->
                service.updateEmail("hospital-1", " ", "doctor@example.org"));
    }

    @Test
    void retrievesSavedEmailForHospitalDoctor() {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-1");
        profile.setDoctorName("Dr. Asha");
        profile.setEmail("asha@example.org");
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doctor-1"))
                .thenReturn(Optional.of(profile));

        DoctorProfile retrieved = new DoctorProfileService(doctorProfileRepository)
                .getDoctorEmail("hospital-1", "doctor-1");

        assertEquals("asha@example.org", retrieved.getEmail());
        verify(doctorProfileRepository).findByHospitalIdAndDoctorId("hospital-1", "doctor-1");
    }

    @Test
    void retrievesDoctorWithoutConfiguredEmailAsNull() {
        DoctorProfile profile = new DoctorProfile();
        profile.setHospitalId("hospital-1");
        profile.setDoctorId("doctor-1");
        profile.setEmail(null);
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doctor-1"))
                .thenReturn(Optional.of(profile));

        DoctorProfile retrieved = new DoctorProfileService(doctorProfileRepository)
                .getDoctorEmail("hospital-1", "doctor-1");

        assertEquals(null, retrieved.getEmail());
    }

    @Test
    void rejectsUnknownOrOtherHospitalDoctorWithoutExposingEmail() {
        when(doctorProfileRepository.findByHospitalIdAndDoctorId("hospital-1", "doctor-2"))
                .thenReturn(Optional.empty());

        assertThrows(BadRequestException.class, () ->
                new DoctorProfileService(doctorProfileRepository)
                        .getDoctorEmail("hospital-1", "doctor-2"));
    }
}

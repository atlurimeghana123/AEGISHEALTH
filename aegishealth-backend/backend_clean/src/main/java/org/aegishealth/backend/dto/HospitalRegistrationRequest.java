package org.aegishealth.backend.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record HospitalRegistrationRequest(
        @NotBlank @Email @Size(max = 100) String loginEmail,
        @NotBlank @Size(max = 50) String hospitalCode,
        @NotBlank @Size(max = 200) String name,
        @Size(max = 255) String tagline,
        @NotBlank @Size(max = 255) String address,
        @NotNull @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
        @NotNull @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude,
        @NotBlank @Size(max = 100) String tier,
        @NotBlank @Size(max = 50) String contactPhone,
        @Email @Size(max = 100) String email,
        @NotEmpty List<@NotBlank @Size(max = 80) String> specialties) {
}

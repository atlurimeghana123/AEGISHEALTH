package org.aegishealth.backend.dto;

public record HospitalCredentialResponse(
        String hospitalId,
        String email,
        String temporaryPassword) {
}

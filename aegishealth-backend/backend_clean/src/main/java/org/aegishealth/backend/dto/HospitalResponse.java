package org.aegishealth.backend.dto;

public record HospitalResponse(
        String id,
        String userId,
        String hospitalCode,
        String name,
        String tagline,
        String address,
        Coordinates coordinates,
        String status,
        String tier,
        String contactPhone,
        String phone,
        String email,
        String loginEmail,
        boolean loginEnabled,
        String[] specialties,
        String registeredDate) {

    public record Coordinates(Double lat, Double lng) {
    }
}

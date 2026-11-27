package org.aegishealth.backend.dto;

import org.aegishealth.backend.entity.Patient;

import java.time.LocalDateTime;

public record CommunicationPreferencesResponse(
        boolean appointmentSmsConsent,
        boolean appointmentVoiceConsent,
        boolean appointmentWhatsAppConsent,
        boolean hospitalAnnouncementConsent,
        LocalDateTime appointmentSmsConsentUpdatedAt,
        LocalDateTime appointmentVoiceConsentUpdatedAt,
        LocalDateTime appointmentWhatsAppConsentUpdatedAt,
        LocalDateTime hospitalAnnouncementConsentUpdatedAt
) {
    public static CommunicationPreferencesResponse from(Patient patient) {
        return new CommunicationPreferencesResponse(
                patient.isAppointmentSmsConsent(),
                patient.isAppointmentVoiceConsent(),
                patient.isAppointmentWhatsAppConsent(),
                patient.isHospitalAnnouncementConsent(),
                patient.getAppointmentSmsConsentUpdatedAt(),
                patient.getAppointmentVoiceConsentUpdatedAt(),
                patient.getAppointmentWhatsAppConsentUpdatedAt(),
                patient.getHospitalAnnouncementConsentUpdatedAt()
        );
    }
}

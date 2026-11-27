package org.aegishealth.backend.dto;

import jakarta.validation.constraints.NotNull;

public record CommunicationPreferencesRequest(
        @NotNull Boolean appointmentSmsConsent,
        @NotNull Boolean appointmentVoiceConsent,
        @NotNull Boolean appointmentWhatsAppConsent,
        @NotNull Boolean hospitalAnnouncementConsent
) {
}

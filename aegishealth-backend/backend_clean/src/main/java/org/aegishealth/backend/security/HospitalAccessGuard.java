package org.aegishealth.backend.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Resolves the hospital only from the authenticated principal. Controllers
 * must call this before reading or mutating hospital-scoped data; request
 * parameters and request bodies are deliberately not trusted for identity.
 */
@Component
public class HospitalAccessGuard {

    public String requireOwnHospital(Authentication authentication, String requestedHospitalId) {
        if (!(authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl principal)) {
            throw new AccessDeniedException("Authenticated hospital identity is required");
        }
        String ownHospitalId = principal.getAssociatedHospitalId();
        if (ownHospitalId == null || !ownHospitalId.equals(requestedHospitalId)) {
            throw new AccessDeniedException("Hospital accounts may access only their own hospital data");
        }
        return ownHospitalId;
    }
}

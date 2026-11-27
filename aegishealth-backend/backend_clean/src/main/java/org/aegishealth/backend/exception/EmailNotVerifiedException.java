package org.aegishealth.backend.exception;

/**
 * Thrown when a user with correct credentials tries to log in before
 * verifying their email address. Kept separate from BadCredentialsException
 * so the frontend can tell the two cases apart via the "code" field on
 * ErrorResponse and show a "verify your email" screen instead of a
 * generic "wrong password" message.
 */
public class EmailNotVerifiedException extends RuntimeException {
    public EmailNotVerifiedException(String message) {
        super(message);
    }
}

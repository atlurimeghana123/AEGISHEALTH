package org.aegishealth.backend.exception;

public class AppointmentConflictException extends IllegalArgumentException {

    private final String code;

    public AppointmentConflictException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}

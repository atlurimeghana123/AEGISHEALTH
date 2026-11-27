package org.aegishealth.backend.dto;

public class ErrorResponse {
    private int status;
    private String message;
    private long timestamp;

    // Optional machine-readable code for cases the frontend needs to branch
    // on specifically (e.g. "EMAIL_NOT_VERIFIED") rather than string-match
    // the human-readable message. Null for every ordinary error.
    private String code;

    public ErrorResponse() {}

    public ErrorResponse(int status, String message) {
        this.status = status;
        this.message = message;
        this.timestamp = System.currentTimeMillis();
    }

    public int getStatus() { return status; }
    public void setStatus(int status) { this.status = status; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public long getTimestamp() { return timestamp; }
    public void setTimestamp(long timestamp) { this.timestamp = timestamp; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
}

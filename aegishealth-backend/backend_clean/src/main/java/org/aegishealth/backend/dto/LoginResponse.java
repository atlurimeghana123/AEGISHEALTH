package org.aegishealth.backend.dto;

public class LoginResponse {
    private String token;
    private String type = "Bearer";
    private Long id;
    private String email;
    private String name;
    private String role;
    private String associatedHospitalId;
    private String avatar;

    public LoginResponse() {}

    public LoginResponse(String token, Long id, String email, String name, String role, String associatedHospitalId, String avatar) {
        this.token = token;
        this.id = id;
        this.email = email;
        this.name = name;
        this.role = role;
        this.associatedHospitalId = associatedHospitalId;
        this.avatar = avatar;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getAssociatedHospitalId() { return associatedHospitalId; }
    public void setAssociatedHospitalId(String associatedHospitalId) { this.associatedHospitalId = associatedHospitalId; }

    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
}

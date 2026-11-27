package org.aegishealth.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "app_users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false, length = 150)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(name = "avatar_url")
    private String avatar;

    @Column(name = "associated_hospital_id")
    private String associatedHospitalId;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "credential_setup_required", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private boolean credentialSetupRequired;

    // Defaults to true so every existing/seeded/demo account keeps working
    // without needing to verify anything. Only new patient self-signups
    // (see AuthService.registerPatient) explicitly set this to false.
    @Column(name = "email_verified", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 1")
    private boolean emailVerified = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public User() {}

    public User(String email, String password, String name, Role role, String associatedHospitalId, String avatar) {
        this.email = email;
        this.password = password;
        this.name = name;
        this.role = role;
        this.associatedHospitalId = associatedHospitalId;
        this.avatar = avatar;
        this.active = true;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }

    public String getAssociatedHospitalId() {
        return associatedHospitalId;
    }

    public void setAssociatedHospitalId(String associatedHospitalId) {
        this.associatedHospitalId = associatedHospitalId;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public boolean isCredentialSetupRequired() {
        return credentialSetupRequired;
    }

    public void setCredentialSetupRequired(boolean credentialSetupRequired) {
        this.credentialSetupRequired = credentialSetupRequired;
    }

    public boolean isEmailVerified() {
        return emailVerified;
    }

    public void setEmailVerified(boolean emailVerified) {
        this.emailVerified = emailVerified;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}

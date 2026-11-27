package org.aegishealth.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "hospitals")
public class Hospital {

    @Id
    @Column(name = "hospital_id", length = 50)
    private String id; // e.g. 'hosp_1'

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, length = 50)
    private String hospitalCode;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 255)
    private String tagline;

    @Column(length = 255)
    private String address;

    private Double latitude;
    private Double longitude;

    @Column(nullable = false, length = 30)
    private String status; // 'APPROVED' or 'PENDING' or 'SUSPENDED'

    @Column(length = 100)
    private String tier;

    @Column(length = 50)
    private String contactPhone;

    @Column(length = 100)
    private String email;

    @Column(length = 500)
    private String specialties; // comma-separated

    public Hospital() {}

    public Hospital(String id, User user, String hospitalCode, String name, String tagline, String address,
                    Double latitude, Double longitude, String status, String tier, String contactPhone, String email, String specialties) {
        this.id = id;
        this.user = user;
        this.hospitalCode = hospitalCode;
        this.name = name;
        this.tagline = tagline;
        this.address = address;
        this.latitude = latitude;
        this.longitude = longitude;
        this.status = status;
        this.tier = tier;
        this.contactPhone = contactPhone;
        this.email = email;
        this.specialties = specialties;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getHospitalCode() { return hospitalCode; }
    public void setHospitalCode(String hospitalCode) { this.hospitalCode = hospitalCode; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getTier() { return tier; }
    public void setTier(String tier) { this.tier = tier; }

    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getSpecialties() { return specialties; }
    public void setSpecialties(String specialties) { this.specialties = specialties; }
}

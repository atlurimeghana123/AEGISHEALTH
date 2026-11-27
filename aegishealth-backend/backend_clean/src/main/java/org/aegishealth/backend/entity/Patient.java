package org.aegishealth.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, length = 50)
    private String patientCode;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 30)
    private String phone;

    private Integer age;

    @Column(length = 20)
    private String gender;

    @Column(length = 10)
    private String bloodGroup;

    @Column(length = 255)
    private String address;

    @Column(length = 255)
    private String emergencyContact;

    @Column(name = "appointment_sms_consent", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private boolean appointmentSmsConsent;

    @Column(name = "appointment_voice_consent", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private boolean appointmentVoiceConsent;

    @Column(name = "appointment_whatsapp_consent", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private boolean appointmentWhatsAppConsent;

    @Column(name = "hospital_announcement_consent", nullable = false, columnDefinition = "TINYINT(1) DEFAULT 0")
    private boolean hospitalAnnouncementConsent;

    @Column(name = "appointment_sms_consent_updated_at")
    private java.time.LocalDateTime appointmentSmsConsentUpdatedAt;

    @Column(name = "appointment_voice_consent_updated_at")
    private java.time.LocalDateTime appointmentVoiceConsentUpdatedAt;

    @Column(name = "appointment_whatsapp_consent_updated_at")
    private java.time.LocalDateTime appointmentWhatsAppConsentUpdatedAt;

    @Column(name = "hospital_announcement_consent_updated_at")
    private java.time.LocalDateTime hospitalAnnouncementConsentUpdatedAt;

    public Patient() {}

    public Patient(User user, String patientCode, String name, String phone, Integer age, String gender, String bloodGroup, String address, String emergencyContact) {
        this.user = user;
        this.patientCode = patientCode;
        this.name = name;
        this.phone = phone;
        this.age = age;
        this.gender = gender;
        this.bloodGroup = bloodGroup;
        this.address = address;
        this.emergencyContact = emergencyContact;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getPatientCode() { return patientCode; }
    public void setPatientCode(String patientCode) { this.patientCode = patientCode; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public Integer getAge() { return age; }
    public void setAge(Integer age) { this.age = age; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getBloodGroup() { return bloodGroup; }
    public void setBloodGroup(String bloodGroup) { this.bloodGroup = bloodGroup; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getEmergencyContact() { return emergencyContact; }
    public void setEmergencyContact(String emergencyContact) { this.emergencyContact = emergencyContact; }

    public boolean isAppointmentSmsConsent() { return appointmentSmsConsent; }
    public void setAppointmentSmsConsent(boolean appointmentSmsConsent) { this.appointmentSmsConsent = appointmentSmsConsent; }

    public boolean isAppointmentVoiceConsent() { return appointmentVoiceConsent; }
    public void setAppointmentVoiceConsent(boolean appointmentVoiceConsent) { this.appointmentVoiceConsent = appointmentVoiceConsent; }

    public boolean isAppointmentWhatsAppConsent() { return appointmentWhatsAppConsent; }
    public void setAppointmentWhatsAppConsent(boolean appointmentWhatsAppConsent) { this.appointmentWhatsAppConsent = appointmentWhatsAppConsent; }

    public boolean isHospitalAnnouncementConsent() { return hospitalAnnouncementConsent; }
    public void setHospitalAnnouncementConsent(boolean hospitalAnnouncementConsent) { this.hospitalAnnouncementConsent = hospitalAnnouncementConsent; }

    public java.time.LocalDateTime getAppointmentSmsConsentUpdatedAt() { return appointmentSmsConsentUpdatedAt; }
    public void setAppointmentSmsConsentUpdatedAt(java.time.LocalDateTime value) { this.appointmentSmsConsentUpdatedAt = value; }

    public java.time.LocalDateTime getAppointmentVoiceConsentUpdatedAt() { return appointmentVoiceConsentUpdatedAt; }
    public void setAppointmentVoiceConsentUpdatedAt(java.time.LocalDateTime value) { this.appointmentVoiceConsentUpdatedAt = value; }

    public java.time.LocalDateTime getAppointmentWhatsAppConsentUpdatedAt() { return appointmentWhatsAppConsentUpdatedAt; }
    public void setAppointmentWhatsAppConsentUpdatedAt(java.time.LocalDateTime value) { this.appointmentWhatsAppConsentUpdatedAt = value; }

    public java.time.LocalDateTime getHospitalAnnouncementConsentUpdatedAt() { return hospitalAnnouncementConsentUpdatedAt; }
    public void setHospitalAnnouncementConsentUpdatedAt(java.time.LocalDateTime value) { this.hospitalAnnouncementConsentUpdatedAt = value; }
}

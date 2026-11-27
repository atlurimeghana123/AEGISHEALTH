package org.aegishealth.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "doctor_unavailability_events",
        indexes = {
                @Index(name = "idx_unavailability_hospital_doctor_date",
                        columnList = "hospital_id, doctor_id, unavailable_date")
        }
)
public class DoctorUnavailabilityEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "availability_rule_id", nullable = false)
    private Long availabilityRuleId;

    @Column(name = "hospital_id", nullable = false, length = 50)
    private String hospitalId;

    @Column(name = "doctor_id", nullable = false, length = 100)
    private String doctorId;

    @Column(name = "doctor_name", nullable = false, length = 150)
    private String doctorName;

    @Column(name = "reported_by_user_id", nullable = false)
    private Long reportedByUserId;

    @Column(name = "unavailable_date", nullable = false)
    private LocalDate unavailableDate;

    @Column(name = "start_date_time", nullable = false)
    private LocalDateTime startDateTime;

    @Column(name = "end_date_time", nullable = false)
    private LocalDateTime endDateTime;

    @Column(name = "full_day", nullable = false)
    private boolean fullDay;

    @Enumerated(EnumType.STRING)
    @Column(name = "unavailability_type", nullable = false, length = 20)
    private DoctorUnavailabilityType unavailabilityType;

    @Column(nullable = false, length = 255)
    private String reason;

    @Column(name = "affected_appointment_count", nullable = false)
    private int affectedAppointmentCount;

    @Column(name = "reported_at", nullable = false)
    private LocalDateTime reportedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAvailabilityRuleId() { return availabilityRuleId; }
    public void setAvailabilityRuleId(Long availabilityRuleId) { this.availabilityRuleId = availabilityRuleId; }

    public String getHospitalId() { return hospitalId; }
    public void setHospitalId(String hospitalId) { this.hospitalId = hospitalId; }

    public String getDoctorId() { return doctorId; }
    public void setDoctorId(String doctorId) { this.doctorId = doctorId; }

    public String getDoctorName() { return doctorName; }
    public void setDoctorName(String doctorName) { this.doctorName = doctorName; }

    public Long getReportedByUserId() { return reportedByUserId; }
    public void setReportedByUserId(Long reportedByUserId) { this.reportedByUserId = reportedByUserId; }

    public LocalDate getUnavailableDate() { return unavailableDate; }
    public void setUnavailableDate(LocalDate unavailableDate) { this.unavailableDate = unavailableDate; }

    public LocalDateTime getStartDateTime() { return startDateTime; }
    public void setStartDateTime(LocalDateTime startDateTime) { this.startDateTime = startDateTime; }

    public LocalDateTime getEndDateTime() { return endDateTime; }
    public void setEndDateTime(LocalDateTime endDateTime) { this.endDateTime = endDateTime; }

    public boolean isFullDay() { return fullDay; }
    public void setFullDay(boolean fullDay) { this.fullDay = fullDay; }

    public DoctorUnavailabilityType getUnavailabilityType() { return unavailabilityType; }
    public void setUnavailabilityType(DoctorUnavailabilityType unavailabilityType) {
        this.unavailabilityType = unavailabilityType;
    }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public int getAffectedAppointmentCount() { return affectedAppointmentCount; }
    public void setAffectedAppointmentCount(int affectedAppointmentCount) {
        this.affectedAppointmentCount = affectedAppointmentCount;
    }

    public LocalDateTime getReportedAt() { return reportedAt; }
    public void setReportedAt(LocalDateTime reportedAt) { this.reportedAt = reportedAt; }
}

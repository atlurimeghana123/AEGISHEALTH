package org.aegishealth.backend.entity;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "doctor_weekly_schedules",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_weekly_schedule_hospital_doctor",
                columnNames = {"hospital_id", "doctor_id"}
        )
)
public class DoctorWeeklySchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hospital_id", nullable = false, length = 50)
    private String hospitalId;

    @Column(name = "doctor_id", nullable = false, length = 100)
    private String doctorId;

    @Column(name = "doctor_name", nullable = false, length = 150)
    private String doctorName;

    @OneToMany(
            mappedBy = "schedule",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("dayOfWeek ASC, startTime ASC")
    private List<DoctorWeeklySchedulePeriod> periods = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public String getHospitalId() {
        return hospitalId;
    }

    public void setHospitalId(String hospitalId) {
        this.hospitalId = hospitalId;
    }

    public String getDoctorId() {
        return doctorId;
    }

    public void setDoctorId(String doctorId) {
        this.doctorId = doctorId;
    }

    public String getDoctorName() {
        return doctorName;
    }

    public void setDoctorName(String doctorName) {
        this.doctorName = doctorName;
    }

    public List<DoctorWeeklySchedulePeriod> getPeriods() {
        return periods;
    }

    public void replacePeriods(List<DoctorWeeklySchedulePeriod> newPeriods) {
        periods.clear();
        for (DoctorWeeklySchedulePeriod period : newPeriods) {
            period.setSchedule(this);
            periods.add(period);
        }
    }
}

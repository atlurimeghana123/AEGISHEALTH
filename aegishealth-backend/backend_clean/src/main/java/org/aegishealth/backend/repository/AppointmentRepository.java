package org.aegishealth.backend.repository;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientIdOrderByAppointmentDateTimeDesc(Long patientId);

    List<Appointment> findByHospitalIdOrderByAppointmentDateTimeDesc(String hospitalId);

    List<Appointment> findByStatusOrderByAppointmentDateTimeAsc(
            AppointmentStatus status
    );

    List<Appointment> findByAppointmentDateTimeBetween(
            LocalDateTime start,
            LocalDateTime end
    );

    @Query("""
            select a from Appointment a
            where a.patientId = :patientId
              and a.status in :statuses
              and a.appointmentDateTime > :earliestStart
              and a.appointmentDateTime < :requestedEnd
            """)
    List<Appointment> findPatientAppointmentsOverlappingWindow(
            @Param("patientId") Long patientId,
            @Param("statuses") List<AppointmentStatus> statuses,
            @Param("earliestStart") LocalDateTime earliestStart,
            @Param("requestedEnd") LocalDateTime requestedEnd
    );

    @Query("""
            select a from Appointment a
            where a.hospitalId = :hospitalId
              and (
                    (:doctorId is not null and a.doctorId = :doctorId)
                    or (a.doctorId is null and lower(a.doctorName) = lower(:doctorName))
              )
              and a.status in :statuses
              and a.appointmentDateTime > :earliestStart
              and a.appointmentDateTime < :requestedEnd
            """)
    List<Appointment> findDoctorAppointmentsOverlappingWindow(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("doctorName") String doctorName,
            @Param("statuses") List<AppointmentStatus> statuses,
            @Param("earliestStart") LocalDateTime earliestStart,
            @Param("requestedEnd") LocalDateTime requestedEnd
    );

    // Used by the event-driven orchestration in AppointmentService to decide
    // whether a new booking auto-confirms, goes to pending review, or is
    // rejected as fully booked - counts active (non cancelled/rejected)
    // bookings for a hospital within a given day window.
    long countByHospitalIdAndAppointmentDateTimeBetweenAndStatusIn(
            String hospitalId,
            LocalDateTime dayStart,
            LocalDateTime dayEnd,
            List<AppointmentStatus> statuses
    );

    @Query("""
            select count(a) from Appointment a
            where a.hospitalId = :hospitalId
              and (
                    (:doctorId is not null and a.doctorId = :doctorId)
                    or (a.doctorId is null and lower(a.doctorName) = lower(:doctorName))
              )
              and a.status in :statuses
              and a.appointmentDateTime >= :dayStart
              and a.appointmentDateTime < :nextDayStart
            """)
    long countDoctorAppointmentsForDate(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("doctorName") String doctorName,
            @Param("statuses") List<AppointmentStatus> statuses,
            @Param("dayStart") LocalDateTime dayStart,
            @Param("nextDayStart") LocalDateTime nextDayStart
    );

    @Query("""
            select a from Appointment a
            where a.hospitalId = :hospitalId
              and (
                    (:doctorId is not null and a.doctorId = :doctorId)
                    or (a.doctorId is null and lower(a.doctorName) = lower(:doctorName))
              )
              and a.status in :statuses
              and a.appointmentDateTime >= :dayStart
              and a.appointmentDateTime < :nextDayStart
            order by a.appointmentDateTime asc
            """)
    List<Appointment> findDoctorAppointmentsForDate(
            @Param("hospitalId") String hospitalId,
            @Param("doctorId") String doctorId,
            @Param("doctorName") String doctorName,
            @Param("statuses") List<AppointmentStatus> statuses,
            @Param("dayStart") LocalDateTime dayStart,
            @Param("nextDayStart") LocalDateTime nextDayStart
    );

    // Used by the reminder scheduler to find confirmed appointments
    // entering a given reminder window (24h / 12h / 5h before start)
    List<Appointment> findByStatusAndAppointmentDateTimeBetween(
            AppointmentStatus status,
            LocalDateTime windowStart,
            LocalDateTime windowEnd
    );

    @Query("""
            select a from Appointment a
            where a.appointmentDateTime >= :dayStart
              and a.appointmentDateTime < :nextDayStart
              and a.status in :includedStatuses
            order by a.appointmentDateTime asc
            """)
    List<Appointment> findDailyEmailAppointments(
            @Param("dayStart") LocalDateTime dayStart,
            @Param("nextDayStart") LocalDateTime nextDayStart,
            @Param("includedStatuses") List<AppointmentStatus> includedStatuses
    );
}
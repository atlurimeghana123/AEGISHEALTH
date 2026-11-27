package org.aegishealth.backend;

import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:daily-appointments-testdb;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class DailyDoctorAppointmentRepositoryTests {

    @Autowired private AppointmentRepository appointmentRepository;

    @Test
    void queryIncludesOnlyPendingAndConfirmedWithinTheIstCalendarDate() {
        LocalDate date = LocalDate.of(2026, 11, 2);
        Appointment start = appointment("doc-a", date.atStartOfDay(), AppointmentStatus.CONFIRMED);
        Appointment endOfDay = appointment(
                "doc-a",
                date.atTime(23, 59, 59),
                AppointmentStatus.PENDING
        );
        appointmentRepository.saveAll(List.of(
                appointment("doc-a", date.minusDays(1).atTime(23, 59, 59), AppointmentStatus.CONFIRMED),
                start,
                endOfDay,
                appointment("doc-a", date.plusDays(1).atStartOfDay(), AppointmentStatus.CONFIRMED),
                appointment("doc-a", date.atTime(10, 0), AppointmentStatus.CANCELLED),
                appointment("doc-a", date.atTime(11, 0), AppointmentStatus.REJECTED),
                appointment("doc-a", date.atTime(12, 0), AppointmentStatus.COMPLETED)
        ));
        appointmentRepository.flush();

        List<Appointment> results = appointmentRepository.findDailyEmailAppointments(
                date.atStartOfDay(),
                date.plusDays(1).atStartOfDay(),
                List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED)
        );

        assertEquals(2, results.size());
        assertTrue(results.stream().anyMatch(appointment -> appointment.getId().equals(start.getId())));
        assertTrue(results.stream().anyMatch(appointment -> appointment.getId().equals(endOfDay.getId())));
        assertTrue(results.stream().allMatch(appointment ->
                appointment.getStatus() == AppointmentStatus.PENDING
                        || appointment.getStatus() == AppointmentStatus.CONFIRMED
        ));
    }

    private Appointment appointment(
            String doctorId,
            LocalDateTime time,
            AppointmentStatus status
    ) {
        Appointment appointment = new Appointment();
        appointment.setPatientId(1L);
        appointment.setHospitalId("hospital-1");
        appointment.setDoctorId(doctorId);
        appointment.setDoctorName("Dr. Asha");
        appointment.setAppointmentDateTime(time);
        appointment.setStatus(status);
        return appointment;
    }
}

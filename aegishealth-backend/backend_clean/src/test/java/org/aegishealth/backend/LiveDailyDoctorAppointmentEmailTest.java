package org.aegishealth.backend;

import jakarta.mail.internet.InternetAddress;
import org.aegishealth.backend.entity.Appointment;
import org.aegishealth.backend.entity.AppointmentStatus;
import org.aegishealth.backend.entity.DailyDoctorEmailDelivery;
import org.aegishealth.backend.entity.DoctorProfile;
import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.AppointmentRepository;
import org.aegishealth.backend.repository.DailyDoctorEmailDeliveryRepository;
import org.aegishealth.backend.repository.DailyDoctorEmailRunRepository;
import org.aegishealth.backend.repository.DoctorProfileRepository;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.aegishealth.backend.service.DailyDoctorAppointmentEmailScheduler;
import org.aegishealth.backend.service.DailyDoctorEmailDeliveryService;
import org.aegishealth.backend.service.DailyDoctorEmailRunService;
import org.aegishealth.backend.service.EmailService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:daily-doctor-email-live-test;DB_CLOSE_DELAY=-1;MODE=MySQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@EnabledIfSystemProperty(named = "aegis.daily-email.live-test", matches = "true")
class LiveDailyDoctorAppointmentEmailTest {

    private static final Logger log = LoggerFactory.getLogger(LiveDailyDoctorAppointmentEmailTest.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd-MM-yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME_FORMAT =
            DateTimeFormatter.ofPattern("hh:mm:ss a", Locale.ENGLISH);

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private DoctorProfileRepository doctorProfileRepository;
    @Autowired private HospitalRepository hospitalRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DailyDoctorEmailDeliveryRepository deliveryRepository;
    @Autowired private DailyDoctorEmailRunRepository runRepository;
    @Autowired private DailyDoctorEmailDeliveryService deliveryService;

    @Test
    void sendsSyntheticDailyScheduleOnlyToConfiguredTestMailbox() throws Exception {
        String recipient = requiredEmail("AEGIS_DAILY_EMAIL_TEST_RECIPIENT");
        String smtpHost = requiredEnvironmentVariable("SMTP_HOST");
        String smtpUsername = requiredEnvironmentVariable("SMTP_USERNAME");
        String smtpPassword = requiredEnvironmentVariable("SMTP_PASSWORD");
        String fromEmail = requiredEmail("SMTP_FROM_EMAIL");
        int smtpPort = Integer.parseInt(requiredEnvironmentVariable("SMTP_PORT"));

        LocalDateTime executionTime = LocalDateTime.now(IST);
        LocalDate appointmentDate = executionTime.toLocalDate();
        long startNanos = System.nanoTime();
        log.info("[AegisHealth Test] Controlled daily-email execution started.");
        log.info(
                "Execution timestamp: {} {} IST; appointment date: {}",
                executionTime.toLocalDate().format(DATE_FORMAT),
                executionTime.format(TIME_FORMAT),
                appointmentDate.format(DATE_FORMAT)
        );

        String result = "FAILED";
        try {
            DoctorProfile doctor = createSyntheticDoctor(recipient);
            createSyntheticAppointment(doctor, appointmentDate, "synthetic-patient-1@example.test",
                    "Synthetic Patient One", "General health consultation", 9, 0, AppointmentStatus.CONFIRMED);
            createSyntheticAppointment(doctor, appointmentDate, "synthetic-patient-2@example.test",
                    "Synthetic Patient Two", "Routine follow-up", 11, 30, AppointmentStatus.PENDING);

            JavaMailSenderImpl mailSender = createMailSender(smtpHost, smtpPort, smtpUsername, smtpPassword);
            EmailService emailService = new EmailService(mailSender);
            ReflectionTestUtils.setField(emailService, "configuredUsername", smtpUsername);
            ReflectionTestUtils.setField(emailService, "configuredPassword", smtpPassword);
            ReflectionTestUtils.setField(emailService, "fromEmail", fromEmail);
            ReflectionTestUtils.setField(
                    emailService,
                    "fromName",
                    System.getenv().getOrDefault("SMTP_FROM_NAME", "AegisHealth Test")
            );

            DailyDoctorAppointmentEmailScheduler scheduler = new DailyDoctorAppointmentEmailScheduler(
                    appointmentRepository,
                    doctorProfileRepository,
                    hospitalRepository,
                    patientRepository,
                    userRepository,
                    emailService,
                    deliveryService,
                    deliveryRepository,
                    new DailyDoctorEmailRunService(runRepository)
            );
            scheduler.sendForDate(appointmentDate, List.of(doctor));

            DailyDoctorEmailDelivery delivery = deliveryRepository
                    .findByHospitalIdAndDoctorIdAndAppointmentDate(
                            doctor.getHospitalId(),
                            doctor.getDoctorId(),
                            appointmentDate
                    )
                    .orElseThrow(() -> new AssertionError("Test delivery tracking record was not created"));
            assertEquals(
                    org.aegishealth.backend.entity.DailyDoctorEmailStatus.SENT,
                    delivery.getStatus(),
                    "SENT means SMTP submission succeeded; verify actual mailbox receipt separately"
            );
            result = "SMTP_SUBMITTED";
            log.info(
                    "[AegisHealth Test] Delivery tracking status={}; mailbox receipt remains unverified.",
                    delivery.getStatus()
            );
        } finally {
            log.info(
                    "[AegisHealth Test] Controlled email execution completed; result={}, durationMs={}.",
                    result,
                    (System.nanoTime() - startNanos) / 1_000_000
            );
        }
    }

    private DoctorProfile createSyntheticDoctor(String recipient) {
        Hospital hospital = new Hospital();
        hospital.setId("daily-email-test-hospital");
        hospital.setHospitalCode("DAILY-EMAIL-TEST");
        hospital.setName("AegisHealth Synthetic Test Hospital");
        hospital.setStatus("APPROVED");
        hospitalRepository.saveAndFlush(hospital);

        DoctorProfile doctor = new DoctorProfile();
        doctor.setHospitalId(hospital.getId());
        doctor.setDoctorId("daily-email-test-doctor");
        doctor.setDoctorName("Dr. Synthetic Test");
        doctor.setEmail(recipient);
        return doctorProfileRepository.saveAndFlush(doctor);
    }

    private void createSyntheticAppointment(
            DoctorProfile doctor,
            LocalDate date,
            String patientEmail,
            String patientName,
            String reason,
            int hour,
            int minute,
            AppointmentStatus status
    ) {
        User user = new User();
        user.setEmail(patientEmail);
        user.setPassword("not-a-real-credential");
        user.setName(patientName);
        user.setRole(Role.PATIENT);
        User savedUser = userRepository.saveAndFlush(user);

        Patient patient = new Patient(
                savedUser,
                "SYN-" + savedUser.getId(),
                patientName,
                null,
                30,
                "Not provided",
                "Not provided",
                "Synthetic test data",
                null
        );
        patientRepository.saveAndFlush(patient);

        Appointment appointment = new Appointment();
        appointment.setPatientId(savedUser.getId());
        appointment.setHospitalId(doctor.getHospitalId());
        appointment.setDoctorId(doctor.getDoctorId());
        appointment.setDoctorName(doctor.getDoctorName());
        appointment.setAppointmentDateTime(LocalDateTime.of(date, java.time.LocalTime.of(hour, minute)));
        appointment.setReason(reason);
        appointment.setStatus(status);
        appointmentRepository.saveAndFlush(appointment);
    }

    private JavaMailSenderImpl createMailSender(String host, int port, String username, String password) {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        mailSender.setHost(host);
        mailSender.setPort(port);
        mailSender.setUsername(username);
        mailSender.setPassword(password);
        Properties properties = new Properties();
        properties.put("mail.smtp.auth", "true");
        properties.put("mail.smtp.starttls.enable", "true");
        properties.put("mail.smtp.connectiontimeout", "5000");
        properties.put("mail.smtp.timeout", "5000");
        properties.put("mail.smtp.writetimeout", "5000");
        mailSender.setJavaMailProperties(properties);
        return mailSender;
    }

    private String requiredEmail(String name) throws Exception {
        String email = requiredEnvironmentVariable(name);
        InternetAddress address = new InternetAddress(email);
        address.validate();
        if (!email.equals(address.getAddress())) {
            throw new IllegalArgumentException(name + " must contain one email address");
        }
        return email;
    }

    private String requiredEnvironmentVariable(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " must be configured for the opt-in live email test");
        }
        return value;
    }
}

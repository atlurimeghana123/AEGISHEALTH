package org.aegishealth.backend.config;

import org.aegishealth.backend.entity.Hospital;
import org.aegishealth.backend.entity.Patient;
import org.aegishealth.backend.entity.Role;
import org.aegishealth.backend.entity.User;
import org.aegishealth.backend.repository.HospitalRepository;
import org.aegishealth.backend.repository.PatientRepository;
import org.aegishealth.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.core.annotation.Order;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Component
@Order(1)
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);
    private final UserRepository userRepository;
    private final HospitalRepository hospitalRepository;
    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;
    private final SecureRandom secureRandom = new SecureRandom();

    private record DemoHospital(
            String id,
            String email,
            String name,
            String code,
            String tagline,
            String address,
            double latitude,
            double longitude,
            String tier,
            String phone,
            String hospitalEmail,
            String specialties) {
    }

    private static final List<DemoHospital> ADDITIONAL_DEMO_HOSPITALS = List.of(
            new DemoHospital("hosp_9", "adyar.heart@healthops.org", "Adyar Lakeside Heart Institute", "HOSP-009", "Advanced Heart & Vascular Care Hospital", "54 Adyar Main Road, Chennai", 13.1000, 80.1660, "Super-Specialty", "+91 44 2796 1584", "care@hospital9.aegishealth.org", "Interventional Cardiology,Electrophysiology,Cardiothoracic Surgery,Vascular Surgery,Internal Medicine"),
            new DemoHospital("hosp_10", "annanagar.neuro@healthops.org", "Anna Nagar NeuroCare Institute", "HOSP-010", "Comprehensive Neurosciences & Spine Center", "57 Anna Nagar Main Road, Chennai", 13.1250, 80.1780, "Super-Specialty", "+91 44 2833 1657", "care@hospital10.aegishealth.org", "Neurology,Neurosurgery,Spine Surgery,Neurocritical Care,Stroke Medicine"),
            new DemoHospital("hosp_11", "guindy.oncology@healthops.org", "Guindy Oncology & Research Hospital", "HOSP-011", "Cancer Treatment, Radiation & Clinical Research Center", "60 Guindy Main Road, Chennai", 12.9000, 80.1900, "Super-Specialty", "+91 44 2870 1730", "care@hospital11.aegishealth.org", "Medical Oncology,Surgical Oncology,Radiation Oncology,Hematology,Palliative Medicine"),
            new DemoHospital("hosp_12", "mylapore.digestive@healthops.org", "Mylapore Digestive Health Institute", "HOSP-012", "Gastroenterology, Hepatology & Advanced Endoscopy Center", "63 Mylapore Main Road, Chennai", 12.9250, 80.2020, "Super-Specialty", "+91 44 2907 1803", "care@hospital12.aegishealth.org", "Gastroenterology,Hepatology,GI Surgery,Advanced Endoscopy,Internal Medicine"),
            new DemoHospital("hosp_13", "tnagar.womens@healthops.org", "T Nagar Women & Children Hospital", "HOSP-013", "Women, Children & Adolescent Specialty Hospital", "66 T Nagar Main Road, Chennai", 12.9500, 80.2140, "Super-Specialty", "+91 44 2944 1876", "care@hospital13.aegishealth.org", "Obstetrics & Gynecology,Pediatrics,Pediatric Surgery,Neonatology,Reproductive Medicine"),
            new DemoHospital("hosp_14", "porur.renal@healthops.org", "Porur Renal & Transplant Centre", "HOSP-014", "Kidney, Dialysis & Transplant Specialty Hospital", "69 Porur Main Road, Chennai", 12.9750, 80.2260, "Super-Specialty", "+91 44 2981 1949", "care@hospital14.aegishealth.org", "Nephrology,Renal Transplant,Urology,Dialysis Medicine,Vascular Access Surgery"),
            new DemoHospital("hosp_15", "omr.orthopedic@healthops.org", "OMR Advanced Orthopedic Hospital", "HOSP-015", "Joint Replacement, Sports Medicine & Spine Center", "72 Sholinganallur Main Road, Chennai", 13.0000, 80.2380, "Super-Specialty", "+91 44 3018 2022", "care@hospital15.aegishealth.org", "Orthopedic Surgery,Sports Medicine,Spine Surgery,Joint Replacement,Physical Medicine"),
            new DemoHospital("hosp_16", "nungambakkam.skin@healthops.org", "Nungambakkam Skin & Laser Institute", "HOSP-016", "Dermatology, Aesthetic & Skin Cancer Center", "75 Nungambakkam Main Road, Chennai", 13.0250, 80.1900, "Super-Specialty", "+91 44 3055 2095", "care@hospital16.aegishealth.org", "Dermatology,Dermatologic Surgery,Cosmetic Dermatology,Allergy & Immunology,Skin Oncology"),
            new DemoHospital("hosp_17", "perambur.respiratory@healthops.org", "Perambur Respiratory & Sleep Centre", "HOSP-017", "Pulmonary, Allergy & Sleep Medicine Hospital", "78 Perambur Main Road, Chennai", 13.0500, 80.2020, "Super-Specialty", "+91 44 3092 2168", "care@hospital17.aegishealth.org", "Pulmonology,Sleep Medicine,Respiratory Critical Care,Allergy & Immunology,Thoracic Surgery"),
            new DemoHospital("hosp_18", "besant.family@healthops.org", "Besant Nagar Family Health Hospital", "HOSP-018", "Integrated Primary, Preventive & Family Medicine Center", "81 Besant Nagar Main Road, Chennai", 13.0750, 80.2140, "Community Care", "+91 44 3129 2241", "care@hospital18.aegishealth.org", "Family Medicine,Internal Medicine,Pediatrics,Preventive Medicine,Geriatrics"),
            new DemoHospital("hosp_19", "chennai.vision@healthops.org", "Chennai Vision & Eye Institute", "HOSP-019", "Comprehensive Ophthalmology & Eye Surgery Hospital", "84 Kodambakkam Main Road, Chennai", 13.1000, 80.2260, "Super-Specialty", "+91 44 3166 2314", "care@hospital19.aegishealth.org", "Ophthalmology,Retina Surgery,Cornea,Glaucoma,Pediatric Ophthalmology"),
            new DemoHospital("hosp_20", "royapettah.emergency@healthops.org", "Royapettah Emergency & Multispecialty Hospital", "HOSP-020", "24/7 Emergency, Surgery & Adult Multispecialty Center", "87 Royapettah Main Road, Chennai", 13.1250, 80.2380, "Tier-1 Trauma Center", "+91 44 3203 2387", "care@hospital20.aegishealth.org", "Emergency Medicine,General Surgery,Cardiology,Neurology,Critical Care")
    );

    public DatabaseSeeder(UserRepository userRepository,
                          HospitalRepository hospitalRepository,
                          PatientRepository patientRepository,
                          PasswordEncoder passwordEncoder,
                          Environment environment) {
        this.userRepository = userRepository;
        this.hospitalRepository = hospitalRepository;
        this.patientRepository = patientRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Checking and seeding AegisHealth database with BCrypt-hashed credentials...");
        boolean production = environment.acceptsProfiles(Profiles.of("production"));
        String superAdminPassword = production
                ? requiredInitialSuperAdminPassword()
                : "SuperAdmin@2026";

        // 1. Seed SuperAdmin
        seedUserIfNotExists(
                "admin@aegishealth.org",
                superAdminPassword,
                "Dr. Sarah Jenkins",
                Role.SUPERADMIN,
                null,
                "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300"
        );

        // 2. Seed Patient
        User patientUser = seedUserIfNotExists(
                "patient@aegishealth.org",
                seededDemoPassword("Patient@2026", production),
                "Marcus Vance",
                Role.PATIENT,
                null,
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300"
        );

        if (patientUser != null && patientRepository.findByUserEmailIgnoreCase("patient@aegishealth.org").isEmpty()) {
            Patient patient = new Patient(
                    patientUser,
                    "PAT-2026-8812",
                    "Marcus Vance",
                    "+1 (555) 234-5678",
                    34,
                    "Male",
                    "O+",
                    "742 Evergreen Terrace, Sector 4",
                    "Elena Vance (Wife) - +1 (555) 234-9988"
            );
            patientRepository.save(patient);
            log.info("Seeded Patient record for {}", patient.getName());
        }

        // 3. Seed 7 Approved Regional Hospital Nodes (exact identities from mockData.ts)
        seedHospitalAndUser(
                "hosp_1",
                "hosp_1@aegishealth.org",
                seededDemoPassword("MetroApex@2026", production),
                "Dr. Marcus Vance (Admin)",
                "Metro Apex General Hospital",
                "METRO-APEX",
                "Level-1 Trauma & Quaternary Care",
                "100 Medical Center Blvd, Downtown",
                13.0827, 80.2707,
                "APPROVED",
                "Level 1 Trauma Center",
                "+1 (555) 019-2831",
                "hosp_1@aegishealth.org",
                "Trauma,Cardiology,Neurology,Burn ICU,Pediatrics"
        );

        seedHospitalAndUser(
                "hosp_2",
                "hosp_2@aegishealth.org",
                seededDemoPassword("StJude@2026", production),
                "Dr. Elena Rostova (Admin)",
                "St. Jude Memorial Care",
                "ST-JUDE",
                "Pediatric Emergency & Oncology Hub",
                "450 Health Avenue, Northside",
                13.0604, 80.2496,
                "APPROVED",
                "Level 2 General Hospital",
                "+1 (555) 019-4492",
                "hosp_2@aegishealth.org",
                "Pediatrics,Oncology,Infectious Diseases,Neonatal ICU"
        );

        seedHospitalAndUser(
                "hosp_3",
                "hosp_3@aegishealth.org",
                seededDemoPassword("ApolloReg@2026", production),
                "Dr. Rajesh Kumar (Admin)",
                "Apollo Regional Health Sciences",
                "APOLLO-REG",
                "Academic Research & Multi-Organ Transplant",
                "720 University Parkway, Tech Corridor",
                13.0418, 80.2341,
                "APPROVED",
                "Quaternary Academic Hub",
                "+1 (555) 019-7731",
                "hosp_3@aegishealth.org",
                "Transplant,Cardiothoracic,ECMO Center,Hyperbaric"
        );

        seedHospitalAndUser(
                "hosp_4",
                "hosp_4@aegishealth.org",
                seededDemoPassword("CityTrauma@2026", production),
                "Dr. David O'Connor (Admin)",
                "City Trauma & Infectious Disease",
                "CITY-TRAUMA",
                "Public Safety Epidemic Response Facility",
                "210 Harbor View Road, Port District",
                13.0900, 80.2900,
                "APPROVED",
                "Level 2 Specialized Trauma",
                "+1 (555) 019-1120",
                "hosp_4@aegishealth.org",
                "Epidemic Quarantine,Toxicology,Emergency Surgery"
        );

        seedHospitalAndUser(
                "hosp_5",
                "hosp_5@aegishealth.org",
                seededDemoPassword("Highland@2026", production),
                "Dr. Maya Lin (Admin)",
                "Highland Suburban Medical Center",
                "HIGHLAND",
                "Suburban Community Overflow & Ambulatory",
                "890 West Hill Expressway",
                13.0100, 80.2000,
                "APPROVED",
                "Community Acute Care",
                "+1 (555) 019-9944",
                "hosp_5@aegishealth.org",
                "General Medicine,Orthopedics,Step-down ICU"
        );

        seedHospitalAndUser(
                "hosp_6",
                "hosp_6@aegishealth.org",
                seededDemoPassword("Bayfront@2026", production),
                "Dr. Aisha Patel (Admin)",
                "Bayfront Community Clinic & Maternity",
                "BAYFRONT",
                "Coastal Urgent Care & Maternal Center",
                "34 Coastal Highway, Marina Bay",
                13.0300, 80.2800,
                "APPROVED",
                "Primary & Maternity",
                "+1 (555) 019-5511",
                "hosp_6@aegishealth.org",
                "Maternity,Neonatal,Outpatient Emergency"
        );

        seedHospitalAndUser(
                "hosp_7",
                "hosp_7@aegishealth.org",
                seededDemoPassword("Tambaram@2026", production),
                "Dr. Vikram Sarabhai (Admin)",
                "Tambaram Apex Trauma & Critical Care",
                "TAMBARAM-APEX",
                "South Corridor Rapid Response & Disaster Depot",
                "15 Grand Southern Trunk Road, South Gateway",
                12.9249, 80.1472,
                "APPROVED",
                "Level 1 Trauma & Rapid Response",
                "+1 (555) 019-6688",
                "hosp_7@aegishealth.org",
                "Disaster Medicine,Trauma ICU,Helipad Emergency"
        );

        // 4. Seed 1 Pending Hospital Node (to verify accreditation gating in auth)
        seedHospitalAndUser(
                "hosp_8",
                "hosp_8@aegishealth.org",
                seededDemoPassword("Velachery@2026", production),
                "Dr. Priya Sundaram (Admin)",
                "Velachery Multi-Specialty Health City",
                "VELACHERY-HEALTH",
                "South Metro Expansion Medical City",
                "14 Inner Ring Road, Velachery",
                12.9790, 80.2185,
                "PENDING",
                "Tertiary Care Specialty",
                "+1 (555) 019-8800",
                "hosp_8@aegishealth.org",
                "Cardiology,Oncology,Emergency Medicine"
        );

        for (DemoHospital hospital : ADDITIONAL_DEMO_HOSPITALS) {
            seedAdditionalDemoHospital(hospital);
        }

        log.info("Database seeding completed successfully.");
    }

    private String requiredInitialSuperAdminPassword() {
        String password = environment.getProperty("AEGIS_INITIAL_SUPERADMIN_PASSWORD");
        if (password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "AEGIS_INITIAL_SUPERADMIN_PASSWORD must be set when the production profile is active"
            );
        }
        return password;
    }

    private String seededDemoPassword(String localPassword, boolean production) {
        if (!production) {
            return localPassword;
        }
        byte[] passwordBytes = new byte[32];
        secureRandom.nextBytes(passwordBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(passwordBytes);
    }

    private User seedUserIfNotExists(String email, String rawPassword, String name, Role role, String hospitalId, String avatar) {
        User user = userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            String encodedPassword = passwordEncoder.encode(rawPassword);
            User newUser = new User(email, encodedPassword, name, role, hospitalId, avatar);
            User saved = userRepository.save(newUser);
            log.info("Seeded User: {} with role: {}", email, role);
            return saved;
        });
        verifyHospitalIdentity(user, email, role, hospitalId);
        return user;
    }

    private User seedHospitalUserWithoutPassword(String email, String name, String hospitalId) {
        User user = userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User newUser = new User(
                    email,
                    passwordEncoder.encode(UUID.randomUUID().toString()),
                    name,
                    Role.HOSPITAL,
                    hospitalId,
                    null
            );
            newUser.setActive(false);
            newUser.setCredentialSetupRequired(true);
            User saved = userRepository.save(newUser);
            log.info("Seeded disabled hospital login for {}. SuperAdmin credential provisioning is required.", email);
            return saved;
        });
        verifyHospitalIdentity(user, email, Role.HOSPITAL, hospitalId);
        return user;
    }

    private void verifyHospitalIdentity(User user, String email, Role expectedRole, String hospitalId) {
        if (user.getRole() != expectedRole
                || !Objects.equals(hospitalId, user.getAssociatedHospitalId())) {
            throw new IllegalStateException(
                    "Existing login identity does not match hospital roster entry " + email
            );
        }
    }

    private void seedAdditionalDemoHospital(DemoHospital seed) {
        User user = seedHospitalUserWithoutPassword(
                seed.email(),
                seed.name() + " Admin",
                seed.id()
        );

        Hospital hospital = hospitalRepository.findById(seed.id()).orElse(null);
        if (hospital == null) {
            hospitalRepository.save(new Hospital(
                    seed.id(),
                    user,
                    seed.code(),
                    seed.name(),
                    seed.tagline(),
                    seed.address(),
                    seed.latitude(),
                    seed.longitude(),
                    "APPROVED",
                    seed.tier(),
                    seed.phone(),
                    seed.hospitalEmail(),
                    seed.specialties()
            ));
            return;
        }
        if (hospital.getUser() == null) {
            hospital.setUser(user);
            hospitalRepository.save(hospital);
        } else if (!hospital.getUser().getId().equals(user.getId())) {
            throw new IllegalStateException(
                    "Existing hospital user relationship conflicts with roster entry " + seed.id()
            );
        }
    }

    private void seedHospitalAndUser(String hospitalId, String email, String rawPassword, String adminName,
                                    String hospitalName, String hospitalCode, String tagline, String address,
                                    double lat, double lng, String status, String tier, String phone,
                                    String hospitalEmail, String specialties) {
        User user = seedUserIfNotExists(email, rawPassword, adminName, Role.HOSPITAL, hospitalId, null);

        if (hospitalRepository.findById(hospitalId).isEmpty()) {
            Hospital hospital = new Hospital(
                    hospitalId,
                    user,
                    hospitalCode,
                    hospitalName,
                    tagline,
                    address,
                    lat,
                    lng,
                    status,
                    tier,
                    phone,
                    hospitalEmail,
                    specialties
            );
            hospitalRepository.save(hospital);
            log.info("Seeded Hospital: {} ({}) with status {}", hospitalName, hospitalId, status);
        } else {
            Hospital hospital = hospitalRepository.findById(hospitalId).orElseThrow();
            if (hospital.getUser() == null) {
                hospital.setUser(user);
                hospitalRepository.save(hospital);
            } else if (!hospital.getUser().getId().equals(user.getId())) {
                throw new IllegalStateException(
                        "Existing hospital user relationship conflicts with roster entry " + hospitalId
                );
            }
        }
    }
}

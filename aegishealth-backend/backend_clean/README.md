# AegisHealth Enterprise Spring Boot Backend

## Overview
A production-grade Java 17 + Spring Boot 3.2.5 REST API backend powering the AegisHealth Healthcare Resource Management System.

### Key Architecture Components:
- **Framework**: Spring Boot 3.2.5
- **Language**: Java 17 (LTS)
- **Security**: Spring Security 6 with stateless JWT authentication (`jjwt-api` / `jjwt-impl` 0.11.5) and BCrypt password encryption (strength 12).
- **ORM & Data**: Spring Data JPA + Hibernate with H2 file-based persistence (`./backend/data/aegishealth`), supporting zero-downtime hot reloading and PostgreSQL readiness.
- **Reverse Proxy**: Vite proxy forwarding `/api/*` to `http://127.0.0.1:8085`.

---

## Seeded Role Credentials

| Role | Email | Password | Access Rights |
|---|---|---|---|
| **SUPERADMIN** | `admin@aegishealth.org` | `SuperAdmin@2026` | Full Incident Command, audit logs, accreditation, quota override |
| **PATIENT** | `patient@aegishealth.org` | `Patient@2026` | Real-time bed booking, emergency SOS, tele-triage consultations |
| **HOSPITAL (Metro Apex)** | `hosp_1@aegishealth.org` | `MetroApex@2026` | Hospital Bed/ICU/O2 management, ambulance dispatch, triage |
| **HOSPITAL (St. Jude)** | `hosp_2@aegishealth.org` | `StJude@2026` | Hospital Operations console |
| **HOSPITAL (Apollo)** | `hosp_3@aegishealth.org` | `ApolloReg@2026` | Hospital Operations console |
| **HOSPITAL (City Trauma)** | `hosp_4@aegishealth.org` | `CityTrauma@2026` | Hospital Operations console |
| **HOSPITAL (Highland)** | `hosp_5@aegishealth.org` | `Highland@2026` | Hospital Operations console |
| **HOSPITAL (Bayfront)** | `hosp_6@aegishealth.org` | `Bayfront@2026` | Hospital Operations console |
| **HOSPITAL (Tambaram)** | `hosp_7@aegishealth.org` | `Tambaram@2026` | Hospital Operations console |
| **HOSPITAL (Pending Gate)**| `hosp_8@aegishealth.org` | `Velachery@2026` | Locked pending SuperAdmin accreditation approval (403 Forbidden) |

---

## API Endpoints

- `GET /api/health` - Backend status and health probe
- `POST /api/auth/login` - Authenticate email & password with BCrypt, returning signed JWT
- `GET /api/auth/verify` - Validate active JWT Bearer token
- `GET /api/admin/test` - Role-protected (`SUPERADMIN`) endpoint
- `GET /api/hospital/test` - Role-protected (`HOSPITAL`) endpoint
- `GET /api/patient/test` - Role-protected (`PATIENT`) endpoint

## Appointment scheduling

Appointments must be booked before 6:00 PM IST on the calendar day before the
appointment. The deadline is enforced for every appointment date.
Each doctor can have 5 or 6 reserved appointments per hospital and date;
the default is 6 and can be configured with
`AEGIS_APPOINTMENTS_DAILY_DOCTOR_CAPACITY`. PENDING and CONFIRMED appointments
reserve capacity, while CANCELLED and REJECTED appointments do not.

Daily doctor appointment summaries include the following day's PENDING and
CONFIRMED appointments and are scheduled between 8:00 PM and 10:00 PM IST.

Hospital staff can record a full-day or partial-day OFF_DUTY rule with a
reason and planned/emergency classification. Each changed rule is audited in
`doctor_unavailability_events`; affected PENDING and CONFIRMED appointments
receive an email through the notification outbox and show a reschedule notice
in the patient portal. Emergency reports are accepted immediately. Apply
`src/main/resources/db/migration/phase8_doctor_unavailability_notifications_mysql.sql`
to MySQL before deploying this change. Email status records SMTP submission,
not confirmed inbox delivery.

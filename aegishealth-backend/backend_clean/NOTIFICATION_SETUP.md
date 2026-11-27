# SMS and voice notification setup

Appointment SMS, WhatsApp and voice notifications use the existing Twilio account integration. A database-backed `notifications` outbox records one idempotent attempt per appointment event and channel. Email booking/outcome notifications are dispatched only after the appointment transaction commits.

## Daily doctor appointment emails

The backend sends each eligible doctor a separate HTML summary from 12:00 AM through 1:55 AM using the `Asia/Kolkata` timezone. The scheduler checks at 00:00 and every five minutes through 01:55. Automatic doctor email delivery is disabled by default; `AEGIS_DAILY_DOCTOR_EMAIL_ENABLED` defaults to `false` and must be explicitly set to `true` to opt in. Each execution targets the next IST calendar date (the half-open interval from tomorrow's midnight to the following midnight) and includes only `PENDING` and `CONFIRMED` appointments assigned to that doctor's `(hospitalId, doctorId)` profile. Legacy appointments without a doctor ID are included only when their hospital and case-insensitive doctor name identify exactly one profile. Doctors without an assigned valid email are recorded as `SKIPPED`; hospital email addresses are never used as substitutes. Empty appointment groups are recorded as skipped and do not produce empty emails.

For local development, activate the `local` Spring profile. It keeps patient notification outbox dispatch and appointment reminders disabled, while daily doctor email remains disabled unless `AEGIS_DAILY_DOCTOR_EMAIL_ENABLED=true` is explicitly supplied. This profile does not select an isolated database: the datasource still comes from the regular database configuration. Do not opt in against a database containing real doctor addresses unless you intend to send real summaries. The live SMTP test is a separate H2-only test and does not require enabling this scheduler.

The scheduler also performs a next-day catch-up when the application starts with daily delivery enabled. If the run record for today's appointments is absent, startup records that appointment date as `MISSED` rather than sending an outdated summary; the catch-up targets tomorrow. Starting the normal backend with the opt-in enabled can therefore send emails to real doctors even if startup is outside the scheduled window. Keep the opt-in unset/false until the database, recipients, SMTP sender, and approval to send have been verified.

Hospital users can set a doctor's email for their own hospital with the authenticated endpoint:

```http
PUT /api/hospital/doctors/{doctorId}/email
Content-Type: application/json

{"email":"doctor@example.org"}
```

The hospital doctor directory retrieves the persisted address for an authenticated hospital user with:

```http
GET /api/hospital/doctors/{doctorId}/email
```

The response contains `hospitalId`, `doctorId`, `doctorName`, and `email`; `email` is `null` until configured. The backend derives the hospital from the authenticated account and only returns a doctor profile belonging to that hospital.

Back up the database, then apply [`phase5_daily_doctor_emails_mysql.sql`](./src/main/resources/db/migration/phase5_daily_doctor_emails_mysql.sql), [`phase6_daily_doctor_email_reliability_mysql.sql`](./src/main/resources/db/migration/phase6_daily_doctor_email_reliability_mysql.sql), and [`phase7_daily_doctor_email_run_leases_mysql.sql`](./src/main/resources/db/migration/phase7_daily_doctor_email_run_leases_mysql.sql) in that order to an existing MySQL database before deploying these changes. These SQL migrations are manual; do not apply them to production without the usual review and backup. Phase 6 adds recipient/count/attempt/delivery-lease/SMTP tracking columns and the persistent `doctor_daily_email_runs` table. Phase 7 adds the run-level lease token and expiry columns required for atomic daily run ownership.

The daily job uses `0 */5 0-1 * * *` in `Asia/Kolkata`, covering 00:00 through 01:55. Each trigger targets the next IST calendar date; persisted run and doctor/date claims use that appointment date to prevent duplicates. A doctor skipped earlier in the window can be processed if appointments or a valid recipient become available. On startup, the backend records today's appointment date as `MISSED` if the prior night's run record is absent, does not send that outdated schedule, and catches up tomorrow's appointments. Existing `SENT` delivery records prevent resending, while previously untracked/skipped doctors for tomorrow can be handled. Retry processing separately checks outstanding delivery records for today's and tomorrow's appointment dates, using an independent run claim for each date.

Each daily run is claimed atomically with a random lease token and an expiring lease (`aegis.daily-doctor-email.run-lease-duration-ms`, default 15 minutes). A live lease blocks another scheduler instance; an expired or unowned non-MISSED run can be reclaimed by a conditional database update. Renewals and final status updates require the current token and an unexpired lease, so a stale owner cannot overwrite a newer owner's status. Run-level ownership is separate from each doctor's unique `(hospital_id, doctor_id, appointment_date)` delivery key and delivery lease. Failed transient attempts are retried asynchronously by the five-minute retry job with a five-minute default backoff, up to `aegis.daily-doctor-email.max-attempts` (default 3 attempts total). Known permanent errors are not retried. A `SKIPPED` row stores a non-sensitive reason such as `NO_ELIGIBLE_APPOINTMENTS`, `MISSING_OR_INVALID_RECIPIENT_EMAIL`, or `HOSPITAL_RECORD_NOT_FOUND`; a later window trigger can atomically claim a skipped row if the doctor becomes eligible. Runs with eligible appointments that remain skipped are `PARTIAL`; a date with no eligible appointments is `SKIPPED`. Expired pre-SMTP `PENDING` claims can be reclaimed while attempts remain; expired `SUBMITTING` claims become `UNKNOWN` and require manual reconciliation rather than an automatic resend.

SMTP submission and the database update are separate operations. A `SENT` delivery means `JavaMailSender.send()` returned successfully; it does not prove inbox delivery. If the process crashes after SMTP accepts a message but before the database records `SENT`, the lease expiry marks the attempt `UNKNOWN` and prevents an automatic resend to minimize duplicate risk. Exactly-once delivery across this failure window is not possible without provider-side idempotency or mailbox reconciliation. Persistent run status (`RUNNING`, `COMPLETED`, `PARTIAL`, `FAILED`, or `MISSED`) records the date-level job outcome separately from per-doctor SMTP status.

The hospital doctor screen displays email addresses retrieved from the backend and lets authorized hospital administrators update them. The frontend keeps the saved email only in page state; it retrieves the persisted value again when the screen is opened.

### Opt-in live email verification (synthetic data only)

`LiveDailyDoctorAppointmentEmailTest` is an explicit Maven test, not a public endpoint or a scheduler setting. It is disabled unless `-Daegis.daily-email.live-test=true` is supplied. When enabled, it uses an isolated in-memory H2 database, creates only synthetic doctor/patient/appointment records, and sends one message only to `AEGIS_DAILY_EMAIL_TEST_RECIPIENT`. It does not read the configured application database or load production doctor profiles. It does not change the production midnight cron.

Use an authorized test mailbox. Configure `AEGIS_DAILY_EMAIL_TEST_RECIPIENT`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL` in the test process environment using your secret manager or secure local environment. Do not put credentials in the Maven command, source files, screenshots, or logs. From `backend_clean`, run only when you intentionally approve sending one test message:

```powershell
mvn -Dtest=LiveDailyDoctorAppointmentEmailTest -Daegis.daily-email.live-test=true test
```

The test logs synthetic appointment counts, generation outcome, SMTP outcome, and delivery tracking status without logging patient names/reasons or SMTP credentials. A successful `JavaMailSender.send()` and a `SENT` tracking record mean SMTP submission succeeded; they do not prove inbox delivery. The SMTP `Message-ID` is logged when the mail provider/client makes it available. Open the configured test mailbox to verify receipt, sender, subject, and received time. Capture screenshots directly from the received message, including the message header and full appointment body (use multiple screenshots if necessary); only synthetic patient records are used. No mailbox access or screenshot is automated by this test.

Appointment `LocalDateTime` values contain no offset or zone in the database. The application treats them as IST wall-clock values for booking/date selection; the daily job selects `[date.atStartOfDay(), nextDate.atStartOfDay())` using the Asia/Kolkata calendar date and formats stored local times as IST. No database-wide timestamp conversion is performed by this test.

## Database changes

Back up the MySQL database, then apply [`phase3_notifications_mysql.sql`](./src/main/resources/db/migration/phase3_notifications_mysql.sql) once before deploying. Existing patients receive `false` for every new consent flag; existing notifications retain their rows and get null provider/idempotency values plus zero attempts. The SQL migration is manual because the project does not use Flyway. Production disables Hibernate schema generation with `spring.jpa.hibernate.ddl-auto=none`; apply reviewed SQL migrations manually. `spring.jpa.hibernate.ddl-auto=update` remains enabled for local development.

No appointment or user records are deleted or rewritten. The new notification lifecycle values fit the existing `VARCHAR(20)` status column. The unique nullable idempotency key is safe for existing notification rows, which receive null.

## Environment and safe mode

Set configuration in the backend process environment; do not put credentials in `application.properties` or source control. `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL` are required for sending. The sender must be verified with Brevo. `SMTP_HOST` and `SMTP_PORT` default to Brevo's SMTP relay and port 587.

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/caresync?useSSL=false&serverTimezone=Asia/Kolkata&allowPublicKeyRetrieval=true"
$env:DB_USERNAME = "your-database-user"
$env:DB_PASSWORD = "your-database-password"
$env:SMTP_USERNAME = "your-brevo-smtp-login"
$env:SMTP_PASSWORD = "your-brevo-smtp-key"
$env:SMTP_FROM_EMAIL = "your-verified-sender@example.org"
$env:AEGIS_NOTIFICATIONS_DEMO_MODE = "true"
```

For local development on Windows, prefer `.\run-backend-with-email.ps1`: it prompts for missing SMTP login and verified sender values, reads the SMTP key through a secure prompt, and can save the key encrypted with Windows DPAPI under `%USERPROFILE%\.aegishealth\brevo-smtp-key.dpapi` (outside the project, decryptable only by the same Windows user on that machine). The script loads the key into the backend process environment only while Spring runs, then restores the prior environment when it exits. Use `.\run-backend-with-email.ps1 -UpdateSmtpKey` to replace the locally saved key after revoking or rotating it. Run the script from PowerShell in `backend_clean`; starting Spring directly from an IDE requires configuring the same environment variables separately.

If any required SMTP value is absent, email sending is skipped with a configuration error that names the missing environment-variable configuration without logging credentials, recipients, or message content. Configure secrets through the deployment platform's secret manager/environment injection; never add them to source files, command-line arguments, logs, or chat.

When no `AEGIS_JWT_SECRET` is supplied in a local development profile, the backend generates a random 256-bit secret and persists it at `%USERPROFILE%\.aegishealth\jwt.secret`. It reuses that secret across restarts, so local JWTs continue to work. Production must set `AEGIS_JWT_SECRET` to a unique random value of at least 32 bytes and activate the `prod` or `production` profile; the application fails fast if it is absent. Do not copy the local key into source control or use it in production.

Demo mode is enabled by default and records opted-in SMS/WhatsApp/voice messages as `SIMULATED`; it does not contact Twilio. To send real messages, configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM` (if used), `TWILIO_VOICE_FROM`, and `TWILIO_CALLBACK_BASE_URL`, then explicitly set `AEGIS_NOTIFICATIONS_DEMO_MODE=false`. The callback base URL must be the public HTTPS origin reachable by Twilio, without a path suffix. Configure SMTP separately with `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM_EMAIL`.

The earlier source configuration contained provider and JWT credentials. Rotate those credentials and review the repository history for copies; moving them to environment variables does not invalidate already exposed values.

Twilio status callbacks are registered by the backend and exposed at:

- `POST /api/notifications/webhooks/twilio/sms` (also handles WhatsApp message statuses)
- `POST /api/notifications/webhooks/twilio/voice`

They are public routes only in the sense that Twilio can reach them; every request is checked against `X-Twilio-Signature` using the configured auth token and exact callback URL. Configure TLS and the public origin correctly or callbacks will be rejected.

Retry behavior is bounded by `aegis.notifications.max-attempts` (default 3) with `aegis.notifications.retry-delay-minutes` (default 30). Failed SMS/WhatsApp attempts and failed, busy, or unanswered voice attempts are eligible, only while consent remains enabled; reminder retries are discarded if the appointment is no longer confirmed. Calls are made outside the booking request. As with any external provider, a process crash after provider acceptance but before recording its response can result in an at-least-once retry; Twilio does not provide exactly-once delivery for this operation.

## API

All patient endpoints require the existing JWT bearer token and derive the patient from its authenticated account. Client-supplied patient IDs are not accepted.

`GET /api/notifications/preferences` returns the current booleans and the last-change timestamp for each consent.

`PUT /api/notifications/preferences` accepts:

```json
{
  "appointmentSmsConsent": true,
  "appointmentVoiceConsent": false,
  "appointmentWhatsAppConsent": false,
  "hospitalAnnouncementConsent": false
}
```

All four booleans are required. Consent defaults to false; changing a preference records its timestamp. Hospital announcement consent is stored for a future announcement workflow; there is currently no such sender.

`GET /api/notifications/my` returns the authenticated patient's history, including type/channel/status, a masked recipient, attempt count and timestamps. Message body, full recipient and provider SID are not exposed.

Delivery status meanings: `QUEUED` and `PROCESSING` are local outbox states; `ACCEPTED` means Twilio accepted the request but delivery is not confirmed; `DELIVERED` is a confirmed SMS/WhatsApp callback; `COMPLETED`, `NO_ANSWER`, and `BUSY` are voice callback results; `SIMULATED` is a demo-only record; `FAILED` and `SKIPPED` represent provider errors and ineligibility/configuration/consent respectively.

## Run and verify

1. Apply the MySQL migration and set environment variables. Keep demo mode on for initial testing.
2. Start the Spring Boot backend from `backend_clean` and start the React frontend from `frontend_clean`.
3. Sign in as a patient, open Notifications, opt in to the desired channels, and save. A valid E.164 phone number (for example `+14155550123`) is required for SMS, WhatsApp and voice.
4. Create a future appointment. The backend creates channel-specific outbox records in the same transaction; with demo mode on, eligible messages become `SIMULATED`. Confirmed appointments queue reminders at the existing 24-hour, 12-hour and 5-hour windows; the 5-hour milestone remains SMS-only.
5. With real delivery enabled, verify provider acceptance and then callback status in the drawer. Test invalid callback signatures and opt-out by revoking consent before dispatch.

Automated tests cover opt-out and invalid-number suppression, demo mode without provider calls, provider delivery status updates, the bounded retry query, rejection of a forged Twilio signature, authenticated patient preference changes, non-patient authorization, masked patient history, and the existing booking/overlap suite. They do not contact Twilio or exercise a live MySQL deployment.

There is no authoritative backend emergency model, recipient registry or authorized emergency dispatch endpoint in this project. This phase deliberately does not turn the frontend's crisis mock data into live hospital or patient messaging.

Run the backend suite with `mvn test` and the frontend production build with `npm run build`. The frontend's existing `npm run lint` command may still report unrelated pre-existing TypeScript diagnostics in other screens.

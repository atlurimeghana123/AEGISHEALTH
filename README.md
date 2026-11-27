# 🏥 AegisHealth
### Event-Conditioned AI-Driven Healthcare Intelligence

**AegisHealth** is an AI-powered healthcare and hospital management platform designed to improve patient care, hospital coordination, appointment management, and healthcare resource management through an integrated digital system.

---

## 📌 Project Overview

AegisHealth aims to connect patients, hospitals, doctors, and administrators through a centralised healthcare management platform.

The system provides patient services, hospital management, doctor scheduling, appointment booking, emergency assistance, prescription management, and automated doctor appointment email notifications.

The platform focuses on improving healthcare accessibility, operational efficiency, and coordination between patients and healthcare providers.

## 🎯 Project Objectives

- Simplify hospital and patient management.
- Enable patients to discover nearby hospitals.
- Provide efficient doctor appointment booking.
- Manage doctor availability and working schedules.
- Improve communication between patients and hospitals.
- Automate daily doctor appointment summaries through email.
- Support centralized hospital administration.
- Improve healthcare resource coordination.

## 🛠️ Technologies Used

### Frontend
- React.js
- TypeScript
- HTML5
- CSS3
- JavaScript

### Backend
- Java 21
- Spring Boot 3.2.5
- Spring Data JPA
- Spring Security
- REST APIs
- JWT Authentication

### Database
- MySQL
- Hibernate ORM
- Database migrations

### Integrations and Services
- SMTP Email Service (Brevo)
- Twilio integration for SMS, WhatsApp, and voice notifications
- GPS-based location services

### Development Tools
- Visual Studio Code
- Git
- GitHub
- GitHub Desktop
- MySQL Workbench
- Apache Maven

## 👥 User Roles

AegisHealth supports three primary user roles.

### 1. Patient Module
- Patient registration and login.
- Patient dashboard.
- Find nearby hospitals.
- Book doctor appointments.
- View appointment history.
- Manage prescriptions.
- Access emergency services.
- Receive notifications.
- AI-powered patient assistance.

### 2. Hospital Module
- Hospital registration and management.
- Hospital dashboard.
- Doctor management.
- Doctor roster management.
- Weekly doctor schedule management.
- Doctor availability configuration.
- Appointment management.
- Patient coordination.
- Hospital notifications.

### 3. SuperAdmin Module
- Centralized hospital administration.
- Hospital approval and rejection.
- Hospital account management.
- Administrative oversight.
- Healthcare network management.

## 🩺 Core Features

### Hospital Discovery
- Nearby hospital discovery.
- GPS-based location support.
- Location-based hospital search.
- Hospital approval status management.

### Appointment Management
- Doctor-based appointment booking.
- Hospital-specific doctor selection.
- Appointment availability validation.
- Prevention of conflicting appointments.
- Appointment status management.
- Support for pending, confirmed, cancelled, and rejected appointments.

### Doctor Scheduling
- Weekly recurring doctor schedules.
- Working-hour management.
- Doctor availability periods.
- Date-specific schedule overrides.
- Off-duty and surgery-related availability restrictions.
- Appointment slot validation.

### Automated Doctor Email Notifications

AegisHealth includes an automated daily doctor appointment email notification system.

The system is designed to:
- Identify doctors with scheduled appointments.
- Retrieve their upcoming appointment information.
- Generate daily appointment summary emails.
- Include appointment counts.
- Provide patient names, appointment reasons, timings, hospital details, and appointment statuses.
- Track email delivery and retry states.

Email notifications are designed to help doctors prepare for their upcoming appointments.

### Emergency Management
- Emergency-related patient services.
- Hospital coordination.
- Healthcare assistance.

### Prescription Management
- Patient prescription access.
- Prescription information management.

## 🏗️ Project Structure

```text
AEGISHEALTH/
│
├── aegishealth-backend/
│   └── backend_clean/
│       ├── src/
│       │   ├── main/
│       │   │   ├── java/
│       │   │   │   └── org/aegishealth/backend/
│       │   │   └── resources/
│       │   └── test/
│       │
│       ├── pom.xml
│       └── README.md
│
├── frontend_clean/
│   ├── src/
│   ├── public/
│   └── package.json
│
└── .gitignore
```

## ⚙️ Installation and Setup

### Prerequisites

Install the following:

- Java JDK 21
- Node.js and npm
- MySQL Server
- Apache Maven
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd AEGISHEALTH
```

### 2. Configure the Database

Create a MySQL database:

```sql
CREATE DATABASE caresync;
```

Configure your database connection in your local backend configuration.

Set the database URL, username, and password using your local environment configuration.

### 3. Run the Backend

Navigate to:

```bash
cd aegishealth-backend/backend_clean
```

Run:

```bash
mvn spring-boot:run
```

### 4. Run the Frontend

Open another terminal:

```bash
cd frontend_clean
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

The frontend and backend will run separately. Configure the frontend API connection to point to the backend server.

## 🔐 Security Features

- JWT-based authentication.
- Role-based access control.
- Password hashing using BCrypt.
- Hospital access restrictions.
- Appointment conflict validation.
- Production-specific initial account password handling.
- Protection of sensitive configuration and credentials.

**Important:** Never upload database passwords, SMTP credentials, JWT secrets, API keys, or other sensitive configuration values to GitHub.

## 🧪 Testing

The backend includes automated tests for application functionality and production-specific database seeding behavior.

Run backend tests using:

```bash
mvn test
```

## 🚀 Future Enhancements

- Advanced AI-driven healthcare intelligence.
- Predictive healthcare resource management.
- Enhanced emergency response coordination.
- Advanced patient analytics.
- Improved hospital resource optimization.
- Expanded healthcare notification services.

## 🎓 Project Information

**Project Name:** AegisHealth

**Project Domain:** Healthcare Management System

**Project Category:** AI-Driven Healthcare Intelligence

**Architecture:** React Frontend + Spring Boot Backend + MySQL Database

**Primary Objective:** Improving healthcare coordination, patient accessibility, hospital management, and operational efficiency through intelligent digital solutions.

---

## 📄 License

This project is maintained as a private repository. All rights are reserved by the project owner unless otherwise specified.

---

**AegisHealth – Smarter Healthcare. Better Coordination. Improved Patient Care.**

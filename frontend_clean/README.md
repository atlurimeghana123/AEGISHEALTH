# Event-Conditioned AI-Driven Healthcare Resource Management System

A production-grade, event-conditioned healthcare operations and disaster resource allocation platform built with React 18, TypeScript, Tailwind CSS, Lucide icons, and intelligent AI inference engines.

---

## 🏗️ Architecture & Project Structure

The project is structured into clear architectural domains for frontend views, state/auth & data persistence, AI prediction services, and emergency orchestration:

```
├── src/
│   ├── components/                 # Shared UI & Interactive Services
│   │   ├── Navbar.tsx              # Top navigation bar with active incident banner & role indicators
│   │   ├── PatientAIChatbot.tsx    # Intelligent clinical triage chatbot with syndromic clustering
│   │   ├── PipelineExecutionModal.tsx # 4-Phase automated disaster policy execution modal
│   │   ├── NotificationDrawer.tsx  # SMS & Email idempotent notification audit drawer
│   │   ├── WeatherCrisisBanner.tsx # Live Open-Meteo crisis alert ribbon
│   │   ├── StatCard.tsx            # High-density operational KPI telemetry cards
│   │   └── ...
│   │
│   ├── context/                    # Central State, Persistence & RBAC Store
│   │   └── AppContext.tsx          # Single source of truth:
│   │                               #   • Role-Based Access Control (SUPERADMIN, HOSPITAL, PATIENT)
│   │                               #   • LocalStorage durable persistence (hospitals, beds, audits)
│   │                               #   • Hospital accreditation verification & approval queue
│   │                               #   • Automated policy pipeline execution orchestrator
│   │                               #   • Idempotent dual-channel notifications (SMS/Email)
│   │
│   ├── data/                       # Database Initialization & Master Schemas
│   │   └── mockData.ts             # 7 Regional hospital nodes, baseline ICU/Beds/Ventilators,
│   │                               # 10 clinical doctors per hospital, master users & credentials
│   │
│   ├── utils/                      # AI & Mathematical Inference Services
│   │   └── engine.ts               # Core AI Decision Tree / Random Forest surge inference engine,
│   │                               # Haversine spatial geodesic distance calculator & ETA matrix
│   │
│   ├── views/                      # Role-Scoped Frontend Views
│   │   ├── LandingPage.tsx         # Public landing page with problem overview, AI architecture,
│   │   │                           # hospital network grid, and instant login portal triggers
│   │   ├── auth/
│   │   │   └── LoginPage.tsx       # Multi-role authentication console with 1-click demo accounts
│   │   ├── admin/                  # SuperAdmin Incident Command
│   │   │   ├── AdminDashboard.tsx  # Real-time regional telemetry, GIS map, and surge analytics
│   │   │   ├── AdminHospitals.tsx  # Hospital accreditation approval queue ("SuperAdmin OK")
│   │   │   ├── AdminEvents.tsx     # Meteorological and epidemic scenario simulator
│   │   │   └── AdminAudits.tsx     # Cryptographic audit ledger & compliance logs
│   │   ├── hospital/               # Hospital Operations Console
│   │   │   ├── HospitalDashboard.tsx  # Live ICU/General bed, ventilator & ambulance allocations
│   │   │   ├── HospitalResources.tsx  # Inventory management & mutual-aid request dispatcher
│   │   │   ├── HospitalDoctors.tsx    # Shift management & clinical on-duty rosters
│   │   │   ├── HospitalAppointments.tsx # Policy-intercepted appointment schedule
│   │   │   └── HospitalEmergencies.tsx # Trauma intake & diversion management
│   │   └── patient/                # Patient Care & Emergency Portal
│   │       ├── PatientDashboard.tsx   # Personal appointments, health timeline & status
│   │       ├── PatientHospitals.tsx   # Regional hospital directory with live bed availability
│   │       ├── PatientAppointments.tsx # Smart booking with automated crisis deferral checks
│   │       └── PatientEmergency.tsx   # 1-Click SOS GPS dispatch with automated sanctuary diversion
│   │
│   ├── types.ts                    # Strict TypeScript definitions & domain interfaces
│   ├── App.tsx                     # Top-level routing, route protection & modal manager
│   ├── main.tsx                    # Application bootstrap
│   └── index.css                   # Global Tailwind CSS styles
│
├── package.json                    # Project dependencies & npm run scripts
├── vite.config.ts                  # Vite build & dev server configuration
└── metadata.json                   # Application metadata & platform permissions
```

---

## 🚀 How to Run the Project

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```
The application will launch and be accessible at:
```
http://localhost:3000
```

### 3. Build for Production
```bash
npm run build
```
Production static assets will be compiled into the `dist/` directory.

---

## 🔑 Pre-Configured Demo Credentials

The platform includes full 3-role Role-Based Access Control (RBAC). You can either click the **1-Click Quick Fill** buttons on the login page or enter the credentials manually:

### 1. Incident Command Authority (SuperAdmin)
- **Email**: `admin@aegishealth.org`
- **Password**: `SuperAdmin@2026`
- **Role Capabilities**: Manage regional hospital grid, approve pending hospital registrations, simulate cyclones/epidemics, run the 4-Phase automated policy pipeline, and inspect immutable audit ledgers.

### 2. Hospital Operations (7 Regional Hospital Nodes)
All 7 hospitals have approved, active accounts:
1. **Metro Apex General Hospital** (Level-1 Trauma): `hosp_1@aegishealth.org` / `MetroApex@2026`
2. **St. Jude Memorial Care** (Pediatric & Crisis): `hosp_2@aegishealth.org` / `StJude@2026`
3. **Apollo Regional Health Sciences** (Quaternary): `hosp_3@aegishealth.org` / `ApolloReg@2026`
4. **City Trauma & Infectious Disease** (Epidemic Center): `hosp_4@aegishealth.org` / `CityTrauma@2026`
5. **Highland Suburban Medical Center** (Ambulatory Divert): `hosp_5@aegishealth.org` / `Highland@2026`
6. **Bayfront Community Clinic & Maternity** (Primary): `hosp_6@aegishealth.org` / `Bayfront@2026`
7. **Tambaram Apex Trauma & Critical Care** (South Corridor): `hosp_7@aegishealth.org` / `Tambaram@2026`

### 3. Patient Care & AI Triage
- **Email**: `patient@aegishealth.org`
- **Password**: `Patient@2026`
- **Role Capabilities**: Access intelligent clinical triage chatbot, explore real-time bed availability, book appointments with crisis policy protection, and trigger 1-Click SOS emergency ambulance dispatch.

### 4. Pending Hospital Accreditation Workflow
- A pre-staged unapproved hospital (**Velachery Multi-Specialty Health City**) is initialized in `PENDING` state.
- Attempting to log into a pending hospital node is blocked by security policy until the SuperAdmin approves the registration in the **SuperAdmin Hospital Accreditation Queue**.

---

## 🧠 Core System Capabilities

1. **Event-Conditioned AI Surge Prediction**: Evaluates meteorological factors (wind speed, precipitation, heat index) and disease clusters using a Random Forest ensemble model to forecast ER admissions and bed deficits up to 48 hours in advance.
2. **4-Phase Automated Policy Pipeline**: Automatically converts non-critical beds into ICU capacity, defers elective checkups during high surges, balances ambulances across hospitals, and dispatches automated SMS/email alerts.
3. **1-Click SOS GPS Emergency Dispatch**: Calculates geodesic distance and ETA to the closest capable hospital and automatically diverts patients if the target facility's ICU is saturated.
4. **Patient AI Triage Chatbot**: Evaluates patient symptoms against emergency red flags, categorizes urgency (Critical, Urgent, Routine), and syncs syndromic surveillance telemetry directly with the regional incident command dashboard.
5. **Immutable Cryptographic Audit Trail**: Tracks every bed adjustment, status override, and automated policy trigger with actor identification, timestamp, and delta logging.

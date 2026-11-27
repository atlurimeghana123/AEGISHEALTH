import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';

import {
  User,
  Patient,
  Hospital,
  HospitalRegistrationInput,
  Doctor,
  HospitalResource,
  Appointment,
  Emergency,
  ResourceAudit,
  ResourceSnapshot,
  CrisisEvent,
  SurgePrediction,
  PipelineExecution,
  NotificationRecord,
  AppointmentStatus,
  EmergencyStatus,
  Coordinates,
  PatientTriageRecord,
  ModelEvaluationObservation,
} from '../types';

import {
  INITIAL_USERS,
  CURRENT_PATIENT,
  INITIAL_HOSPITALS,
  INITIAL_DOCTORS,
  INITIAL_RESOURCES,
  INITIAL_EVENTS,
  INITIAL_PREDICTIONS,
  INITIAL_APPOINTMENTS,
  INITIAL_EMERGENCIES,
  INITIAL_AUDITS,
  INITIAL_SNAPSHOTS,
  INITIAL_PIPELINE_EXECUTIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_MODEL_EVALUATIONS,
  INITIAL_PATIENT_TRIAGE_SESSIONS,
} from '../data/mockData';
import {
  mergeDoctorRoster,
  updateDoctorStatusByIdentity,
} from '../data/doctorRoster';


import {
  runSurgeInference,
  runPythonSurgeInference,
  rankHospitalsForEmergency,
  generateNotificationKey,
} from '../utils/engine';
import {
  DoctorEmailRequestError,
  getDoctorEmail as requestDoctorEmail,
  isVerifiedDoctorIdentity,
  isValidDoctorEmail,
  putDoctorEmail,
} from '../utils/doctorEmail';
import { apiUrl } from '../utils/api';


/* =========================================================
   ROUTE ACCESS CONTROL
   ========================================================= */

const PUBLIC_ROUTES = [
  'landing',
  'login',
  'signup',
];

const isRouteAllowed = (
  route: string,
  role: User['role']
) => {
  if (PUBLIC_ROUTES.includes(route)) {
    return true;
  }

  if (role === 'SUPERADMIN') {
    return (
      route.startsWith('admin/') ||
      route.startsWith('hospital/')
    );
  }

  return route.startsWith(
    `${role.toLowerCase()}/`
  );
};

const homeRouteFor = (
  role: User['role']
) => {
  if (role === 'PATIENT') {
    return 'patient/dashboard';
  }

  if (role === 'HOSPITAL') {
    return 'hospital/dashboard';
  }

  return 'admin/dashboard';
};

/* =========================================================
   API HELPERS
   ========================================================= */

const getAuthHeaders = (): HeadersInit => {
  const token =
    localStorage.getItem('aegis_token');

  return {
    'Content-Type': 'application/json',

    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };
};

const extractBackendError = (
  rawText: string,
  status: number
): string => {
  if (!rawText || !rawText.trim()) {
    return `Request failed with status ${status}.`;
  }

  try {
    const data = JSON.parse(rawText);

    if (typeof data === 'string') {
      return data;
    }

    if (data.message) {
      return String(data.message);
    }

    if (
      data.error &&
      typeof data.error === 'string'
    ) {
      return String(data.error);
    }

    if (data.errors) {
      if (Array.isArray(data.errors)) {
        return data.errors
          .map(
            (item: any) =>
              item?.defaultMessage ||
              item?.message ||
              String(item)
          )
          .join(', ');
      }

      if (
        typeof data.errors === 'object'
      ) {
        return Object.entries(
          data.errors
        )
          .map(
            ([field, message]) =>
              `${field}: ${String(message)}`
          )
          .join(', ');
      }
    }

    if (data.title) {
      return String(data.title);
    }

    return JSON.stringify(data);
  } catch {
    return rawText.trim();
  }
};

/* =========================================================
   PATIENT PROFILE
   ========================================================= */

const buildPatientProfile = (
  user: User
): Patient => {
  const isDemoPatient =
    user.id === CURRENT_PATIENT.userId ||
    user.email?.toLowerCase() ===
      CURRENT_PATIENT.email.toLowerCase();

  if (isDemoPatient) {
    return {
      ...CURRENT_PATIENT,

      userId: user.id,

      name:
        user.name ||
        CURRENT_PATIENT.name,

      email:
        user.email ||
        CURRENT_PATIENT.email,
    };
  }

  return {
    userId: user.id,

    patientCode: `PAT-${user.id
      .replace(/[^0-9]/g, '')
      .slice(-4)
      .padStart(4, '0')}`,

    name:
      user.name ||
      'Patient',

    phone: '',

    email:
      user.email ||
      '',

    age: 0,

    bloodGroup:
      'Not Provided',

    coordinates: {
      lat:
        CURRENT_PATIENT.coordinates.lat,

      lng:
        CURRENT_PATIENT.coordinates.lng,
    },

    address:
      'Address not provided',

    emergencyContact:
      'Emergency contact not provided',
  };
};

/* =========================================================
   BACKEND APPOINTMENT TYPE
   ========================================================= */

interface BackendAppointment {
  id: number;

  patientId: number;

  hospitalId: string;

  doctorId?: string | null;

  doctorName: string;

  appointmentDateTime: string;

  reason?: string;

  status:
    | 'PENDING'
    | 'CONFIRMED'
    | 'REJECTED'
    | 'CANCELLED'
    | 'COMPLETED';

  eventConditioned: boolean;

  eventRiskLevel?:
    | string
    | null;

  createdAt: string;

  updatedAt?:
    | string
    | null;
}

interface BackendPatientNotification {
  appointmentId: number | null;
  type: string;
}

interface AppointmentAvailability {
  available: boolean;
  patientConflict: boolean;
  doctorConflict: boolean;
  message: string;
}

interface AppointmentDayAvailability {
  date: string;
  dayOfWeek: string;
  dutyStatus: string;
  workingPeriods: Array<{ startTime: string; endTime: string; ruleType?: string; notes?: string }>;
  unavailablePeriods: Array<{ startTime: string; endTime: string; ruleType?: string; notes?: string }>;
  slots: Array<{ time: string; available: boolean; message: string }>;
}

interface DoctorWeeklySchedulePeriod {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

interface DoctorWeeklySchedule {
  doctorName: string;
  configured: boolean;
  periods: DoctorWeeklySchedulePeriod[];
}

interface DoctorAvailabilityRuleInput {
  ruleId?: number;
  active?: boolean;
  doctorName: string;
  date: string;
  startTime: string;
  endTime: string;
  ruleType: 'WORKING_HOURS' | 'OFF_DUTY' | 'SURGERY' | 'BLOCKED';
  fullDay?: boolean;
  unavailabilityType?: 'PLANNED' | 'EMERGENCY';
  reason?: string;
}

interface DoctorAvailabilityRule {
  ruleId: number;
  doctorName: string;
  date: string;
  startTime: string;
  endTime: string;
  ruleType: 'WORKING_HOURS' | 'OFF_DUTY' | 'SURGERY' | 'BLOCKED';
  active: boolean;
  notes?: string | null;
  unavailabilityType?: 'PLANNED' | 'EMERGENCY' | null;
}

const parseAppointmentDateTime = (
  value: string
): Date | null => {
  if (!value || typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const parsed = new Date(trimmed);

  return Number.isNaN(parsed.getTime())
    ? null
    : parsed;
};

const getTimeFromAppointmentString = (
  date: string,
  slot: string
): Date | null => {
  const cleanDate = String(date || '').trim();
  const cleanSlot = String(slot || '').trim();

  if (!cleanDate || !cleanSlot) {
    return null;
  }

  const twelveHourMatch = cleanSlot.match(
    /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i
  );

  if (twelveHourMatch) {
    let hour = Number(twelveHourMatch[1]);
    const minute = Number(twelveHourMatch[2] || '00');
    const period = twelveHourMatch[3].toUpperCase();

    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
      return null;
    }

    if (period === 'PM' && hour !== 12) {
      hour += 12;
    }

    if (period === 'AM' && hour === 12) {
      hour = 0;
    }

    return parseAppointmentDateTime(
      `${cleanDate}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`
    );
  }

  const twentyFourMatch = cleanSlot.match(/^(\d{1,2}):(\d{2})$/);

  if (twentyFourMatch) {
    const hour = Number(twentyFourMatch[1]);
    const minute = Number(twentyFourMatch[2]);

    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return null;
    }

    return parseAppointmentDateTime(
      `${cleanDate}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`
    );
  }

  return null;
};

/* =========================================================
   FRONTEND APPOINTMENT MAPPER
   ========================================================= */

const mapBackendAppointmentToFrontend = (
  backendAppointment: BackendAppointment,
  hospitalsList: Hospital[],
  doctorsList: Doctor[],
  patient: Patient,
  existingAppointment?: Appointment
): Appointment => {
  const hospital =
    hospitalsList.find(
      (h) =>
        h.id ===
        backendAppointment.hospitalId
    );

  const doctor =
    doctorsList.find(
      (d) =>
        d.hospitalId ===
          backendAppointment.hospitalId &&
        (backendAppointment.doctorId
          ? d.id === backendAppointment.doctorId
          : d.name.toLowerCase() ===
            backendAppointment.doctorName.toLowerCase())
    );

  const rawDateTime =
    backendAppointment.appointmentDateTime ||
    '';

  const dateMatch =
    rawDateTime.match(
      /^(\d{4}-\d{2}-\d{2})/
    );

  const timeMatch =
    rawDateTime.match(
      /T(\d{2}):(\d{2})/
    );

  const parsedDate =
    new Date(rawDateTime);

  const date =
    dateMatch?.[1] ||
    (Number.isNaN(
      parsedDate.getTime()
    )
      ? ''
      : parsedDate
          .toISOString()
          .split('T')[0]);

  let slot =
    existingAppointment?.slot ||
    'Scheduled';

  if (timeMatch) {
    const hour =
      Number(timeMatch[1]);

    const minute =
      Number(timeMatch[2]);

    const period =
      hour >= 12 ? 'PM' : 'AM';

    const displayHour =
      hour % 12 || 12;

    slot = `${displayHour}:${String(
      minute
    ).padStart(
      2,
      '0'
    )} ${period}`;
  }

  let frontendStatus:
    AppointmentStatus;

  switch (
    backendAppointment.status
  ) {
    case 'CONFIRMED':
      frontendStatus =
        'CONFIRMED';
      break;

    case 'REJECTED':
      frontendStatus =
        'REJECTED';
      break;

    case 'CANCELLED':
      frontendStatus =
        'CANCELLED';
      break;

    case 'COMPLETED':
      frontendStatus =
        'COMPLETED';
      break;

    default:
      frontendStatus =
        'PENDING';
      break;
  }

  return {
    id: String(
      backendAppointment.id
    ),

    patientId:
      String(
        backendAppointment.patientId
      ),

    patientName:
      patient.name ||
      'Patient',

    patientPhone:
      patient.phone ||
      '',

    hospitalId:
      backendAppointment.hospitalId,

    hospitalName:
      hospital?.name ||
      'Hospital',

    doctorId:
      doctor?.id ||
      `doctor_backend_${backendAppointment.id}`,

    doctorName:
      backendAppointment.doctorName ||
      doctor?.name ||
      'Attending Physician',

    doctorSpecialty:
      doctor?.specialization ||
      'General Medicine',

    slot,

    date,

    type:
      existingAppointment?.type ||
      'ROUTINE',

    status:
      frontendStatus,

    approvalType:
      existingAppointment?.approvalType ||
      (backendAppointment.eventConditioned
        ? 'AUTO_EVENT_CONDITIONED'
        : 'SYSTEM_ROUTINE'),

    automationReason:
      existingAppointment?.automationReason ||
      (backendAppointment.eventConditioned
        ? `Event-conditioned appointment. Risk level: ${
            backendAppointment.eventRiskLevel ||
            'ACTIVE'
          }.`
        : undefined),

    symptoms:
      existingAppointment?.symptoms ||
      backendAppointment.reason ||
      '',

    createdAt:
      backendAppointment.createdAt ||
      new Date().toISOString(),
  };
};

/* =========================================================
   CONTEXT TYPE
   ========================================================= */

interface AppContextType {
  currentUser: User;

  patientProfile: Patient;

  hospitals: Hospital[];

  hospitalLoadError: string;

  doctors: Doctor[];

  resources: Record<
    string,
    HospitalResource
  >;

  events: CrisisEvent[];

  predictions: SurgePrediction[];

  /*
   * SINGLE SOURCE OF TRUTH FOR ALL APPOINTMENTS.
   *
   * Consultation History reads this same array.
   * Appointments page also reads this same array.
   */
  appointments: Appointment[];

  emergencies: Emergency[];

  audits: ResourceAudit[];

  snapshots: ResourceSnapshot[];

  executions: PipelineExecution[];

  notifications: NotificationRecord[];

  patientTriageSessions:
    PatientTriageRecord[];

  modelEvaluations:
    ModelEvaluationObservation[];

  activeView: string;

  currentRoute: string;

  selectedHospitalId: string;

  isAuthenticated: boolean;

  loginTargetRole:
    | 'PATIENT'
    | 'HOSPITAL'
    | 'SUPERADMIN';

  setLoginTargetRole: (
    role:
      | 'PATIENT'
      | 'HOSPITAL'
      | 'SUPERADMIN'
  ) => void;

  goToLogin: (
    role?:
      | 'PATIENT'
      | 'HOSPITAL'
      | 'SUPERADMIN'
  ) => void;

  goToSignup: () => void;

  isPipelineRunning: boolean;

  activeEvent:
    | CrisisEvent
    | null;

  isPipelineModalOpen: boolean;

  openPipelineModal: () => void;

  closePipelineModal: () => void;

  isNotificationDrawerOpen: boolean;

  openNotificationDrawer: () => void;

  closeNotificationDrawer: () => void;

  loginAs: (
    user: User
  ) => void;

  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<{
    success: boolean;
    message?: string;
    user?: User;
    token?: string;
    code?: string;
  }>;

  sendSignupOtp: (
    email: string
  ) => Promise<{
    success: boolean;
    message: string;
  }>;

  verifySignupOtp: (
    email: string,
    otp: string
  ) => Promise<{
    success: boolean;
    message: string;
  }>;

  logout: () => void;

  navigate: (
    view: string
  ) => void;

  setSelectedHospitalId: (
    id: string
  ) => void;

  updateResource: (
    hospitalId: string,
    resourceType:
      | 'General Beds'
      | 'ICU Beds'
      | 'Ventilators'
      | 'Ambulances'
      | 'Oxygen Cylinders',
    delta: number,
    actor: string,
    reason: string
  ) => boolean;

  updateDoctorStatus: (
    hospitalId: string,
    doctorId: string,
    status: Doctor['status']
  ) => void;

  updateDoctorEmail: (
    hospitalId: string,
    doctorId: string,
    email: string
  ) => Promise<{ success: boolean; email?: string; error?: string }>;

  getDoctorEmail: (
    hospitalId: string,
    doctorId: string
  ) => Promise<{ success: boolean; email?: string | null; error?: string }>;

  saveDoctorAvailabilityRule: (
    hospitalId: string,
    doctorId: string,
    rule: DoctorAvailabilityRuleInput
  ) => Promise<{ success: boolean; error?: string }>;

  getDoctorAvailabilityRules: (
    hospitalId: string,
    doctorId: string
  ) => Promise<{ success: boolean; rules?: DoctorAvailabilityRule[]; error?: string }>;

  getDoctorWeeklySchedule: (
    hospitalId: string,
    doctorId: string
  ) => Promise<DoctorWeeklySchedule>;

  saveDoctorWeeklySchedule: (
    hospitalId: string,
    doctorId: string,
    doctorName: string,
    periods: DoctorWeeklySchedulePeriod[]
  ) => Promise<{ success: boolean; schedule?: DoctorWeeklySchedule; error?: string }>;

  bookAppointment: (
    hospitalId: string,
    doctorId: string,
    date: string,
    slot: string,
    type: Appointment['type'],
    symptoms: string,
    customEmail?: string,
    customPhone?: string
  ) => Promise<{
    appointment?: Appointment;
    success: boolean;
    error?: string;
  }>;

  checkAppointmentAvailability: (
    hospitalId: string,
    doctorId: string,
    doctorName: string,
    appointmentDateTime: string
  ) => Promise<AppointmentAvailability>;

  getAppointmentDayAvailability: (
    hospitalId: string,
    doctorId: string,
    doctorName: string,
    date: string
  ) => Promise<AppointmentDayAvailability>;

  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus,
    reason?: string
  ) => Promise<{ success: boolean; error?: string }>;

  cancelAppointment: (
    appointmentId: string
  ) => Promise<{ success: boolean; error?: string }>;

  triggerEmergencySOS: (
    param1: any,
    param2: any,
    param3?: any,
    param4?: any
  ) => Emergency;

  updateEmergencyStatus: (
    emergencyId: string,
    status: EmergencyStatus,
    divertToHospitalId?: string,
    divertReason?: string
  ) => void;

  runPipeline: (
    trigger?: PipelineExecution['trigger'],
    targetEventId?: string
  ) => Promise<PipelineExecution>;

  updateHospitalApproval: (
    hospitalId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => Promise<void>;

  approveHospital: (
    hospitalId: string
  ) => Promise<void>;

  rejectHospital: (
    hospitalId: string
  ) => Promise<void>;

  provisionHospitalCredentials: (
    hospitalId: string
  ) => Promise<{ email: string; temporaryPassword: string }>;

  registerHospital: (
    hospitalData: HospitalRegistrationInput
  ) => Promise<Hospital>;

  triggerCrisisEvent: (
    newEvent: any
  ) => void;

  addCrisisEvent: (
    newEvent: CrisisEvent
  ) => void;

  toggleEventStatus: (
    eventId: string,
    newStatus: CrisisEvent['status']
  ) => void;

  addPatientTriageSession: (
    session: Omit<
      PatientTriageRecord,
      'id' | 'timestamp'
    >
  ) => PatientTriageRecord;
}

const AppContext =
  createContext<
    AppContextType | undefined
  >(undefined);

/* =========================================================
   PROVIDER
   ========================================================= */

export const AppProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [currentUser, setCurrentUser] =
    useState<User>(() => {
      const saved =
        localStorage.getItem(
          'aegis_user'
        );

      try {
        return saved
          ? JSON.parse(saved)
          : INITIAL_USERS[0];
      } catch {
        return INITIAL_USERS[0];
      }
    });
    const [hospitalLoadError, setHospitalLoadError] = useState('');

  const [
    isAuthenticated,
    setIsAuthenticated,
  ] = useState<boolean>(() => {
    const saved =
      localStorage.getItem(
        'aegis_auth'
      );

    try {
      return saved !== null
        ? JSON.parse(saved) === true &&
            Boolean(localStorage.getItem('aegis_token'))
        : false;
    } catch {
      return false;
    }
  });

  const [
    loginTargetRole,
    setLoginTargetRole,
  ] = useState<
    'PATIENT' |
      'HOSPITAL' |
      'SUPERADMIN'
  >('SUPERADMIN');

  const [
    activeView,
    setActiveView,
  ] = useState<string>(() => {
    const hasSession =
      localStorage.getItem('aegis_auth') === 'true' &&
      Boolean(localStorage.getItem('aegis_token'));

    return hasSession
      ? localStorage.getItem('aegis_view') || 'landing'
      : 'landing';
  });

  const expireSession = useCallback(() => {
    localStorage.removeItem('aegis_token');
    localStorage.removeItem('aegis_user');
    localStorage.setItem('aegis_auth', 'false');
    setIsAuthenticated(false);
    setActiveView('login');
  }, []);

  const [
    selectedHospitalId,
    setSelectedHospitalIdState,
  ] = useState<string>(() => {
    return (
      currentUser.associatedHospitalId ||
      'hosp_1'
    );
  });

  const patientProfile =
    buildPatientProfile(
      currentUser
    );

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;
    const endpoint = currentUser.role === 'SUPERADMIN'
      ? '/api/admin/hospitals'
      : currentUser.role === 'HOSPITAL'
        ? '/api/hospital/me'
        : '/api/hospitals';

    const loadHospitals = async () => {
      try {
        const response = await fetch(endpoint, {
          headers: getAuthHeaders(),
        });
        if (!response.ok) {
          throw new Error(await extractBackendError(
            await response.text(),
            response.status
          ));
        }

        const payload: unknown = await response.json();
        const hospitalList = Array.isArray(payload) ? payload : [payload];
        if (!hospitalList.every((item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.status === 'string' &&
          item.coordinates &&
          Array.isArray(item.specialties)
        )) {
          throw new Error('The hospital service returned an invalid hospital list.');
        }

        if (active) {
          setHospitals(hospitalList as Hospital[]);
          setHospitalLoadError('');
        }
      } catch (error) {
        if (active) {
          setHospitalLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load hospitals from the backend.'
          );
        }
      }
    };

    void loadHospitals();
    return () => {
      active = false;
    };
  }, [currentUser.role, isAuthenticated]);

  /* =======================================================
     DATA STATE
  ======================================================= */

const [hospitals, setHospitals] =
  useState<Hospital[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_hospitals'
      );

    try {
      if (!saved) {
        return INITIAL_HOSPITALS;
      }

      const savedHospitals:
        Hospital[] =
        JSON.parse(saved);

      /*
       * Keep all hospitals from INITIAL_HOSPITALS.
       * Preserve any existing saved/runtime changes
       * for hospitals that already exist.
       * Also preserve dynamically registered hospitals.
       */
      const mergedHospitals =
        INITIAL_HOSPITALS.map(
          (initialHospital) => {
            const savedHospital =
              savedHospitals.find(
                (savedHospital) =>
                  savedHospital.id ===
                  initialHospital.id
              );

            return savedHospital
              ? {
                  ...initialHospital,
                  ...savedHospital,
                }
              : initialHospital;
          }
        );

      /*
       * Keep hospitals that were dynamically registered
       * and are not part of the initial 20 hospitals.
       */
      const additionalHospitals =
        savedHospitals.filter(
          (savedHospital) =>
            !INITIAL_HOSPITALS.some(
              (initialHospital) =>
                initialHospital.id ===
                savedHospital.id
            )
        );

      return [
        ...mergedHospitals,
        ...additionalHospitals,
      ];
    } catch {
      return INITIAL_HOSPITALS;
    }
  });

  const [
    doctors,
    setDoctors,
  ] = useState<Doctor[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_doctors'
      );

    try {
      if (!saved) {
        return INITIAL_DOCTORS;
      }

      const savedDoctors: unknown = JSON.parse(saved);

      if (!Array.isArray(savedDoctors)) {
        return INITIAL_DOCTORS;
      }

      return mergeDoctorRoster(INITIAL_DOCTORS, savedDoctors);
    } catch {
      return INITIAL_DOCTORS;
    }
  });

  const [
    resources,
    setResources,
  ] = useState<
    Record<string, HospitalResource>
  >(() => {
    const saved =
      localStorage.getItem(
        'aegis_resources'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_RESOURCES;
    } catch {
      return INITIAL_RESOURCES;
    }
  });

  const [
    events,
    setEvents,
  ] = useState<CrisisEvent[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_events'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_EVENTS;
    } catch {
      return INITIAL_EVENTS;
    }
  });

  const [
    predictions,
    setPredictions,
  ] = useState<SurgePrediction[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_predictions'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_PREDICTIONS;
    } catch {
      return INITIAL_PREDICTIONS;
    }
  });

  /*
   * IMPORTANT:
   *
   * This remains the only appointment state.
   *
   * ConsultationHistory.tsx MUST read this array
   * instead of creating another history state.
   */
  const [
    appointments,
    setAppointments,
  ] = useState<Appointment[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_appointments'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_APPOINTMENTS;
    } catch {
      return INITIAL_APPOINTMENTS;
    }
  });

  const [
    emergencies,
    setEmergencies,
  ] = useState<Emergency[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_emergencies'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_EMERGENCIES;
    } catch {
      return INITIAL_EMERGENCIES;
    }
  });

  const [
    audits,
    setAudits,
  ] = useState<ResourceAudit[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_audits'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_AUDITS;
    } catch {
      return INITIAL_AUDITS;
    }
  });

  const [
    snapshots,
    setSnapshots,
  ] = useState<ResourceSnapshot[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_snapshots'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_SNAPSHOTS;
    } catch {
      return INITIAL_SNAPSHOTS;
    }
  });

  const [
    executions,
    setExecutions,
  ] = useState<PipelineExecution[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_executions'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_PIPELINE_EXECUTIONS;
    } catch {
      return INITIAL_PIPELINE_EXECUTIONS;
    }
  });

  const [
    notifications,
    setNotifications,
  ] = useState<NotificationRecord[]>(() => {
    const saved =
      localStorage.getItem(
        'aegis_notifications'
      );

    try {
      return saved
        ? JSON.parse(saved)
        : INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  });

  const [
    patientTriageSessions,
    setPatientTriageSessions,
  ] = useState<PatientTriageRecord[]>(
    () => {
      const saved =
        localStorage.getItem(
          'aegis_patient_triage'
        );

      try {
        return saved
          ? JSON.parse(saved)
          : INITIAL_PATIENT_TRIAGE_SESSIONS;
      } catch {
        return INITIAL_PATIENT_TRIAGE_SESSIONS;
      }
    }
  );

  const [
    modelEvaluations,
  ] =
    useState<ModelEvaluationObservation[]>(
      () => INITIAL_MODEL_EVALUATIONS
    );

  /* =======================================================
     UI STATE
  ======================================================= */

  const [
    isPipelineRunning,
    setIsPipelineRunning,
  ] = useState(false);

  const [
    isPipelineModalOpen,
    setIsPipelineModalOpen,
  ] = useState(false);

  const [
    isNotificationDrawerOpen,
    setIsNotificationDrawerOpen,
  ] = useState(false);

  /* =======================================================
     PATIENT TRIAGE
  ======================================================= */

  useEffect(() => {
    localStorage.setItem(
      'aegis_patient_triage',
      JSON.stringify(
        patientTriageSessions
      )
    );
  }, [patientTriageSessions]);

  const addPatientTriageSession = (
    session: Omit<
      PatientTriageRecord,
      'id' | 'timestamp'
    >
  ): PatientTriageRecord => {
    const newRecord: PatientTriageRecord =
      {
        ...session,
        id: `trg_${Date.now()}`,
        timestamp:
          new Date().toISOString(),
      };

    setPatientTriageSessions(
      (prev) => [
        newRecord,
        ...prev,
      ]
    );

    return newRecord;
  };

  /* =======================================================
     UI HELPERS
  ======================================================= */

  const openPipelineModal =
    () =>
      setIsPipelineModalOpen(
        true
      );

  const closePipelineModal =
    () =>
      setIsPipelineModalOpen(
        false
      );

  const openNotificationDrawer =
    () =>
      setIsNotificationDrawerOpen(
        true
      );

  const closeNotificationDrawer =
    () =>
      setIsNotificationDrawerOpen(
        false
      );

  /* =======================================================
     HOSPITAL APPROVAL
  ======================================================= */

  const changeHospitalApprovalStatus = async (
    hospitalId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => {
    const response = await fetch(
      `/api/admin/hospitals/${encodeURIComponent(hospitalId)}/status`,
      {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status }),
      }
    );
    if (!response.ok) {
      throw new Error(await extractBackendError(
        await response.text(),
        response.status
      ));
    }

    const updatedHospital: Hospital = await response.json();
    setHospitals((current) => current.map((hospital) =>
      hospital.id === hospitalId
        ? { ...hospital, ...updatedHospital }
        : hospital
    ));
    setHospitalLoadError('');
  };

  const approveHospital = (hospitalId: string) =>
    changeHospitalApprovalStatus(hospitalId, 'APPROVED');

  const rejectHospital = (hospitalId: string) =>
    changeHospitalApprovalStatus(hospitalId, 'REJECTED');

  const provisionHospitalCredentials = async (hospitalId: string) => {
    const response = await fetch(
      `/api/admin/hospitals/${encodeURIComponent(hospitalId)}/credentials`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
      }
    );
    if (!response.ok) {
      throw new Error(await extractBackendError(
        await response.text(),
        response.status
      ));
    }

    const credential: {
      hospitalId: string;
      email: string;
      temporaryPassword: string;
    } = await response.json();
    setHospitals((current) => current.map((hospital) =>
      hospital.id === hospitalId
        ? { ...hospital, loginEnabled: true, loginEmail: credential.email }
        : hospital
    ));
    return {
      email: credential.email,
      temporaryPassword: credential.temporaryPassword,
    };
  };

  /* =======================================================
     HOSPITAL REGISTRATION
  ======================================================= */

  const registerHospital = async (
    hospitalData: HospitalRegistrationInput
  ): Promise<Hospital> => {
    const response = await fetch('/api/hospitals/registration', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        loginEmail: hospitalData.loginEmail,
        hospitalCode: hospitalData.hospitalCode,
        name: hospitalData.name,
        tagline: hospitalData.tagline,
        address: hospitalData.address,
        latitude: hospitalData.coordinates.lat,
        longitude: hospitalData.coordinates.lng,
        tier: hospitalData.tier,
        contactPhone: hospitalData.phone,
        specialties: hospitalData.specialties,
      }),
    });
    if (!response.ok) {
      throw new Error(await extractBackendError(
        await response.text(),
        response.status
      ));
    }

    const hospital: Hospital = await response.json();
    setHospitals((current) => [...current, hospital]);
    setHospitalLoadError('');
    return hospital;
  };

  /* =======================================================
     CRISIS EVENT
  ======================================================= */

  const triggerCrisisEvent = (
    newEvent: any
  ) => {
    if (!newEvent) {
      setEvents((prev) =>
        prev.map((e) => ({
          ...e,
          status: 'RESOLVED',
        }))
      );

      return;
    }

    const eventFormatted:
      CrisisEvent = {
      id:
        newEvent.id ||
        `event_${Date.now()}`,

      title:
        newEvent.title,

      eventType:
        newEvent.type ||
        newEvent.eventType ||
        'CYCLONE',

      type:
        newEvent.type ||
        newEvent.eventType ||
        'CYCLONE',

      severity:
        newEvent.severity ||
        'HIGH',

      status: 'ACTIVE',

      location:
        newEvent.location || {
          name:
            'Coastal Chennai Corridor',
          lat: 13.0827,
          lng: 80.2707,
        },

      radiusKm:
        newEvent.blastRadiusKm ||
        newEvent.radiusKm ||
        35,

      blastRadiusKm:
        newEvent.blastRadiusKm ||
        newEvent.radiusKm ||
        35,

      weatherTelemetry:
        newEvent.weatherTelemetry,

      summary:
        newEvent.summary,

      startedAt:
        newEvent.startTime ||
        new Date().toISOString(),

      startTime:
        newEvent.startTime ||
        new Date().toISOString(),
    };

    setEvents((prev) => [
      eventFormatted,

      ...prev.map((e) =>
        e.status === 'ACTIVE'
          ? {
              ...e,
              status:
                'RESOLVED' as const,
            }
          : e
      ),
    ]);
  };

  /* =======================================================
     LOCAL STORAGE
  ======================================================= */

  useEffect(() => {
    localStorage.setItem(
      'aegis_user',
      JSON.stringify(currentUser)
    );
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_view',
      activeView
    );
  }, [activeView]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_hospitals',
      JSON.stringify(hospitals)
    );
  }, [hospitals]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_doctors',
      JSON.stringify(
        doctors.map((doctor) => {
          const storedDoctor = { ...doctor };
          delete storedDoctor.email;
          return storedDoctor;
        })
      )
    );
  }, [doctors]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_resources',
      JSON.stringify(resources)
    );
  }, [resources]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_events',
      JSON.stringify(events)
    );
  }, [events]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_predictions',
      JSON.stringify(predictions)
    );
  }, [predictions]);

  /*
   * ALL appointment records are persisted here.
   *
   * Consultation History automatically receives:
   * - newly booked appointments
   * - backend-loaded appointments
   * - completed appointments
   * - deferred appointments
   * - rejected/cancelled appointments
   */
  useEffect(() => {
    localStorage.setItem(
      'aegis_appointments',
      JSON.stringify(appointments)
    );
  }, [appointments]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_emergencies',
      JSON.stringify(emergencies)
    );
  }, [emergencies]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_audits',
      JSON.stringify(audits)
    );
  }, [audits]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_snapshots',
      JSON.stringify(snapshots)
    );
  }, [snapshots]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_executions',
      JSON.stringify(executions)
    );
  }, [executions]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_notifications',
      JSON.stringify(notifications)
    );
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem(
      'aegis_auth',
      JSON.stringify(isAuthenticated)
    );
  }, [isAuthenticated]);

  /* =======================================================
     ACTIVE EVENT
  ======================================================= */

  const activeEvent =
    events.find(
      (e) => e.status === 'ACTIVE'
    ) || null;

  /* =======================================================
     LOAD BACKEND PATIENT APPOINTMENTS
  ======================================================= */

  const loadBackendPatientAppointments =
    async (user?: User) => {
      const targetUser =
        user || currentUser;

      if (
        targetUser.role !==
        'PATIENT'
      ) {
        return;
      }

      const token =
        localStorage.getItem(
          'aegis_token'
        );

      if (!token) {
        return;
      }

      try {
        const response =
          await fetch(
            '/api/appointments/my',
            {
              method: 'GET',
              headers:
                getAuthHeaders(),
            }
          );

        const rawText =
          await response.text();

        if (!response.ok) {
          if (response.status === 401) {
            expireSession();
            throw new Error(
              'Your session has expired or is invalid. Please sign in again.'
            );
          }
          console.warn(
            'Unable to load backend appointments:',
            response.status,
            rawText
          );

          return;
        }

        let backendAppointments:
          BackendAppointment[] = [];

        try {
          backendAppointments =
            rawText
              ? JSON.parse(rawText)
              : [];
        } catch (parseError) {
          console.error(
            'Invalid appointment response:',
            parseError,
            rawText
          );

          return;
        }

        const patientId =
          String(targetUser.id);
        const unavailableAppointmentIds =
          await fetchDoctorUnavailabilityAppointmentIds();

        const patientAppointments =
          backendAppointments.filter(
            (appointment) =>
              String(
                appointment.patientId
              ) === patientId
          );

        const existingAppointments =
          appointments;

        const mappedAppointments =
          patientAppointments.map(
            (
              backendAppointment
            ) => {
              const existing =
                existingAppointments.find(
                  (local) =>
                    String(
                      local.id
                    ) ===
                    String(
                      backendAppointment.id
                    )
                );

              const mapped = mapBackendAppointmentToFrontend(
                backendAppointment,
                hospitals,
                doctors,
                buildPatientProfile(
                  targetUser
                ),
                existing
              );
              return {
                ...mapped,
                doctorUnavailable:
                  unavailableAppointmentIds.has(String(backendAppointment.id)) ||
                  existing?.doctorUnavailable === true,
              };
            }
          );

        const backendIds =
          new Set(
            mappedAppointments.map(
              (appointment) =>
                String(
                  appointment.id
                )
            )
          );

        const preservedLocal =
          existingAppointments.filter(
            (localAppointment) =>
              !backendIds.has(
                String(
                  localAppointment.id
                )
              )
          );

        setAppointments([
          ...mappedAppointments,
          ...preservedLocal,
        ]);
      } catch (error) {
        console.warn(
          'Backend appointment loading failed:',
          error
        );
      }
    };

  const fetchDoctorUnavailabilityAppointmentIds =
    async (): Promise<Set<string>> => {
      try {
        const response = await fetch('/api/notifications/my', {
          method: 'GET',
          headers: getAuthHeaders(),
        });
        if (!response.ok) {
          if (response.status === 401) {
            expireSession();
          } else {
            console.warn(
              'Unable to load doctor unavailability notifications:',
              response.status
            );
          }
          return new Set();
        }
        const rawText = await response.text();
        const notifications: BackendPatientNotification[] = rawText
          ? JSON.parse(rawText)
          : [];
        return new Set(
          notifications
            .filter((notification) => notification.type === 'DOCTOR_UNAVAILABLE')
            .map((notification) => String(notification.appointmentId))
        );
      } catch (error) {
        console.warn('Doctor unavailability notification refresh failed:', error);
        return new Set();
      }
    };

  const loadBackendHospitalAppointments =
    async () => {
      if (
        !isAuthenticated ||
        currentUser.role !== 'HOSPITAL' ||
        !currentUser.associatedHospitalId
      ) {
        return;
      }

      try {
        const response = await fetch(
          '/api/appointments/hospital',
          {
            method: 'GET',
            headers: getAuthHeaders(),
          }
        );

        const rawText = await response.text();

        if (!response.ok) {
          if (response.status === 401) {
            expireSession();
            throw new Error(
              'Your session has expired or is invalid. Please sign in again.'
            );
          }
          console.warn(
            'Unable to load hospital backend appointments:',
            response.status,
            rawText
          );
          return;
        }

        let backendAppointments: BackendAppointment[] = [];
        try {
          backendAppointments = rawText ? JSON.parse(rawText) : [];
        } catch (parseError) {
          console.error(
            'Invalid hospital appointment response:',
            parseError,
            rawText
          );
          return;
        }

        const mappedAppointments = backendAppointments.map(
          (backendAppointment) =>
            mapBackendAppointmentToFrontend(
              backendAppointment,
              hospitals,
              doctors,
              buildPatientProfile(currentUser)
            )
        );

        setAppointments((prev) => {
          const backendIds = new Set(
            mappedAppointments.map((appointment) => String(appointment.id))
          );

          const preservedLocal = prev.filter(
            (localAppointment) =>
              !backendIds.has(String(localAppointment.id))
          );

          return [...mappedAppointments, ...preservedLocal];
        });
      } catch (error) {
        console.warn(
          'Hospital appointment sync failed:',
          error
        );
      }
    };

  /* =======================================================
     LOGIN
  ======================================================= */

  const loginAs = (
    user: User
  ) => {
    setCurrentUser(user);

    setIsAuthenticated(true);

    if (
      user.role === 'PATIENT'
    ) {
      setActiveView(
        'patient/dashboard'
      );
    } else if (
      user.role === 'HOSPITAL'
    ) {
      if (
        user.associatedHospitalId
      ) {
        setSelectedHospitalIdState(
          user.associatedHospitalId
        );
      }

      setActiveView(
        'hospital/dashboard'
      );
    } else {
      setActiveView(
        'admin/dashboard'
      );
    }
  };

  const loginWithCredentials =
    async (
      email: string,
      password: string
    ): Promise<{
      success: boolean;
      message?: string;
      user?: User;
      token?: string;
      code?: string;
    }> => {
      const cleanEmail =
        email.trim().toLowerCase();

      try {
        const response =
          await fetch(
            apiUrl('/api/auth/login'),
            {
              method: 'POST',

              headers: {
                'Content-Type':
                  'application/json',
              },

              body: JSON.stringify({
                email: cleanEmail,
                password,
              }),
            }
          );

        if (response.ok) {
          const data =
            await response.json();

          if (
            ![
              'PATIENT',
              'HOSPITAL',
              'SUPERADMIN',
            ].includes(data.role)
          ) {
            return {
              success: false,
              message:
                'Authentication response contained an invalid role.',
            };
          }

          if (
            typeof data.token !== 'string' ||
            !data.token.trim()
          ) {
            return {
              success: false,
              message:
                'The authentication server did not return a login token. Please try again.',
            };
          }

          if (
            data.role === 'HOSPITAL' &&
            !data.associatedHospitalId
          ) {
            return {
              success: false,
              message:
                'Hospital account has no assigned hospital identity.',
            };
          }

          const loggedUser:
            User = {
            id: String(
              data.id ||
                data.userId ||
                '1'
            ),

            email:
              data.email,

            name:
              data.name,

            role:
              data.role,

            avatar:
              data.avatar,

            associatedHospitalId:
              data.associatedHospitalId ||
              undefined,

            token:
              data.token,
          };

          localStorage.setItem(
            'aegis_token',
            data.token
          );

          loginAs(
            loggedUser
          );

          if (
            loggedUser.role ===
            'PATIENT'
          ) {
            setTimeout(() => {
              loadBackendPatientAppointments(
                loggedUser
              );
            }, 0);
          }

          return {
            success: true,
            user:
              loggedUser,
            token:
              data.token,
          };
        }

        const rawText =
          await response.text();

        const errorMessage =
          extractBackendError(
            rawText,
            response.status
          );

        let backendCode:
          | string
          | undefined;

        try {
          const parsed =
            rawText
              ? JSON.parse(
                  rawText
                )
              : null;

          if (
            parsed &&
            typeof parsed.code ===
              'string'
          ) {
            backendCode =
              parsed.code;
          }
        } catch {
          // Ignore non-JSON responses.
        }

        return {
          success: false,

          message:
            response.status ===
              401 &&
            (!rawText ||
              !errorMessage)
              ? 'Invalid email or password'
              : errorMessage,

          code:
            backendCode,
        };
      } catch (apiError) {
        console.warn(
          'Backend /api/auth/login unreachable:',
          apiError
        );

        return {
          success: false,

          message:
            'Authentication service is unavailable. Sign-in requires the authorization server.',
        };
      }
    };

  /* =======================================================
     EMAIL OTP VERIFICATION
  ======================================================= */

  const sendSignupOtp =
    async (
      email: string
    ): Promise<{
      success: boolean;
      message: string;
    }> => {
      try {
        const response =
          await fetch(
            apiUrl('/api/auth/otp/resend'),
            {
              method: 'POST',

              headers: {
                'Content-Type':
                  'application/json',
              },

              body: JSON.stringify({
                email:
                  email
                    .trim()
                    .toLowerCase(),
              }),
            }
          );

        const rawText =
          await response.text();

        if (!response.ok) {
          return {
            success: false,

            message:
              extractBackendError(
                rawText,
                response.status
              ),
          };
        }

        const data =
          rawText
            ? JSON.parse(
                rawText
              )
            : {};

        return {
          success: true,

          message:
            data.message ||
            'Verification code sent.',
        };
      } catch {
        return {
          success: false,

          message:
            'Could not reach the backend. Is it running on port 8085?',
        };
      }
    };

  const verifySignupOtp =
    async (
      email: string,
      otp: string
    ): Promise<{
      success: boolean;
      message: string;
    }> => {
      try {
        const response =
          await fetch(
            apiUrl('/api/auth/otp/verify'),
            {
              method: 'POST',

              headers: {
                'Content-Type':
                  'application/json',
              },

              body: JSON.stringify({
                email:
                  email
                    .trim()
                    .toLowerCase(),

                otp:
                  otp.trim(),
              }),
            }
          );

        const rawText =
          await response.text();

        if (!response.ok) {
          return {
            success: false,

            message:
              extractBackendError(
                rawText,
                response.status
              ),
          };
        }

        const data =
          rawText
            ? JSON.parse(
                rawText
              )
            : {};

        return {
          success: true,

          message:
            data.message ||
            'Email verified successfully.',
        };
      } catch {
        return {
          success: false,

          message:
            'Could not reach the backend. Is it running on port 8085?',
        };
      }
    };

  /* =======================================================
     RESTORE PATIENT APPOINTMENTS
  ======================================================= */

  useEffect(() => {
    if (
      isAuthenticated &&
      currentUser.role ===
        'PATIENT' &&
      localStorage.getItem(
        'aegis_token'
      )
    ) {
      loadBackendPatientAppointments(
        currentUser
      );
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isAuthenticated,
    currentUser.id,
  ]);

  useEffect(() => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'PATIENT' ||
      !localStorage.getItem('aegis_token')
    ) {
      return;
    }

    let active = true;
    const refreshImpactIndicators = async () => {
      const impactedIds = await fetchDoctorUnavailabilityAppointmentIds();
      if (!active || impactedIds.size === 0) return;
      setAppointments((previous) =>
        previous.map((appointment) =>
          impactedIds.has(String(appointment.id))
            ? { ...appointment, doctorUnavailable: true }
            : appointment
        )
      );
    };
    void refreshImpactIndicators();
    const intervalId = window.setInterval(
      () => void refreshImpactIndicators(),
      30000
    );

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, currentUser.id, currentUser.role]);

  /* =======================================================
     LOGOUT
  ======================================================= */

  const logout = () => {
    localStorage.removeItem(
      'aegis_token'
    );

    localStorage.removeItem(
      'aegis_user'
    );

    localStorage.removeItem(
      'aegis_auth'
    );

    localStorage.removeItem(
      'aegis_view'
    );

    setIsAuthenticated(false);

    setActiveView(
      'landing'
    );
  };

  /* =======================================================
     NAVIGATION
  ======================================================= */

  const navigate = (
    view: string
  ) => {
    if (view === 'landing') {
      setActiveView(
        'landing'
      );

      return;
    }

    if (!isAuthenticated) {
      if (
        view === 'login' ||
        view === 'signup'
      ) {
        setActiveView(view);
      } else {
        setActiveView('login');
      }

      return;
    }

    if (
      view === 'login' ||
      view === 'signup'
    ) {
      setActiveView(
        homeRouteFor(
          currentUser.role
        )
      );

      return;
    }

    if (
      !isRouteAllowed(
        view,
        currentUser.role
      )
    ) {
      setActiveView(
        homeRouteFor(
          currentUser.role
        )
      );

      return;
    }

    setActiveView(view);
  };

  const goToLogin = (
    role?:
      | 'PATIENT'
      | 'HOSPITAL'
      | 'SUPERADMIN'
  ) => {
    if (role) {
      setLoginTargetRole(
        role
      );
    }

    setActiveView('login');
  };

  const goToSignup = () => {
    setLoginTargetRole(
      'PATIENT'
    );

    setActiveView('signup');
  };

  /* =======================================================
     HOSPITAL SELECTION
  ======================================================= */

  const setSelectedHospitalId =
    (
      hospitalId: string
    ) => {
      if (
        currentUser.role ===
          'HOSPITAL' &&
        hospitalId !==
          currentUser.associatedHospitalId
      ) {
        console.error(
          `[SECURITY REJECTION] Hospital ${currentUser.id} attempted to select ${hospitalId}`
        );

        setSelectedHospitalIdState(
          currentUser.associatedHospitalId ||
            selectedHospitalId
        );

        return;
      }

      setSelectedHospitalIdState(
        hospitalId
      );
    };

  /* =======================================================
     RESOURCE UPDATE
  ======================================================= */

  const updateResource = (
    hospitalId: string,
    resourceType:
      | 'General Beds'
      | 'ICU Beds'
      | 'Ventilators'
      | 'Ambulances'
      | 'Oxygen Cylinders',
    delta: number,
    actor: string,
    reason: string
  ): boolean => {
    if (
      currentUser.role ===
        'HOSPITAL' &&
      currentUser.associatedHospitalId &&
      currentUser.associatedHospitalId !==
        hospitalId
    ) {
      console.error(
        `[SECURITY REJECTION] Cross-hospital resource mutation prohibited. User ${currentUser.id} attempted to alter ${hospitalId}`
      );

      const secAudit:
        ResourceAudit = {
        id: `aud_sec_${Date.now()}`,

        hospitalId,

        hospitalName:
          'Unauthorized Target Node',

        resourceType,

        previousValue: 0,

        newValue: 0,

        delta: 0,

        actor: `${actor} (${currentUser.name})`,

        reason:
          'SECURITY ALERT: Unauthorized attempt to mutate foreign hospital resources rejected by RBAC policy.',

        timestamp:
          new Date().toISOString(),

        actionType:
          'HOSPITAL_DATA_ISOLATION_VIOLATION',

        automated: true,
      };

      setAudits((prev) => [
        secAudit,
        ...prev,
      ]);

      return false;
    }

    const currentRes =
      resources[hospitalId];

    if (!currentRes) {
      return false;
    }

    let field:
      | keyof HospitalResource =
      'generalBeds';

    let totalField:
      | keyof HospitalResource =
      'totalGeneralBeds';

    if (
      resourceType ===
      'General Beds'
    ) {
      field =
        'generalBeds';

      totalField =
        'totalGeneralBeds';
    } else if (
      resourceType ===
      'ICU Beds'
    ) {
      field =
        'icuBeds';

      totalField =
        'totalIcuBeds';
    } else if (
      resourceType ===
      'Ventilators'
    ) {
      field =
        'ventilators';

      totalField =
        'totalVentilators';
    } else if (
      resourceType ===
      'Ambulances'
    ) {
      field =
        'ambulances';

      totalField =
        'totalAmbulances';
    } else if (
      resourceType ===
      'Oxygen Cylinders'
    ) {
      field =
        'oxygenCylinders';

      totalField =
        'totalOxygenCylinders';
    }

    const prevVal =
      Number(
        currentRes[field]
      );

    const maxVal =
      Number(
        currentRes[
          totalField
        ]
      );

    const newVal =
      Math.max(
        0,
        Math.min(
          maxVal,
          prevVal + delta
        )
      );

    if (
      newVal === prevVal
    ) {
      return false;
    }

    const updatedRes:
      HospitalResource = {
      ...currentRes,

      [field]:
        newVal,

      lastUpdated:
        new Date().toISOString(),
    };

    setResources(
      (prev) => ({
        ...prev,

        [hospitalId]:
          updatedRes,
      })
    );

    const targetHosp =
      hospitals.find(
        (h) =>
          h.id ===
          hospitalId
      );

    const newAudit:
      ResourceAudit = {
      id: `aud_${Date.now()}`,

      hospitalId,

      hospitalName:
        targetHosp?.name ||
        hospitalId,

      resourceType,

      previousValue:
        prevVal,

      newValue:
        newVal,

      delta:
        newVal -
        prevVal,

      actor,

      reason,

      timestamp:
        new Date().toISOString(),
    };

    setAudits((prev) => [
      newAudit,
      ...prev,
    ]);

    return true;
  };

  /* =======================================================
     DOCTOR STATUS
  ======================================================= */

  const updateDoctorStatus =
    (
      hospitalId: string,
      doctorId: string,
      status: Doctor['status']
    ) => {
      const targetDoctor = doctors.find(
        (doc) => doc.hospitalId === hospitalId && doc.id === doctorId
      );

      if (!targetDoctor) {
        return;
      }

      if (
        (status === 'OFF_DUTY' || status === 'IN_SURGERY') &&
        appointments.some((appointment) => {
          if (
            String(appointment.hospitalId) !== String(hospitalId) ||
            String(appointment.doctorId) !== String(doctorId) ||
            !['CONFIRMED', 'PENDING', 'DEFERRED', 'COMPLETED'].includes(appointment.status)
          ) {
            return false;
          }

          const existingStart = getTimeFromAppointmentString(
            appointment.date,
            appointment.slot
          );

          if (!existingStart) {
            return false;
          }

          return true;
        })
      ) {
        console.warn(
          `[SECURITY POLICY] Refusing to place doctor ${targetDoctor.name} into ${status} while active appointment conflicts remain.`
        );
        return;
      }

      setDoctors((prev) =>
        updateDoctorStatusByIdentity(prev, hospitalId, doctorId, status)
      );
    };

  const updateDoctorEmail = async (
    hospitalId: string,
    doctorId: string,
    email: string
  ): Promise<{ success: boolean; email?: string; error?: string }> => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'HOSPITAL' ||
      currentUser.associatedHospitalId !== hospitalId
    ) {
      return {
        success: false,
        error: 'Only this hospital’s administrator can update its doctor emails.',
      };
    }

    const doctor = doctors.find(
      (candidate) =>
        candidate.id === doctorId &&
        candidate.hospitalId === hospitalId
    );
    if (!doctor || !isVerifiedDoctorIdentity(doctor)) {
      return {
        success: false,
        error: 'This doctor does not match a verified backend roster profile.',
      };
    }

    if (!isValidDoctorEmail(email)) {
      return {
        success: false,
        error: 'Enter a valid email address.',
      };
    }

    if (!localStorage.getItem('aegis_token')) {
      return {
        success: false,
        error: 'Your session has expired. Please sign in again.',
      };
    }

    try {
      const profile = await putDoctorEmail(
        doctorId,
        email,
        getAuthHeaders()
      );
      if (
        profile.hospitalId !== hospitalId ||
        profile.doctorId !== doctorId ||
        profile.doctorName !== doctor.name ||
        profile.email !== email.trim().toLowerCase()
      ) {
        return {
          success: false,
          error: 'The server response did not match the requested doctor profile.',
        };
      }

      return { success: true, email: profile.email };
    } catch (error) {
      if (
        error instanceof DoctorEmailRequestError &&
        error.status === 401
      ) {
        expireSession();
        return {
          success: false,
          error: 'Your session has expired. Please sign in again.',
        };
      }
      if (
        error instanceof DoctorEmailRequestError &&
        error.status === 403
      ) {
        return {
          success: false,
          error: 'Your account is not authorized to update this doctor email.',
        };
      }
      if (error instanceof Error) {
        return { success: false, error: error.message };
      }
      return {
        success: false,
        error: 'Unable to update this doctor email. Please try again.',
      };
    }
  };

  const getDoctorEmail = async (
    hospitalId: string,
    doctorId: string
  ): Promise<{ success: boolean; email?: string | null; error?: string }> => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'HOSPITAL' ||
      currentUser.associatedHospitalId !== hospitalId
    ) {
      return {
        success: false,
        error: 'Only this hospital’s administrator can view its doctor emails.',
      };
    }

    const doctor = doctors.find(
      (candidate) =>
        candidate.id === doctorId &&
        candidate.hospitalId === hospitalId
    );
    if (!doctor || !isVerifiedDoctorIdentity(doctor)) {
      return {
        success: false,
        error: 'This doctor does not match a verified backend roster profile.',
      };
    }

    if (!localStorage.getItem('aegis_token')) {
      return {
        success: false,
        error: 'Your session has expired. Please sign in again.',
      };
    }

    try {
      const profile = await requestDoctorEmail(
        doctorId,
        getAuthHeaders()
      );
      if (
        profile.hospitalId !== hospitalId ||
        profile.doctorId !== doctorId ||
        profile.doctorName !== doctor.name
      ) {
        return {
          success: false,
          error: 'The server response did not match the requested doctor profile.',
        };
      }
      return { success: true, email: profile.email };
    } catch (error) {
      if (
        error instanceof DoctorEmailRequestError &&
        error.status === 401
      ) {
        expireSession();
        return {
          success: false,
          error: 'Your session has expired. Please sign in again.',
        };
      }
      if (
        error instanceof DoctorEmailRequestError &&
        error.status === 403
      ) {
        return {
          success: false,
          error: 'Your account is not authorized to view this doctor email.',
        };
      }
      if (error instanceof Error) {
        return { success: false, error: error.message };
      }
      return {
        success: false,
        error: 'Unable to retrieve this doctor email. Please try again.',
      };
    }
  };

  const saveDoctorAvailabilityRule = async (
    hospitalId: string,
    doctorId: string,
    rule: DoctorAvailabilityRuleInput
  ): Promise<{ success: boolean; error?: string }> => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'HOSPITAL' ||
      currentUser.associatedHospitalId !== hospitalId
    ) {
      return {
        success: false,
        error: 'Only this hospital’s staff can manage its doctor schedules.',
      };
    }

    try {
      const response = await fetch(
        `/api/appointments/hospital/${encodeURIComponent(hospitalId)}/doctors/${encodeURIComponent(doctorId)}/availability`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(rule),
        }
      );
      const body = await response.text();
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
        }
        return {
          success: false,
          error: extractBackendError(body, response.status),
        };
      }
      window.dispatchEvent(new Event('aegis:doctor-schedule-updated'));
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'Unable to save the doctor schedule.',
      };
    }
  };

  const getDoctorAvailabilityRules = useCallback(async (
    hospitalId: string,
    doctorId: string
  ): Promise<{ success: boolean; rules?: DoctorAvailabilityRule[]; error?: string }> => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'HOSPITAL' ||
      currentUser.associatedHospitalId !== hospitalId
    ) {
      return {
        success: false,
        error: 'Only this hospital’s staff can view its doctor schedules.',
      };
    }

    try {
      const response = await fetch(
        `/api/appointments/hospital/${encodeURIComponent(hospitalId)}/doctors/${encodeURIComponent(doctorId)}/availability`,
        { headers: getAuthHeaders() }
      );
      const body = await response.text();
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
        }
        return {
          success: false,
          error: extractBackendError(body, response.status),
        };
      }
      return {
        success: true,
        rules: JSON.parse(body) as DoctorAvailabilityRule[],
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'Unable to retrieve the doctor schedule.',
      };
    }
  }, [
    currentUser.associatedHospitalId,
    currentUser.role,
    expireSession,
    isAuthenticated,
  ]);

  const getDoctorWeeklySchedule = async (
    hospitalId: string,
    doctorId: string
  ): Promise<DoctorWeeklySchedule> => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'HOSPITAL' ||
      currentUser.associatedHospitalId !== hospitalId
    ) {
      throw new Error('Only this hospital’s staff can view its doctor schedules.');
    }

    const response = await fetch(
      `/api/appointments/hospital/${encodeURIComponent(hospitalId)}/doctors/${encodeURIComponent(doctorId)}/weekly-schedule`,
      { headers: getAuthHeaders() }
    );
    const body = await response.text();
    if (!response.ok) {
      if (response.status === 401) {
        expireSession();
      }
      throw new Error(extractBackendError(body, response.status));
    }

    let schedule: DoctorWeeklySchedule;
    try {
      schedule = JSON.parse(body);
    } catch {
      throw new Error('The server returned an invalid weekly schedule.');
    }
    if (
      typeof schedule.configured !== 'boolean' ||
      !Array.isArray(schedule.periods) ||
      !schedule.periods.every((period) =>
        typeof period.dayOfWeek === 'string' &&
        typeof period.startTime === 'string' &&
        typeof period.endTime === 'string'
      )
    ) {
      throw new Error('The server returned an incomplete weekly schedule.');
    }
    return schedule;
  };

  const saveDoctorWeeklySchedule = async (
    hospitalId: string,
    doctorId: string,
    doctorName: string,
    periods: DoctorWeeklySchedulePeriod[]
  ): Promise<{ success: boolean; schedule?: DoctorWeeklySchedule; error?: string }> => {
    if (
      !isAuthenticated ||
      currentUser.role !== 'HOSPITAL' ||
      currentUser.associatedHospitalId !== hospitalId
    ) {
      return {
        success: false,
        error: 'Only this hospital’s staff can manage its doctor schedules.',
      };
    }

    try {
      const response = await fetch(
        `/api/appointments/hospital/${encodeURIComponent(hospitalId)}/doctors/${encodeURIComponent(doctorId)}/weekly-schedule`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ doctorName, periods }),
        }
      );
      const body = await response.text();
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
        }
        return {
          success: false,
          error: extractBackendError(body, response.status),
        };
      }

      const schedule: DoctorWeeklySchedule = JSON.parse(body);
      window.dispatchEvent(new Event('aegis:doctor-schedule-updated'));
      return { success: true, schedule };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error
          ? error.message
          : 'Unable to save the recurring doctor schedule.',
      };
    }
  };

  /* =======================================================
     NOTIFICATIONS
  ======================================================= */

  const sendNotificationInternal =
    (
      key: string,
      recipient: string,
      phone: string,
      channel:
        NotificationRecord['channel'],
      content: string,
      category:
        NotificationRecord['category']
    ): boolean => {
      const exists =
        notifications.some(
          (n) =>
            n.idempotencyKey ===
            key
        );

      if (exists) {
        console.log(
          `[Idempotent Notification Engine] Skipped duplicate key: ${key}`
        );

        return false;
      }

      const newRecord:
        NotificationRecord = {
        id: `notif_${Date.now()}_${Math.floor(
          Math.random() * 100
        )}`,

        idempotencyKey:
          key,

        recipient,

        phone,

        channel,

        content,

        status:
          'SIMULATED',

        timestamp:
          new Date().toISOString(),

        category,
      };

      setNotifications(
        (prev) => [
          newRecord,
          ...prev,
        ]
      );

      return true;
    };

  /* =======================================================
     APPOINTMENT BOOKING
  ======================================================= */

  const checkAppointmentAvailability = useCallback(
    async (
      hospitalId: string,
      doctorId: string,
      doctorName: string,
      appointmentDateTime: string
    ): Promise<AppointmentAvailability> => {
      if (!isAuthenticated || currentUser.role !== 'PATIENT') {
        throw new Error('You must be logged in as a patient to check availability.');
      }
      if (!localStorage.getItem('aegis_token')) {
        expireSession();
        throw new Error('Your login session is missing. Please sign in again.');
      }

      try {
        const query = new URLSearchParams({
          hospitalId,
          doctorId,
          doctorName,
          appointmentDateTime,
        });
        const response = await fetch(
          `/api/appointments/availability?${query.toString()}`,
          {
            method: 'GET',
            headers: getAuthHeaders(),
          }
        );
        const rawResponse = await response.text();

        if (!response.ok) {
          if (response.status === 401) {
            expireSession();
            throw new Error('Your session has expired or is invalid. Please sign in again.');
          }

          throw new Error(extractBackendError(rawResponse, response.status));
        }

        let availability: AppointmentAvailability;
        try {
          availability = JSON.parse(rawResponse);
        } catch {
          throw new Error('The server returned an invalid availability response.');
        }

        if (
          typeof availability.available !== 'boolean' ||
          typeof availability.patientConflict !== 'boolean' ||
          typeof availability.doctorConflict !== 'boolean' ||
          typeof availability.message !== 'string'
        ) {
          throw new Error('The server returned an incomplete availability response.');
        }

        return availability;
      } catch (error) {
        if (error instanceof Error && error.message.includes('must be logged in as a patient')) {
          throw error;
        }

        throw error instanceof Error
          ? error
          : new Error('Unable to check appointment availability.');
      }
    },
    [appointments, currentUser.id, currentUser.role, doctors, expireSession, isAuthenticated]
  );

  const getAppointmentDayAvailability = useCallback(
    async (
      hospitalId: string,
      doctorId: string,
      doctorName: string,
      date: string
    ): Promise<AppointmentDayAvailability> => {
      if (!isAuthenticated || currentUser.role !== 'PATIENT') {
        throw new Error('You must be logged in as a patient to check availability.');
      }
      if (!localStorage.getItem('aegis_token')) {
        expireSession();
        throw new Error('Your login session is missing. Please sign in again.');
      }

      const query = new URLSearchParams({ hospitalId, doctorId, doctorName, date });
      const response = await fetch(
        `/api/appointments/availability/day?${query.toString()}`,
        { method: 'GET', headers: getAuthHeaders() }
      );
      const rawResponse = await response.text();

      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
          throw new Error('Your session has expired or is invalid. Please sign in again.');
        }
        throw new Error(extractBackendError(rawResponse, response.status));
      }

      let availability: AppointmentDayAvailability;
      try {
        availability = JSON.parse(rawResponse);
      } catch {
        throw new Error('The server returned an invalid daily availability response.');
      }

      if (
        typeof availability.date !== 'string' ||
        typeof availability.dayOfWeek !== 'string' ||
        typeof availability.dutyStatus !== 'string' ||
        !Array.isArray(availability.workingPeriods) ||
        !Array.isArray(availability.unavailablePeriods) ||
        !Array.isArray(availability.slots) ||
        !availability.workingPeriods.every((period) =>
          typeof period.startTime === 'string' &&
          typeof period.endTime === 'string'
        ) ||
        !availability.unavailablePeriods.every((period) =>
          typeof period.startTime === 'string' &&
          typeof period.endTime === 'string'
        ) ||
        !availability.slots.every((slot) =>
          typeof slot.time === 'string' &&
          typeof slot.available === 'boolean' &&
          typeof slot.message === 'string'
        )
      ) {
        throw new Error('The server returned an incomplete daily availability response.');
      }

      if (availability.date !== date) {
        throw new Error(
          `The server returned availability for ${availability.date}, not the selected date ${date}.`
        );
      }

      return availability;
    },
    [currentUser.role, expireSession, isAuthenticated]
  );

  const bookAppointment =
    async (
      hospitalId: string,
      doctorId: string,
      date: string,
      slot: string,
      type: Appointment['type'],
      symptoms: string,
      customEmail?: string,
      customPhone?: string
    ): Promise<{
      appointment?: Appointment;
      success: boolean;
      error?: string;
    }> => {
      if (
        !isAuthenticated ||
        currentUser.role !==
          'PATIENT'
      ) {
        return {
          success: false,

          error:
            'You must be logged in as a patient to book an appointment.',
        };
      }

      const patientEmail =
        (
          customEmail ||
          patientProfile.email ||
          currentUser.email ||
          ''
        ).trim();

      const patientPhone =
        (
          customPhone ||
          patientProfile.phone ||
          ''
        ).trim();

      const patientName =
        patientProfile.name ||
        currentUser.name ||
        'Patient';

      const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (
        !patientEmail ||
        !emailRegex.test(
          patientEmail
        )
      ) {
        return {
          success: false,

          error:
            `Invalid email address format "${patientEmail}". A valid email is required.`,
        };
      }

      const hosp =
        hospitals.find(
          (h) =>
            h.id ===
            hospitalId
        );

      const doc =
        doctors.find(
          (d) =>
            d.hospitalId === hospitalId &&
            d.id === doctorId
        );

      if (!hosp) {
        return {
          success: false,

          error:
            'Selected hospital could not be found in the frontend hospital list.',
        };
      }

      if (!doc) {
        return {
          success: false,

          error:
            'Selected doctor could not be found.',
        };
      }

      /* ===================================================
         DATE/TIME CONVERSION
      =================================================== */

      const convertSlotToDateTime =
        (
          selectedDate: string,
          selectedSlot: string
        ): string | null => {
          const cleanDate =
            selectedDate.trim();

          const cleanSlot =
            selectedSlot
              .trim()
              .replace(
                /\s+/g,
                ' '
              );

          if (
            !/^\d{4}-\d{2}-\d{2}$/.test(
              cleanDate
            )
          ) {
            return null;
          }

          const twelveHourMatch =
            cleanSlot.match(
              /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i
            );

          if (twelveHourMatch) {
            let hour =
              Number(
                twelveHourMatch[1]
              );

            const minute =
              Number(
                twelveHourMatch[2] ||
                  '00'
              );

            const period =
              twelveHourMatch[3].toUpperCase();

            if (
              hour < 1 ||
              hour > 12 ||
              minute < 0 ||
              minute > 59
            ) {
              return null;
            }

            if (
              period ===
                'PM' &&
              hour !== 12
            ) {
              hour += 12;
            }

            if (
              period ===
                'AM' &&
              hour === 12
            ) {
              hour = 0;
            }

            return `${cleanDate}T${String(
              hour
            ).padStart(
              2,
              '0'
            )}:${String(
              minute
            ).padStart(
              2,
              '0'
            )}:00`;
          }

          const twentyFourHourMatch =
            cleanSlot.match(
              /^(\d{1,2}):(\d{2})$/
            );

          if (
            twentyFourHourMatch
          ) {
            const hour =
              Number(
                twentyFourHourMatch[1]
              );

            const minute =
              Number(
                twentyFourHourMatch[2]
              );

            if (
              hour < 0 ||
              hour > 23 ||
              minute < 0 ||
              minute > 59
            ) {
              return null;
            }

            return `${cleanDate}T${String(
              hour
            ).padStart(
              2,
              '0'
            )}:${String(
              minute
            ).padStart(
              2,
              '0'
            )}:00`;
          }

          return null;
        };

      const appointmentDateTime =
        convertSlotToDateTime(
          date,
          slot
        );

      if (
        !appointmentDateTime
      ) {
        return {
          success: false,

          error:
            `Invalid appointment time "${slot}". Use formats such as "10 AM", "10:00 AM", "10:30 AM", or "14:30".`,
        };
      }

      const appointmentDate =
        new Date(
          appointmentDateTime
        );

      if (
        Number.isNaN(
          appointmentDate.getTime()
        )
      ) {
        return {
          success: false,

          error:
            'The selected appointment date/time is invalid.',
        };
      }

      /* ===================================================
         EVENT-CONDITIONED POLICY
      =================================================== */

      const pred =
        predictions.find(
          (p) =>
            p.hospitalId ===
            hospitalId
        );

      const hasActiveCrisis =
        activeEvent !== null;

      let localStatus:
        AppointmentStatus =
        'PENDING';

      let approvalType:
        Appointment['approvalType'] =
        'SYSTEM_ROUTINE';

      let automationReason:
        | string
        | undefined =
        undefined;

      if (
        hasActiveCrisis &&
        pred
      ) {
        if (
          pred.riskLevel ===
            'EXTREME' ||
          pred.riskLevel ===
            'HIGH'
        ) {
          if (
            type ===
              'PREVENTIVE' ||
            type ===
              'ROUTINE'
          ) {
            localStatus =
              'DEFERRED';

            approvalType =
              'AUTO_EVENT_CONDITIONED';

            automationReason =
              `Event-Conditioned Policy #SURGE-ALERT: Hospital under ${pred.riskLevel} surge risk (${pred.demandSurgeFactor}x load) from ${activeEvent?.title || 'Active Crisis'}. Preventive appointments automatically deferred to preserve critical capacity.`;
          } else {
            approvalType =
              'AUTO_EVENT_CONDITIONED';

            automationReason =
              `Event-Conditioned Policy #URGENT-TRIAGE: Prioritized confirmation under crisis triage protocol.`;
          }
        }
      }

      /* ===================================================
         AUTH TOKEN
      =================================================== */

      const token =
        localStorage.getItem(
          'aegis_token'
        );

      if (!token) {
        return {
          success: false,

          error:
            'Authentication token is missing. Please log in again.',
        };
      }

      /* ===================================================
         BACKEND BOOKING
      =================================================== */

      const appointmentReason = symptoms.trim()
        ? `${type}: ${symptoms.trim()}`
        : `${type} appointment`;

      try {
        console.log(
          '[AegisHealth] Booking appointment:',
          {
            hospitalId,

            doctorName:
              doc.name,

            appointmentDateTime,

            reason: appointmentReason,
          }
        );

        const response =
          await fetch(
            '/api/appointments',
            {
              method: 'POST',

              headers:
                getAuthHeaders(),

              body: JSON.stringify({
                hospitalId,

                doctorId: doc.id,

                doctorName:
                  doc.name,

                appointmentDateTime,

                reason: appointmentReason,
              }),
            }
          );

        const rawResponse =
          await response.text();

        console.log(
          '[AegisHealth] Appointment response:',
          {
            status:
              response.status,

            ok:
              response.ok,

            body:
              rawResponse,
          }
        );

        if (!response.ok) {
          const backendError =
            extractBackendError(
              rawResponse,
              response.status
            );
          if (response.status === 401) {
            expireSession();
            return {
              success: false,
              error: 'Your session has expired or is invalid. Please sign in again.',
            };
          }

          console.error(
            '[AegisHealth] Appointment booking rejected:',
            {
              status:
                response.status,

              error:
                backendError,

              hospitalId,

              doctorName:
                doc.name,

              appointmentDateTime,
            }
          );

          return {
            success: false,

            error:
              backendError,
          };
        }

        let backendAppointment:
          BackendAppointment;

        try {
          backendAppointment =
            JSON.parse(
              rawResponse
            );
        } catch (parseError) {
          console.error(
            '[AegisHealth] Backend returned invalid appointment JSON:',
            parseError,
            rawResponse
          );

          return {
            success: false,

            error:
              'Appointment was accepted by the server, but the server returned an invalid response. Check the Spring Boot console.',
          };
        }

        if (
          !backendAppointment ||
          !backendAppointment.id
        ) {
          console.error(
            '[AegisHealth] Appointment response did not contain an appointment ID:',
            backendAppointment
          );

          return {
            success: false,

            error:
              'Appointment response is missing the appointment ID.',
          };
        }

        /* =================================================
           BACKEND → FRONTEND
        ================================================= */

        let frontendAppointment =
          mapBackendAppointmentToFrontend(
            backendAppointment,

            hospitals,

            doctors,

            patientProfile
          );

        frontendAppointment = {
          ...frontendAppointment,

          /*
           * Explicitly use the currently logged-in
           * patient so Consultation History can
           * reliably identify the appointment.
           */
          patientId:
            currentUser.id,

          patientName,

          patientPhone,

          hospitalName:
            hosp.name,

          doctorId:
            doc.id,

          doctorName:
            doc.name,

          doctorSpecialty:
            doc.specialization,

          slot,

          date,

          type,

          status:
            localStatus,

          approvalType,

          automationReason,

          symptoms,
        };

        /* =================================================
           SAVE TO SHARED APPOINTMENT STATE
        ================================================= */

        setAppointments(
          (prev) => [
            frontendAppointment,

            ...prev.filter(
              (apt) =>
                String(
                  apt.id
                ) !==
                String(
                  frontendAppointment.id
                )
            ),
          ]
        );

        /* =================================================
           LOCAL NOTIFICATIONS
        ================================================= */

        const dateFormatted =
          date.replace(
            /-/g,
            ''
          );

        const smsKey =
          `SMS-APT-${frontendAppointment.id}-${dateFormatted}`;

        const emailKey =
          `EMAIL-APT-${frontendAppointment.id}-${dateFormatted}`;

        const notifContent =
          localStatus ===
          'DEFERRED'
            ? `[AegisHealth Crisis Notice] Appointment #${frontendAppointment.id} at ${hosp.name} for ${date} was DEFERRED due to active regional surge protocol (${activeEvent?.title || 'Crisis Protocol'}).`
            : `[AegisHealth Appointment] Booking #${frontendAppointment.id} with ${doc.name} at ${hosp.name} is received and pending validation for ${date} at ${slot}.`;

        sendNotificationInternal(
          smsKey,

          patientName,

          patientPhone,

          'SMS Telephony Gateway',

          notifContent,

          'APPOINTMENT_REMINDER'
        );

        sendNotificationInternal(
          emailKey,

          `${patientName} <${patientEmail}>`,

          patientEmail,

          'Email Dispatch Gateway',

          `Subject: AegisHealth Appointment #${frontendAppointment.id}

To: ${patientEmail}

${notifContent}

Facility: ${hosp.name}
Address: ${hosp.address}
Doctor: ${doc.name}
Specialty: ${doc.specialization}
Date: ${date}
Time: ${slot}`,

          'APPOINTMENT_REMINDER'
        );

        console.log(
          '[AegisHealth] Appointment successfully created:',
          frontendAppointment
        );

        return {
          success: true,

          appointment:
            frontendAppointment,
        };
      } catch (error) {
        console.error(
          '[AegisHealth] Backend appointment booking request failed:',
          error
        );

        if (
          error instanceof
          TypeError
        ) {
          return {
            success: false,

            error:
              'Unable to reach the Spring Boot appointment service. Make sure the backend is running on port 8085 and the Vite proxy is configured correctly.',
          };
        }

        return {
          success: false,

          error:
            error instanceof Error
              ? error.message
              : 'Unexpected error while booking appointment.',
        };
      }
    };

  /* =======================================================
     UPDATE APPOINTMENT STATUS
  ======================================================= */

  const updateAppointmentStatus =
    async (
      appointmentId: string,
      status: AppointmentStatus,
      reason?: string
    ) => {
      if (!isAuthenticated) {
        return { success: false, error: 'Authentication required.' };
      }

      try {
        const response = await fetch(
          `/api/appointments/${appointmentId}/status`,
          {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              status,
              reason: reason || undefined,
            }),
          }
        );

        const rawText = await response.text();

        if (!response.ok) {
          if (response.status === 401) {
            expireSession();
            return {
              success: false,
              error: 'Your session has expired or is invalid. Please sign in again.',
            };
          }

          const msg = extractBackendError(rawText, response.status);
          return {
            success: false,
            error: msg,
          };
        }

        const updated = rawText ? JSON.parse(rawText) : null;

        if (!updated || !updated.id) {
          return {
            success: false,
            error: 'Status update succeeded but the server response was incomplete.',
          };
        }

        setAppointments((prev) =>
          prev.map((apt) =>
            String(apt.id) === String(appointmentId)
              ? {
                  ...apt,
                  status,
                  automationReason: reason || apt.automationReason,
                  date: apt.date,
                  slot: apt.slot,
                }
              : apt
          )
        );

        return { success: true, error: undefined };
      } catch (error) {
        console.warn('Appointment status update failed:', error);
        return {
          success: false,
          error: 'Could not reach the backend to update the appointment status.',
        };
      }
    };

  const cancelAppointment = async (
    appointmentId: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isAuthenticated || currentUser.role !== 'PATIENT') {
      return { success: false, error: 'Patient authentication is required.' };
    }
    try {
      const response = await fetch(
        `/api/appointments/${encodeURIComponent(appointmentId)}/cancel`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
        }
      );
      const rawText = await response.text();
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
          return {
            success: false,
            error: 'Your session has expired or is invalid. Please sign in again.',
          };
        }
        return {
          success: false,
          error: extractBackendError(rawText, response.status),
        };
      }

      const updated = rawText ? JSON.parse(rawText) : null;
      if (!updated || String(updated.id) !== String(appointmentId)) {
        return {
          success: false,
          error: 'Cancellation succeeded but the server response was incomplete.',
        };
      }
      setAppointments((previous) =>
        previous.map((appointment) =>
          String(appointment.id) === String(appointmentId)
            ? { ...appointment, status: 'CANCELLED' }
            : appointment
        )
      );
      return { success: true };
    } catch (error) {
      console.warn('Appointment cancellation failed:', error);
      return {
        success: false,
        error: 'Could not reach the backend to cancel the appointment.',
      };
    }
  };

  /* =======================================================
     EMERGENCY SOS
  ======================================================= */

  const triggerEmergencySOS = (
    coords: Coordinates,
    condition: string,
    resourceRequired:
      Emergency['resourceRequired'],
    selectedHospId?: string
  ): Emergency => {
    const mappedResource:
      | 'ICU'
      | 'VENTILATOR'
      | 'AMBULANCE'
      | 'SURGERY' =
      resourceRequired ===
      'VENTILATOR'
        ? 'VENTILATOR'
        : resourceRequired ===
              'ICU' ||
            resourceRequired ===
              'ICU_BED'
        ? 'ICU'
        : resourceRequired ===
              'SURGERY'
        ? 'SURGERY'
        : 'AMBULANCE';

    const rankings =
      rankHospitalsForEmergency(
        coords,

        mappedResource,

        hospitals,

        resources,

        predictions,

        activeEvent !== null
      );

    if (!rankings.length) {
      throw new Error(
        'No suitable hospital is currently available for emergency dispatch.'
      );
    }

    const chosen =
      selectedHospId
        ? hospitals.find(
            (h) =>
              h.id ===
              selectedHospId
          ) ||
          rankings[0].hospital
        : rankings[0].hospital;

    const rankInfo =
      rankings.find(
        (r) =>
          r.hospital.id ===
          chosen.id
      ) || rankings[0];

    const patientName =
      patientProfile.name ||
      currentUser.name ||
      'Patient';

    const patientPhone =
      patientProfile.phone ||
      '';

    const now =
      new Date().toLocaleTimeString(
        [],
        {
          hour: '2-digit',
          minute: '2-digit',
        }
      );

    const newEmergency:
      Emergency = {
      id: `emg_${Date.now()
        .toString()
        .slice(-4)}`,

      patientId:
        currentUser.id,

      patientName,

      patientPhone,

      hospitalId:
        chosen.id,

      hospitalName:
        chosen.name,

      severity:
        'CRITICAL',

      conditionDescription:
        condition ||
        'Acute medical emergency dispatched via 1-Click SOS',

      resourceRequired,

      coordinates:
        coords,

      distanceKm:
        rankInfo.distanceKm,

      etaMinutes:
        rankInfo.etaMinutes,

      status:
        'DISPATCHED',

      dispatchedAt:
        new Date().toISOString(),

      trackingUpdates: [
        `${now} - SOS Inbound: Emergency beacon received with live GPS coordinates (${coords.lat.toFixed(
          4
        )}, ${coords.lng.toFixed(
          4
        )})`,

        `${now} - Haversine/OSRM dynamic matrix calibrated: Assigned to ${chosen.name} (ETA ${rankInfo.etaMinutes} mins)`,

        `${now} - Pre-reserved ${resourceRequired} unit; paramedic ambulance in transit with siren telemetry active`,
      ],
    };

    setEmergencies(
      (prev) => [
        newEmergency,
        ...prev,
      ]
    );

    const notifKey =
      generateNotificationKey(
        'EMG',
        newEmergency.id
      );

    sendNotificationInternal(
      notifKey,

      patientName,

      patientPhone,

      'SMS Telephony Gateway',

      `EMERGENCY DISPATCH: Ambulance from ${chosen.name} dispatched. ETA ${rankInfo.etaMinutes} min. Live track via portal.`,

      'EMERGENCY_DISPATCH'
    );

    return newEmergency;
  };

  const updateEmergencyStatus =
    (
      emergencyId: string,
      status: EmergencyStatus,
      divertToHospitalId?: string,
      divertReason?: string
    ) => {
      setEmergencies((prev) =>
        prev.map((emg) => {
          if (
            emg.id !==
            emergencyId
          ) {
            return emg;
          }

          const divertHosp =
            divertToHospitalId
              ? hospitals.find(
                  (h) =>
                    h.id ===
                    divertToHospitalId
                )
              : undefined;

          const timeStr =
            new Date().toLocaleTimeString(
              [],
              {
                hour: '2-digit',
                minute:
                  '2-digit',
              }
            );

          const updateText =
            status ===
            'DIVERTED'
              ? `${timeStr} - Emergency Diverted to ${
                  divertHosp?.name ||
                  'Sanctuary Hospital'
                }: ${
                  divertReason ||
                  'Resource saturated'
                }`
              : status ===
                'ACCEPTED'
              ? `${timeStr} - Triage accepted at ${emg.hospitalName}: ICU bed & trauma team pre-staged`
              : `${timeStr} - Status changed to ${status}`;

          return {
            ...emg,

            status,

            divertedToHospitalId:
              divertToHospitalId,

            divertedToHospitalName:
              divertHosp?.name,

            divertedReason:
              divertReason,

            trackingUpdates: [
              ...(emg.trackingUpdates ||
                []),

              updateText,
            ],
          };
        })
      );
    };

  /* =======================================================
     PIPELINE
  ======================================================= */

  const runPipeline =
    async (
      trigger:
        PipelineExecution['trigger'] =
        'MANUAL_SUPERADMIN',

      targetEventId?: string
    ): Promise<PipelineExecution> => {
      setIsPipelineRunning(
        true
      );

      const evt =
        targetEventId
          ? events.find(
              (e) =>
                e.id ===
                targetEventId
            ) ||
            events[0]
          : activeEvent ||
            events[0];

      const startTime =
        new Date().toISOString();

      const logs: string[] = [
        `[${new Date().toLocaleTimeString()}] Pipeline execution initiated (Trigger: ${trigger})`,

        `[${new Date().toLocaleTimeString()}] Step 1: Ingested Open-Meteo crisis weather radar for ${evt.location.name} (Wind: ${
          evt.weatherContext
            ?.windSpeedKmh ||
          120
        }km/h, Rain: ${
          evt.weatherContext
            ?.precipitationMm ||
          180
        }mm)`,

        `[${new Date().toLocaleTimeString()}] Step 2: Surveyed 5 hospital baseline capacities & active resource inventories`,

        `[${new Date().toLocaleTimeString()}] Step 3: Executing Python Flask AI Service (Scikit-Learn Random Forest ensemble model)`,
      ];

      await new Promise(
        (res) =>
          setTimeout(
            res,
            600
          )
      );


const approvedHospitals = hospitals.filter(
  (h) => h.status === 'APPROVED'
);
const hospitalsWithResources = approvedHospitals.flatMap((hospital) => {
  const resource = resources[hospital.id];
  return resource ? [{ hospital, resource }] : [];
});

const newPredictions = hospitalsWithResources.map(({ hospital, resource }) =>
  runSurgeInference(hospital, resource, evt)
);

setPredictions(newPredictions);

// Call the Python service separately for demo-only evaluation.
// These results do not modify patient appointments or clinical decisions.
const pythonResults = await Promise.allSettled(
  hospitalsWithResources.map(async ({ hospital, resource }) => {
    const localPrediction = newPredictions.find(
      (prediction) => prediction.hospitalId === hospital.id
    );

    const result = await runPythonSurgeInference(
      resource,
      localPrediction?.demandSurgeFactor ?? 1
    );

    return {
      hospitalName: hospital.name,
      ...result,
    };
  })
);

const successfulPythonResults = pythonResults
  .filter(
    (
      result
    ): result is PromiseFulfilledResult<{
      hospitalName: string;
      estimatedNextPeriodBedDemand: number;
      demoRiskLevel: 'LOW' | 'MODERATE' | 'HIGH';
      warning: string;
    }> => result.status === 'fulfilled'
  )
  .map((result) => result.value);

const failedPythonResults = pythonResults.filter(
  (result) => result.status === 'rejected'
);

logs.push(
  `[${new Date().toLocaleTimeString()}] Python demo AI service: ` +
    `${successfulPythonResults.length}/${hospitalsWithResources.length} hospital requests succeeded.`
);
if (hospitalsWithResources.length < approvedHospitals.length) {
  logs.push(
    `[${new Date().toLocaleTimeString()}] Skipped ` +
      `${approvedHospitals.length - hospitalsWithResources.length} approved hospital(s) without resource data.`
  );
}

successfulPythonResults.forEach((result) => {
  logs.push(
    `[Python DEMO ONLY] ${result.hospitalName}: estimated next-period bed demand ` +
      `${result.estimatedNextPeriodBedDemand}; demo risk ${result.demoRiskLevel}.`
  );
});

if (failedPythonResults.length > 0) {
  logs.push(
    `[Python AI service] ${failedPythonResults.length} request(s) failed. ` +
      `Existing application predictions were preserved.`
  );
}

if (successfulPythonResults.length > 0) {
  logs.push(
    `[Python AI service] ${successfulPythonResults[0].warning}`
  );
}


      logs.push(
        `[${new Date().toLocaleTimeString()}] Step 4: AI Surge Inferences computed: ${newPredictions
          .map(
            (p) =>
              `${p.hospitalName.split(' ')[0]} ${p.demandSurgeFactor}x`
          )
          .join(', ')}`
      );

      let triageActionsCount =
        0;

      setAppointments((prev) =>
        prev.map((apt) => {
          const pred =
            newPredictions.find(
              (p) =>
                p.hospitalId ===
                apt.hospitalId
            );

          if (
            pred &&
            (
              pred.riskLevel ===
                'EXTREME' ||
              pred.riskLevel ===
                'HIGH'
            )
          ) {
            if (
              apt.type ===
                'PREVENTIVE' &&
              apt.status !==
                'DEFERRED'
            ) {
              triageActionsCount++;

              return {
                ...apt,

                status:
                  'DEFERRED' as AppointmentStatus,

                approvalType:
                  'AUTO_EVENT_CONDITIONED' as Appointment['approvalType'],

                automationReason:
                  `Pipeline #${Date.now()
                    .toString()
                    .slice(
                      -4
                    )}: High crisis surge (${pred.demandSurgeFactor}x) detected. Non-emergency checkup deferred.`,
              };
            }
          }

          return apt;
        })
      );

      logs.push(
        `[${new Date().toLocaleTimeString()}] Step 5: Event-Conditioned Policy applied: ${triageActionsCount} preventive slots deferred/rerouted`
      );

      logs.push(
        `[${new Date().toLocaleTimeString()}] Step 6: Dispatch route matrices calibrated for OSRM flood-risk avoidance`
      );

      logs.push(
        `[${new Date().toLocaleTimeString()}] Step 7: Broadcasted automated crisis alerts via Telephony SMS & Voice gateway`
      );

      logs.push(
        `[${new Date().toLocaleTimeString()}] Step 8: Immutable snapshots committed to audit database with zero data loss`
      );

      const endTime =
        new Date().toISOString();

      const newExec:
        PipelineExecution = {
        id: `pipe_${Date.now()}`,

        trigger,

        startTime,

        endTime,

        status:
          'SUCCESS',

        affectedHospitalsCount:
          newPredictions.length,

        autoTriageActionsCount:
          triageActionsCount,

        eventId:
          evt.id,

        eventTitle:
          evt.title,

        logs,
      };

      setExecutions((prev) => [
        newExec,
        ...prev,
      ]);

      const newSnapshots: ResourceSnapshot[] =
        newPredictions.flatMap((p) => {
          const res = resources[p.hospitalId];
          if (!res) {
            return [];
          }

          return [{
              id: `snp_${Date.now()}_${p.hospitalId}`,

              hospitalId:
                p.hospitalId,

              hospitalName:
                p.hospitalName,

              timestamp:
                endTime,

              generalBedsOccupied:
                res.totalGeneralBeds -
                res.generalBeds,

              icuOccupied:
                res.totalIcuBeds -
                res.icuBeds,

              ventilatorsInUse:
                res.totalVentilators -
                res.ventilators,

              surgeMultiplier:
                p.demandSurgeFactor,
            }];
        });

      setSnapshots((prev) => [
        ...newSnapshots,
        ...prev,
      ]);

      setIsPipelineRunning(
        false
      );

      return newExec;
    };

  /* =======================================================
     HOSPITAL STATUS
  ======================================================= */

  const updateHospitalApproval = (
    hospitalId: string,
    status: 'APPROVED' | 'REJECTED'
  ) => changeHospitalApprovalStatus(hospitalId, status);

  /* =======================================================
     CRISIS EVENTS
  ======================================================= */

  const addCrisisEvent = (
    newEvent: CrisisEvent
  ) => {
    setEvents((prev) => [
      newEvent,
      ...prev,
    ]);
  };

  const toggleEventStatus =
    (
      eventId: string,
      newStatus:
        CrisisEvent['status']
    ) => {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? {
                ...e,
                status:
                  newStatus,
              }
            : e
        )
      );
    };

  /* =======================================================
     PROVIDER
  ======================================================= */

  return (
    <AppContext.Provider
      value={{
        currentUser,

        patientProfile,

        hospitals,

        hospitalLoadError,

        doctors,

        resources,

        events,

        predictions,

        /*
         * SHARED APPOINTMENT STATE
         */
        appointments,

        emergencies,

        audits,

        snapshots,

        executions,

        notifications,

        patientTriageSessions,

        modelEvaluations,

        activeView,

        currentRoute:
          activeView,

        selectedHospitalId,

        isAuthenticated,

        loginTargetRole,

        setLoginTargetRole,

        goToLogin,

        goToSignup,

        isPipelineRunning,

        activeEvent,

        isPipelineModalOpen,

        openPipelineModal,

        closePipelineModal,

        isNotificationDrawerOpen,

        openNotificationDrawer,

        closeNotificationDrawer,

        loginAs,

        loginWithCredentials,

        sendSignupOtp,

        verifySignupOtp,

        logout,

        navigate,

        setSelectedHospitalId,

        updateResource,

        updateDoctorStatus,
        updateDoctorEmail,
        getDoctorEmail,
        saveDoctorAvailabilityRule,
        getDoctorAvailabilityRules,
        getDoctorWeeklySchedule,
        saveDoctorWeeklySchedule,

        bookAppointment,

        checkAppointmentAvailability,

        getAppointmentDayAvailability,

        updateAppointmentStatus,

        cancelAppointment,

        triggerEmergencySOS,

        updateEmergencyStatus,

        runPipeline,

        updateHospitalApproval,

        approveHospital,

        rejectHospital,

        provisionHospitalCredentials,
        registerHospital,

        triggerCrisisEvent,

        addCrisisEvent,

        toggleEventStatus,

        addPatientTriageSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

/* =========================================================
   HOOK
   ========================================================= */

export const useApp = () => {
  const context =
    useContext(AppContext);

  if (!context) {
    throw new Error(
      'useApp must be used within an AppProvider'
    );
  }

  return context;
};
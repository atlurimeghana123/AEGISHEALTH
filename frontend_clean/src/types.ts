export type UserRole = 'PATIENT' | 'HOSPITAL' | 'SUPERADMIN';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  avatar?: string;
  associatedHospitalId?: string; // If role === 'HOSPITAL'
  password?: string;
  token?: string; // JWT token from Spring Boot backend
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Patient {
  userId: string;
  patientCode: string;
  name: string;
  phone: string;
  email: string;
  age: number;
  bloodGroup: string;
  coordinates: Coordinates;
  address: string;
  emergencyContact: string;
}

export type HospitalTier =
  | 'Tier-1 Trauma Center'
  | 'Super-Specialty'
  | 'General Hospital'
  | 'Community Care'
  | 'TIER_1_APEX'
  | 'TIER_2_DISTRICT'
  | 'TIER_3_COMMUNITY';

export interface Hospital {
  id: string;
  userId: string;
  hospitalCode: string;
  name: string;
  tagline: string;
  address: string;
  coordinates: Coordinates;
  status: 'APPROVED' | 'PENDING' | 'REJECTED' | 'SUSPENDED';
  tier: HospitalTier;
  contactPhone: string;
  phone?: string;
  email: string;
  loginEmail?: string;
  loginEnabled?: boolean;
  specialties: string[];
  registeredDate: string;
}

export interface HospitalRegistrationInput {
  loginEmail: string;
  hospitalCode: string;
  name: string;
  tagline: string;
  address: string;
  coordinates: Coordinates;
  tier: HospitalTier;
  phone: string;
  specialties: string[];
}

export interface Doctor {
  id: string;
  hospitalId: string;
  name: string;
  specialization: string;
  qualification: string;
  status: 'AVAILABLE' | 'ON_DUTY' | 'IN_SURGERY' | 'OFF_DUTY' | 'UNAVAILABLE';
  experienceYears: number;
  roomNumber: string;
  currentPatientCount: number;
  maxPatientsPerShift: number;
  shift: 'Morning (08:00 - 14:00)' | 'Evening (14:00 - 20:00)' | 'Night (20:00 - 08:00)';
  avatarUrl?: string;
  email?: string;
}

export interface HospitalResource {
  id: string;
  hospitalId: string;
  // Available vs Total
  generalBeds: number;
  totalGeneralBeds: number;
  icuBeds: number;
  totalIcuBeds: number;
  ventilators: number;
  totalVentilators: number;
  ambulances: number;
  totalAmbulances: number;
  oxygenCylinders: number;
  totalOxygenCylinders: number;
  bloodUnits: {
    'A+': number;
    'A-': number;
    'B+': number;
    'B-': number;
    'AB+': number;
    'AB-': number;
    'O+': number;
    'O-': number;
  };
  lastUpdated: string;
}

export type AppointmentApprovalType = 'MANUAL_REVIEW' | 'AUTO_EVENT_CONDITIONED' | 'SYSTEM_ROUTINE';
export type AppointmentStatus = 'CONFIRMED' | 'PENDING' | 'DEFERRED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export type AppointmentCategory = 'ROUTINE' | 'SPECIALIST' | 'PREVENTIVE' | 'URGENT' | 'URGENT_TRIAGE';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  hospitalId: string;
  hospitalName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  slot: string; // e.g., "10:30 AM"
  date: string; // e.g., "2026-09-22"
  type: AppointmentCategory;
  status: AppointmentStatus;
  doctorUnavailable?: boolean;
  approvalType: AppointmentApprovalType;
  automationReason?: string;
  symptoms: string;
  createdAt: string;
}

export type EmergencySeverity = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'SEVERE';
export type EmergencyStatus = 'DISPATCHED' | 'IN_TRANSIT' | 'ACCEPTED' | 'DIVERTED' | 'RESOLVED';

export interface Emergency {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  hospitalId: string;
  hospitalName: string;
  severity: EmergencySeverity;
  conditionDescription: string;
  resourceRequired: 'ICU' | 'VENTILATOR' | 'AMBULANCE' | 'SURGERY' | 'ICU_BED' | 'GENERAL_BED' | 'AMBULANCE_ONLY';
  coordinates: Coordinates;
  distanceKm: number;
  etaMinutes: number;
  status: EmergencyStatus;
  divertedToHospitalId?: string;
  divertedToHospitalName?: string;
  divertedReason?: string;
  dispatchedAt: string;
  trackingUpdates?: string[];
}

export interface ResourceAudit {
  id: string;
  hospitalId: string;
  hospitalName: string;
  resourceType: 'General Beds' | 'ICU Beds' | 'Ventilators' | 'Ambulances' | 'Oxygen Cylinders' | 'Blood Reserve' | string;
  actionType?: string;
  automated?: boolean;
  previousValue: number;
  newValue: number;
  delta: number;
  actor: string;
  reason: string;
  timestamp: string;
}

export interface ResourceSnapshot {
  id: string;
  hospitalId: string;
  hospitalName: string;
  timestamp: string;
  generalBedsOccupied: number;
  icuOccupied: number;
  ventilatorsInUse: number;
  surgeMultiplier: number;
}

export type CrisisEventType = 'CYCLONE' | 'FLOOD' | 'EPIDEMIC' | 'HEATWAVE' | 'MASS_CASUALTY';
export type CrisisSeverity = 'EXTREME' | 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';

export interface WeatherTelemetry {
  windSpeedKmph: number;
  gustSpeedKmph: number;
  precipitationMm: number;
  pressureHpa: number;
  temperatureC: number;
}

export interface CrisisEvent {
  id: string;
  eventCode?: string;
  title: string;
  eventType?: CrisisEventType;
  type?: CrisisEventType;
  severity: CrisisSeverity;
  status: 'ACTIVE' | 'MONITORING' | 'RESOLVED';
  location: {
    name?: string;
    lat: number;
    lng: number;
  };
  radiusKm?: number;
  blastRadiusKm?: number;
  weatherContext?: {
    source: string;
    windSpeedKmh: number;
    precipitationMm: number;
    temperatureC: number;
    floodRiskIndex: number;
  };
  weatherTelemetry?: WeatherTelemetry;
  startedAt?: string;
  startTime?: string;
  summary: string;
}

export interface SurgePrediction {
  id: string;
  eventId: string;
  hospitalId: string;
  hospitalName: string;
  demandSurgeFactor: number; // e.g. 2.4x
  expectedShortage: {
    generalBeds: number;
    icuBeds: number;
    ventilators: number;
    oxygenCylinders: number;
  };
  riskLevel: 'EXTREME' | 'HIGH' | 'MODERATE' | 'LOW';
  confidenceScore: number; // 0 - 100%
  generatedAt: string;
  remedyAction: string;
}

export interface PipelineExecution {
  id: string;
  trigger: 'SCHEDULED' | 'MANUAL_SUPERADMIN' | 'CRISIS_SENSOR_THRESHOLD';
  startTime: string;
  endTime: string;
  status: 'SUCCESS' | 'RUNNING' | 'FAILED';
  affectedHospitalsCount: number;
  autoTriageActionsCount: number;
  eventId: string;
  eventTitle: string;
  logs: string[];
}

export interface NotificationRecord {
  id: string;
  idempotencyKey: string; // e.g. "REM-24H-APT-904-20260922"
  recipient: string;
  phone: string;
  channel: 'SMS Telephony Gateway' | 'Voice Telephony API' | 'In-App Critical Push' | string;
  type?: string;
  content: string;
  body?: string;
  status: 'SENT' | 'DELIVERED' | 'QUEUED' | 'SIMULATED';
  timestamp: string;
  category: 'APPOINTMENT_REMINDER' | 'CRISIS_SURGE_ALERT' | 'EMERGENCY_DISPATCH';
}

export interface PatientTriageRecord {
  id: string;
  patientId: string;
  patientName: string;
  timestamp: string;
  symptomsText: string;
  symptomCategory: 'Respiratory' | 'Cardiac' | 'Trauma' | 'Infectious' | 'Gastrointestinal' | 'General';
  urgencyLevel: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'MILD';
  recommendedAction: string;
  suggestedHospitalId?: string;
  suggestedHospitalName?: string;
  vitalFlags?: string[];
  sosDispatched?: boolean;
}

export interface ModelEvaluationObservation {
  id: string;
  hospitalId: string;
  hospitalName: string;
  timestamp: string;
  predictedDemand: number;
  actualDemand: number;
  error: number; // actual - predicted
  absoluteError: number;
  squaredError: number;
  surgeMultiplier: number;
}

export interface HospitalRegistrationRequest {
  id: string;
  name: string;
  hospitalCode: string;
  email: string;
  phone: string;
  tier: HospitalTier;
  address: string;
  coordinates: Coordinates;
  specialties: string[];
  generalBeds: number;
  icuBeds: number;
  ventilators: number;
  ambulances: number;
  requestedAt: string;
  adminName: string;
  adminPassword?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

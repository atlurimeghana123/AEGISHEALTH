import { Doctor } from '../types';

const DOCTOR_STATUSES = new Set<Doctor['status']>([
  'AVAILABLE',
  'ON_DUTY',
  'IN_SURGERY',
  'OFF_DUTY',
  'UNAVAILABLE',
]);

const DOCTOR_SHIFTS = new Set<Doctor['shift']>([
  'Morning (08:00 - 14:00)',
  'Evening (14:00 - 20:00)',
  'Night (20:00 - 08:00)',
]);

const DOCTOR_STRING_FIELDS = new Set([
  'name',
  'specialization',
  'qualification',
  'roomNumber',
]);

const DOCTOR_NUMBER_FIELDS = new Set([
  'experienceYears',
  'currentPatientCount',
  'maxPatientsPerShift',
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isValidPortraitUrl = (value: unknown): value is string => {
  if (!isNonEmptyString(value)) {
    return false;
  }

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const isValidSavedField = (field: string, value: unknown): boolean => {
  if (field === 'id' || field === 'hospitalId' || DOCTOR_STRING_FIELDS.has(field)) {
    return isNonEmptyString(value);
  }

  if (field === 'status') {
    return typeof value === 'string' && DOCTOR_STATUSES.has(value as Doctor['status']);
  }

  if (field === 'shift') {
    return typeof value === 'string' && DOCTOR_SHIFTS.has(value as Doctor['shift']);
  }

  if (field === 'avatarUrl') {
    return isValidPortraitUrl(value);
  }

  if (DOCTOR_NUMBER_FIELDS.has(field)) {
    return (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 0 &&
      (field !== 'maxPatientsPerShift' || value > 0)
    );
  }

  return value !== undefined && value !== null;
};

const isCompleteDoctor = (
  doctor: Record<string, unknown>
): doctor is Record<string, unknown> & Doctor =>
  isNonEmptyString(doctor.id) &&
  isNonEmptyString(doctor.hospitalId) &&
  isNonEmptyString(doctor.name) &&
  isNonEmptyString(doctor.specialization) &&
  isNonEmptyString(doctor.qualification) &&
  isNonEmptyString(doctor.roomNumber) &&
  DOCTOR_STATUSES.has(doctor.status as Doctor['status']) &&
  DOCTOR_SHIFTS.has(doctor.shift as Doctor['shift']) &&
  isValidSavedField('experienceYears', doctor.experienceYears) &&
  isValidSavedField('currentPatientCount', doctor.currentPatientCount) &&
  isValidSavedField('maxPatientsPerShift', doctor.maxPatientsPerShift);

export const getDoctorIdentityKey = (
  hospitalId: string,
  doctorId: string
): string =>
  JSON.stringify([hospitalId, doctorId]);

export const mergeDoctorRoster = (
  seededDoctors: Doctor[],
  savedValue: unknown
): Doctor[] => {
  if (!Array.isArray(savedValue)) {
    return seededDoctors;
  }

  const savedDoctorsByIdentity = new Map<string, Record<string, unknown>>();

  for (const savedValueEntry of savedValue) {
    if (
      !isRecord(savedValueEntry) ||
      !isNonEmptyString(savedValueEntry.hospitalId) ||
      !isNonEmptyString(savedValueEntry.id)
    ) {
      continue;
    }

    const identity = getDoctorIdentityKey(
      savedValueEntry.hospitalId,
      savedValueEntry.id
    );
    const mergedSavedDoctor = {
      ...(savedDoctorsByIdentity.get(identity) ?? {}),
    };

    for (const [field, value] of Object.entries(savedValueEntry)) {
      if (isValidSavedField(field, value)) {
        mergedSavedDoctor[field] = value;
      }
    }

    mergedSavedDoctor.id = savedValueEntry.id;
    mergedSavedDoctor.hospitalId = savedValueEntry.hospitalId;
    savedDoctorsByIdentity.set(identity, mergedSavedDoctor);
  }

  const seededIdentities = new Set(
    seededDoctors.map((doctor) =>
      getDoctorIdentityKey(doctor.hospitalId, doctor.id)
    )
  );
  const mergedSeededDoctors = seededDoctors.map((seededDoctor) => {
    const savedDoctor = savedDoctorsByIdentity.get(
      getDoctorIdentityKey(seededDoctor.hospitalId, seededDoctor.id)
    );

    if (!savedDoctor) {
      return seededDoctor;
    }

    const mergedDoctor = {
      ...seededDoctor,
      ...savedDoctor,
      id: seededDoctor.id,
      hospitalId: seededDoctor.hospitalId,
    };

    return isCompleteDoctor(mergedDoctor) ? mergedDoctor : seededDoctor;
  });
  const savedCustomDoctors: Doctor[] = [];

  for (const [identity, savedDoctor] of savedDoctorsByIdentity) {
    if (seededIdentities.has(identity)) {
      continue;
    }

    if (!isCompleteDoctor(savedDoctor)) {
      continue;
    }

    savedCustomDoctors.push(savedDoctor);
  }

  return [...mergedSeededDoctors, ...savedCustomDoctors];
};

export const updateDoctorStatusByIdentity = (
  doctors: Doctor[],
  hospitalId: string,
  doctorId: string,
  status: Doctor['status']
): Doctor[] =>
  doctors.map((doctor) =>
    doctor.hospitalId === hospitalId && doctor.id === doctorId
      ? { ...doctor, status }
      : doctor
  );

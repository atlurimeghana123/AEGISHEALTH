import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_DOCTORS, INITIAL_HOSPITALS } from './mockData';
import {
  mergeDoctorRoster,
  updateDoctorStatusByIdentity,
} from './doctorRoster';
import { Doctor } from '../types';

const originalDoctorsForHospital = (hospitalId: string): Doctor[] =>
  INITIAL_DOCTORS.filter(
    (doctor) =>
      doctor.hospitalId === hospitalId &&
      Number(doctor.id.slice(doctor.id.lastIndexOf('_') + 1)) <= 8
  );

test('seeded roster has ten doctors for each of twenty hospitals', () => {
  assert.equal(INITIAL_HOSPITALS.length, 20);
  assert.equal(INITIAL_DOCTORS.length, 200);

  for (const hospital of INITIAL_HOSPITALS) {
    assert.equal(
      INITIAL_DOCTORS.filter((doctor) => doctor.hospitalId === hospital.id)
        .length,
      10,
      hospital.id
    );
  }
});

test('preserves valid customizations on an existing seeded doctor', () => {
  const seededDoctor = INITIAL_DOCTORS[0];
  const customizedDoctor: Doctor = {
    ...seededDoctor,
    name: 'Locally Customized Doctor',
    avatarUrl: 'https://example.test/custom-doctor.jpg',
    specialization: 'Custom Specialty',
    shift: 'Night (20:00 - 08:00)',
    status: 'OFF_DUTY',
    qualification: 'Custom qualification',
    roomNumber: 'CUSTOM-101',
    experienceYears: 28,
    currentPatientCount: 6,
    maxPatientsPerShift: 12,
    email: 'custom@example.test',
  };

  const [mergedDoctor] = mergeDoctorRoster(INITIAL_DOCTORS, [customizedDoctor]);

  assert.deepEqual(mergedDoctor, customizedDoctor);
});

test('uses seeded defaults for invalid saved fields while retaining valid extras', () => {
  const seededDoctor = INITIAL_DOCTORS[0];
  const mergedDoctor = mergeDoctorRoster(INITIAL_DOCTORS, [
    {
      ...seededDoctor,
      name: '',
      avatarUrl: 'javascript:alert(1)',
      specialization: null,
      shift: 'Invalid shift',
      status: 'Invalid status',
      customLabel: 'Preserved custom field',
    },
  ])[0];

  assert.equal(mergedDoctor.name, seededDoctor.name);
  assert.equal(mergedDoctor.avatarUrl, seededDoctor.avatarUrl);
  assert.equal(mergedDoctor.specialization, seededDoctor.specialization);
  assert.equal(mergedDoctor.shift, seededDoctor.shift);
  assert.equal(mergedDoctor.status, seededDoctor.status);
  assert.ok('customLabel' in mergedDoctor);
  assert.equal(mergedDoctor.customLabel, 'Preserved custom field');
});

test('adds missing seeded doctors without replacing existing saved records', () => {
  const originalDoctors = INITIAL_HOSPITALS.flatMap((hospital) =>
    originalDoctorsForHospital(hospital.id)
  );
  const savedDoctors = originalDoctors.map((doctor, index) =>
    index === 0
      ? { ...doctor, name: 'Existing Saved Name', status: 'ON_DUTY' as const }
      : doctor
  );
  const customizedDoctor = savedDoctors[0];
  const mergedDoctors = mergeDoctorRoster(INITIAL_DOCTORS, savedDoctors);

  assert.equal(mergedDoctors.length, 200);
  assert.equal(
    mergedDoctors.find(
      (doctor) =>
        doctor.hospitalId === customizedDoctor.hospitalId &&
        doctor.id === customizedDoctor.id
    )?.name,
    customizedDoctor.name
  );
  assert.equal(
    mergedDoctors.find(
      (doctor) =>
        doctor.hospitalId === customizedDoctor.hospitalId &&
        doctor.id === customizedDoctor.id
    )?.status,
    customizedDoctor.status
  );

  for (const originalDoctor of originalDoctors) {
    assert.ok(
      mergedDoctors.some(
        (doctor) =>
          doctor.hospitalId === originalDoctor.hospitalId &&
          doctor.id === originalDoctor.id
      )
    );
  }
});

test('retains a valid custom doctor not included in the seed roster', () => {
  const customDoctor: Doctor = {
    ...INITIAL_DOCTORS[0],
    id: 'custom_1',
    name: 'Custom Doctor',
    hospitalId: 'hosp_custom',
  };
  const mergedDoctors = mergeDoctorRoster(INITIAL_DOCTORS, [customDoctor]);

  assert.equal(
    mergedDoctors.filter(
      (doctor) =>
        doctor.hospitalId === customDoctor.hospitalId &&
        doctor.id === customDoctor.id
    ).length,
    1
  );
});

test('treats the same doctor ID in different hospitals as separate identities', () => {
  const seededDoctor = INITIAL_DOCTORS[0];
  const secondHospitalDoctor: Doctor = {
    ...seededDoctor,
    hospitalId: 'hosp_other',
    name: 'Same ID, Different Hospital',
    status: 'OFF_DUTY',
  };
  const mergedDoctors = mergeDoctorRoster(INITIAL_DOCTORS, [
    secondHospitalDoctor,
  ]);

  assert.equal(seededDoctor.id, secondHospitalDoctor.id);
  assert.equal(
    mergedDoctors.find(
      (doctor) =>
        doctor.hospitalId === seededDoctor.hospitalId &&
        doctor.id === seededDoctor.id
    )?.name,
    seededDoctor.name
  );
  assert.equal(
    mergedDoctors.find(
      (doctor) =>
        doctor.hospitalId === secondHospitalDoctor.hospitalId &&
        doctor.id === secondHospitalDoctor.id
    )?.status,
    'OFF_DUTY'
  );
});

test('deduplicates composite identities using the last valid saved field values', () => {
  const seededDoctor = INITIAL_DOCTORS[0];
  const customDoctor: Doctor = {
    ...seededDoctor,
    id: 'custom_duplicate',
    name: 'Original Custom Name',
  };
  const mergedDoctors = mergeDoctorRoster(INITIAL_DOCTORS, [
    {
      ...seededDoctor,
      name: 'Earlier Saved Name',
      status: 'OFF_DUTY',
    },
    {
      ...seededDoctor,
      name: 'Latest Saved Name',
      status: 'NOT_A_VALID_STATUS',
    },
    customDoctor,
    { ...customDoctor, name: 'Latest Custom Name' },
    null,
    { id: 'missing-hospital', name: 'Malformed Doctor' },
  ]);
  const mergedSeededDoctor = mergedDoctors.find(
    (doctor) =>
      doctor.hospitalId === seededDoctor.hospitalId &&
      doctor.id === seededDoctor.id
  );
  const mergedCustomDoctors = mergedDoctors.filter(
    (doctor) =>
      doctor.hospitalId === customDoctor.hospitalId &&
      doctor.id === customDoctor.id
  );

  assert.equal(mergedSeededDoctor?.name, 'Latest Saved Name');
  assert.equal(mergedSeededDoctor?.status, 'OFF_DUTY');
  assert.equal(mergedCustomDoctors.length, 1);
  assert.equal(mergedCustomDoctors[0].name, 'Latest Custom Name');
});

test('repeated initialization keeps roster size, identities, and customizations stable', () => {
  const seededDoctor = INITIAL_DOCTORS[0];
  const savedDoctor: Doctor = {
    ...seededDoctor,
    name: 'Persisted Custom Name',
    status: 'ON_DUTY',
  };
  const firstMerge = mergeDoctorRoster(INITIAL_DOCTORS, [savedDoctor]);
  const secondMerge = mergeDoctorRoster(INITIAL_DOCTORS, firstMerge);

  assert.equal(firstMerge.length, secondMerge.length);
  assert.deepEqual(
    secondMerge.map((doctor) => [doctor.hospitalId, doctor.id]),
    firstMerge.map((doctor) => [doctor.hospitalId, doctor.id])
  );
  assert.equal(
    secondMerge.find(
      (doctor) =>
        doctor.hospitalId === savedDoctor.hospitalId &&
        doctor.id === savedDoctor.id
    )?.name,
    savedDoctor.name
  );
});

test('updates status only for the matching hospital-scoped doctor identity', () => {
  const firstHospitalDoctor: Doctor = {
    ...INITIAL_DOCTORS[0],
    id: 'shared_doctor_id',
    hospitalId: 'hosp_1',
    status: 'AVAILABLE',
  };
  const secondHospitalDoctor: Doctor = {
    ...firstHospitalDoctor,
    hospitalId: 'hosp_2',
    status: 'ON_DUTY',
  };
  const updatedDoctors = updateDoctorStatusByIdentity(
    [firstHospitalDoctor, secondHospitalDoctor],
    'hosp_1',
    'shared_doctor_id',
    'OFF_DUTY'
  );

  assert.equal(updatedDoctors[0].status, 'OFF_DUTY');
  assert.equal(updatedDoctors[1].status, 'ON_DUTY');
});

test('ignores malformed saved entries without discarding valid records', () => {
  const customDoctor: Doctor = {
    ...INITIAL_DOCTORS[0],
    id: 'valid_custom',
    hospitalId: 'hosp_custom',
    name: 'Valid Custom Doctor',
  };
  const mergedDoctors = mergeDoctorRoster(INITIAL_DOCTORS, [
    null,
    { id: 'missing-hospital' },
    { hospitalId: 'hosp_custom', id: 'incomplete_custom' },
    customDoctor,
  ]);

  assert.equal(mergedDoctors.length, INITIAL_DOCTORS.length + 1);
  assert.ok(
    mergedDoctors.some(
      (doctor) =>
        doctor.hospitalId === customDoctor.hospitalId &&
        doctor.id === customDoctor.id
    )
  );
});

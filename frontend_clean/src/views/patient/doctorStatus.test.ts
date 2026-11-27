import assert from 'node:assert/strict';
import test from 'node:test';
import { getDoctorStatusDisplay } from './doctorStatus.ts';

test('maps only the four supported appointment duty statuses', () => {
  assert.equal(getDoctorStatusDisplay('ON_DUTY').label, 'ON DUTY');
  assert.equal(getDoctorStatusDisplay('IN_SURGERY').label, 'IN SURGERY');
  assert.equal(getDoctorStatusDisplay('OFF_DUTY').label, 'OFF DUTY');
  assert.equal(
    getDoctorStatusDisplay('UNAVAILABLE').label,
    'UNAVAILABLE / FULLY BOOKED'
  );
});

test('does not present extra duty-status categories before availability loads', () => {
  assert.equal(getDoctorStatusDisplay(undefined).label, '');
  assert.equal(getDoctorStatusDisplay(null).label, '');
  assert.equal(getDoctorStatusDisplay('UNKNOWN').label, '');
  assert.equal(getDoctorStatusDisplay('AVAILABLE').label, '');
  assert.equal(getDoctorStatusDisplay('ON_CALL').label, '');
});

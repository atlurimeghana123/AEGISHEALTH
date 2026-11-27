import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DoctorEmailRequestError,
  getDoctorEmail,
  isValidDoctorEmail,
  isVerifiedDoctorIdentity,
  putDoctorEmail,
} from './doctorEmail.ts';

test('validates doctor email addresses', () => {
  assert.equal(isValidDoctorEmail('doctor@example.org'), true);
  assert.equal(isValidDoctorEmail(' doctor+clinic@example.co.in '), true);
  assert.equal(isValidDoctorEmail(''), false);
  assert.equal(isValidDoctorEmail('doctor.example.org'), false);
  assert.equal(isValidDoctorEmail('doctor@'), false);
  assert.equal(isValidDoctorEmail('doctor @example.org'), false);
  assert.equal(isValidDoctorEmail(`${'a'.repeat(250)}@example.org`), false);
});

test('accepts only doctor identities present in the backend-matched roster', () => {
  assert.equal(
    isVerifiedDoctorIdentity({
      id: 'doc_hosp_1_1',
      hospitalId: 'hosp_1',
      name: 'Dr. Arvind Sharma',
    }),
    true
  );
  assert.equal(
    isVerifiedDoctorIdentity({
      id: 'doc_hosp_1_1',
      hospitalId: 'hosp_2',
      name: 'Dr. Arvind Sharma',
    }),
    false
  );
  assert.equal(
    isVerifiedDoctorIdentity({
      id: 'doc_hosp_1_1',
      hospitalId: 'hosp_1',
      name: 'Dr. Different Person',
    }),
    false
  );
});

test('sends an authenticated update and returns the saved profile', async () => {
  let requestedUrl = '';
  let requestedInit: RequestInit | undefined;
  const profile = {
    hospitalId: 'hosp_1',
    doctorId: 'doc_hosp_1_1',
    doctorName: 'Dr. Arvind Sharma',
    email: 'doctor@example.org',
  };

  const result = await putDoctorEmail(
    'doc_hosp_1_1',
    ' Doctor@Example.org ',
    { Authorization: 'Bearer test-token' },
    async (input, init) => {
      requestedUrl = String(input);
      requestedInit = init;
      return new Response(JSON.stringify(profile), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  );

  assert.equal(requestedUrl, '/api/hospital/doctors/doc_hosp_1_1/email');
  assert.equal(requestedInit?.method, 'PUT');
  assert.equal(
    (requestedInit?.headers as Record<string, string>).Authorization,
    'Bearer test-token'
  );
  assert.deepEqual(JSON.parse(String(requestedInit?.body)), {
    email: 'doctor@example.org',
  });
  assert.deepEqual(result, profile);
});

test('retrieves a saved doctor email using the authenticated GET endpoint', async () => {
  let requestedUrl = '';
  let requestedInit: RequestInit | undefined;
  const profile = {
    hospitalId: 'hosp_1',
    doctorId: 'doc_hosp_1_1',
    doctorName: 'Dr. Arvind Sharma',
    email: 'doctor@example.org',
  };

  const result = await getDoctorEmail(
    'doc_hosp_1_1',
    { Authorization: 'Bearer test-token' },
    async (input, init) => {
      requestedUrl = String(input);
      requestedInit = init;
      return new Response(JSON.stringify(profile), { status: 200 });
    }
  );

  assert.equal(requestedUrl, '/api/hospital/doctors/doc_hosp_1_1/email');
  assert.equal(requestedInit?.method, 'GET');
  assert.equal(
    (requestedInit?.headers as Record<string, string>).Authorization,
    'Bearer test-token'
  );
  assert.deepEqual(result, profile);
});

test('retrieves a doctor profile with no configured email as null', async () => {
  const result = await getDoctorEmail(
    'doc_hosp_1_1',
    {},
    async () =>
      new Response(JSON.stringify({
        hospitalId: 'hosp_1',
        doctorId: 'doc_hosp_1_1',
        doctorName: 'Dr. Arvind Sharma',
        email: null,
      }), { status: 200 })
  );

  assert.equal(result.email, null);
});

test('surfaces doctor-not-found and unauthorized retrieval errors', async () => {
  for (const [status, message] of [
    [400, 'Doctor profile not found'],
    [401, 'Your session has expired. Please sign in again.'],
    [403, 'You are not authorized to access this doctor email.'],
  ] as const) {
    await assert.rejects(
      getDoctorEmail(
        'doc_hosp_1_1',
        {},
        async () =>
          new Response(status === 400 ? JSON.stringify({ message }) : null, {
            status,
          })
      ),
      (error: unknown) =>
        error instanceof DoctorEmailRequestError &&
        error.status === status &&
        error.message === message
    );
  }
});

test('surfaces backend validation and duplicate-address errors', async () => {
  for (const message of [
    'Email must be valid',
    'This email address is already assigned to another doctor',
  ]) {
    await assert.rejects(
      putDoctorEmail(
        'doc_hosp_1_1',
        'doctor@example.org',
        {},
        async () =>
          new Response(JSON.stringify({ message }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          })
      ),
      (error: unknown) =>
        error instanceof DoctorEmailRequestError &&
        error.status === 400 &&
        error.message === message
    );
  }
});

test('surfaces unauthorized responses and invalid input without sending', async () => {
  await assert.rejects(
    putDoctorEmail(
      'doc_hosp_1_1',
      'doctor@example.org',
      {},
      async () =>
        new Response(JSON.stringify({ message: 'Access denied' }), {
          status: 403,
        })
    ),
    (error: unknown) =>
      error instanceof DoctorEmailRequestError &&
      error.status === 403 &&
      error.message === 'Access denied'
  );

  let requestSent = false;
  await assert.rejects(
    putDoctorEmail(
      'doc_hosp_1_1',
      'invalid-email',
      {},
      async () => {
        requestSent = true;
        return new Response(null, { status: 200 });
      }
    ),
    /Enter a valid email address/
  );
  assert.equal(requestSent, false);
});

test('provides useful fallback errors for expired, missing, and server failures', async () => {
  for (const [status, message] of [
    [401, 'Your session has expired. Please sign in again.'],
    [404, 'The doctor profile could not be found.'],
    [500, 'The server could not complete this doctor email request. Please try again.'],
  ] as const) {
    await assert.rejects(
      putDoctorEmail(
        'doc_hosp_1_1',
        'doctor@example.org',
        {},
        async () => new Response(null, { status })
      ),
      (error: unknown) =>
        error instanceof DoctorEmailRequestError &&
        error.status === status &&
        error.message === message
    );
  }
});

test('reports network failures for retry', async () => {
  await assert.rejects(
    putDoctorEmail(
      'doc_hosp_1_1',
      'doctor@example.org',
      {},
      async () => {
        throw new TypeError('network unavailable');
      }
    ),
    /Unable to reach the server\. network unavailable/
  );
});

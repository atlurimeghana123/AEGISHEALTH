import { INITIAL_DOCTORS } from '../data/mockData';
import { Doctor } from '../types';

export interface DoctorEmailProfile {
  hospitalId: string;
  doctorId: string;
  doctorName: string;
  email: string | null;
}

export class DoctorEmailRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = 'DoctorEmailRequestError';
  }
}

export const isValidDoctorEmail = (email: string): boolean => {
  const normalizedEmail = email.trim();
  return normalizedEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
};

export const isVerifiedDoctorIdentity = (
  doctor: Pick<Doctor, 'id' | 'hospitalId' | 'name'>
): boolean =>
  INITIAL_DOCTORS.some(
    (seededDoctor) =>
      seededDoctor.id === doctor.id &&
      seededDoctor.hospitalId === doctor.hospitalId &&
      seededDoctor.name === doctor.name
  );

const responseErrorMessage = (
  responseText: string,
  status: number
): string => {
  try {
    const body: unknown = JSON.parse(responseText);
    if (body && typeof body === 'object') {
      const { message, error } = body as {
        message?: unknown;
        error?: unknown;
      };
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
      if (typeof error === 'string' && error.trim()) {
        return error;
      }
    }
  } catch {
    if (responseText.trim()) {
      return responseText.trim();
    }
  }

  if (status === 401) {
    return 'Your session has expired. Please sign in again.';
  }
  if (status === 403) {
    return 'You are not authorized to access this doctor email.';
  }
  if (status === 404) {
    return 'The doctor profile could not be found.';
  }
  if (status >= 500) {
    return 'The server could not complete this doctor email request. Please try again.';
  }
  return `Request failed with status ${status}.`;
};

const parseDoctorEmailProfile = (
  responseText: string
): DoctorEmailProfile => {
  let body: unknown;
  try {
    body = JSON.parse(responseText);
  } catch {
    throw new DoctorEmailRequestError(
      'The server returned an invalid doctor profile response.'
    );
  }

  if (
    !body ||
    typeof body !== 'object' ||
    !('hospitalId' in body) ||
    !('doctorId' in body) ||
    !('doctorName' in body) ||
    !('email' in body) ||
    typeof body.hospitalId !== 'string' ||
    typeof body.doctorId !== 'string' ||
    typeof body.doctorName !== 'string' ||
    (typeof body.email !== 'string' && body.email !== null)
  ) {
    throw new DoctorEmailRequestError(
      'The server returned an invalid doctor profile response.'
    );
  }

  return {
    hospitalId: body.hospitalId,
    doctorId: body.doctorId,
    doctorName: body.doctorName,
    email: body.email,
  };
};

const requestDoctorEmailProfile = async (
  doctorId: string,
  method: 'GET' | 'PUT',
  headers: HeadersInit,
  request: typeof fetch,
  email?: string
): Promise<DoctorEmailProfile> => {
  let response: Response;
  try {
    response = await request(
      `/api/hospital/doctors/${encodeURIComponent(doctorId)}/email`,
      {
        method,
        headers,
        ...(email === undefined ? {} : { body: JSON.stringify({ email }) }),
      }
    );
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : '';
    throw new DoctorEmailRequestError(
      `Unable to reach the server.${detail}`
    );
  }

  const responseText = await response.text();
  if (!response.ok) {
    throw new DoctorEmailRequestError(
      responseErrorMessage(responseText, response.status),
      response.status
    );
  }
  return parseDoctorEmailProfile(responseText);
};

export const getDoctorEmail = async (
  doctorId: string,
  headers: HeadersInit,
  request: typeof fetch = fetch
): Promise<DoctorEmailProfile> =>
  requestDoctorEmailProfile(doctorId, 'GET', headers, request);

export const putDoctorEmail = async (
  doctorId: string,
  email: string,
  headers: HeadersInit,
  request: typeof fetch = fetch
): Promise<DoctorEmailProfile> => {
  const normalizedEmail = email.trim().toLowerCase();
  if (!isValidDoctorEmail(normalizedEmail)) {
    throw new DoctorEmailRequestError('Enter a valid email address.');
  }

  return requestDoctorEmailProfile(
    doctorId,
    'PUT',
    headers,
    request,
    normalizedEmail
  );
};

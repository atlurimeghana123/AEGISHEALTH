
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getDoctorStatusDisplay } from './doctorStatus';
import { AppointmentCategory } from '../../types';
import { getDoctorIdentityKey } from '../../data/doctorRoster';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  HeartPulse,
  Hospital,
  Info,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
  Stethoscope,
  Star,
  UserRound,
  Users,
  X,
  XCircle,
} from 'lucide-react';

/* =========================================================
   TYPES
========================================================= */

interface NotificationLog {
  id: number;
  appointmentId: number;
  patientId: number;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'VOICE_CALL';
  type: string;
  recipient: string;
  subject?: string | null;
  message: string;
  status: 'SENT' | 'FAILED' | 'SKIPPED';
  failureReason?: string | null;
  createdAt: string;
}

interface HospitalRating {
  rating: number;
  reviewCount: number;
}

interface DoctorDayAvailability {
  date: string;
  dayOfWeek: string;
  dutyStatus: string;
  workingPeriods: Array<{ startTime: string; endTime: string; ruleType?: string; notes?: string }>;
  unavailablePeriods: Array<{ startTime: string; endTime: string; ruleType?: string; notes?: string }>;
  slots: Array<{ time: string; available: boolean; message: string }>;
}

interface DoctorScheduleState {
  status: 'loading' | 'loaded' | 'error';
  data?: DoctorDayAvailability;
  error?: string;
}

/* =========================================================
   21 DISTINCT HOSPITAL PHOTO URLS

   Each hospital ID is assigned one stable photo.
   Do not assign images using the current array index.
========================================================= */
const HOSPITAL_FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1628372095387-017d1099fc19?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1626315869436-d6781ba69d6e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1504813184591-01572f98c85f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1579684453423-f84349ef60b0?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1512678080530-7760d81faba6?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1551190822-a9333d879b1f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1511174511562-5f7f18b874f8?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1586773860383-dab5f3bc1bcc?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1587351021355-a479a299d2f9?auto=format&fit=crop&w=900&q=80',
];

const DOCTOR_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=500&q=80';

/*
 * Explicit mapping for the first eight mock-data hospitals.
 * These IDs remain tied to their photos regardless of filtering.
 */
 
const HOSPITAL_PHOTO_BY_ID: Record<string, string> = {
  hosp_1: HOSPITAL_FALLBACK_IMAGES[0],
  hosp_2: HOSPITAL_FALLBACK_IMAGES[1],
  hosp_3: HOSPITAL_FALLBACK_IMAGES[2],
  hosp_4: HOSPITAL_FALLBACK_IMAGES[3],
  hosp_5: HOSPITAL_FALLBACK_IMAGES[4],
  hosp_6: HOSPITAL_FALLBACK_IMAGES[5],
  hosp_7: HOSPITAL_FALLBACK_IMAGES[6],
  hosp_8: HOSPITAL_FALLBACK_IMAGES[7],
  hosp_9: HOSPITAL_FALLBACK_IMAGES[8],
  hosp_10: HOSPITAL_FALLBACK_IMAGES[9],
  hosp_11: HOSPITAL_FALLBACK_IMAGES[10],
  hosp_12: HOSPITAL_FALLBACK_IMAGES[11],
  hosp_13: HOSPITAL_FALLBACK_IMAGES[12],
  hosp_14: HOSPITAL_FALLBACK_IMAGES[13],
  hosp_15: HOSPITAL_FALLBACK_IMAGES[14],
  hosp_16: HOSPITAL_FALLBACK_IMAGES[15],
  hosp_17: HOSPITAL_FALLBACK_IMAGES[16],
  hosp_18: HOSPITAL_FALLBACK_IMAGES[17],
  hosp_19: HOSPITAL_FALLBACK_IMAGES[18],
  hosp_20: HOSPITAL_FALLBACK_IMAGES[19],
  hosp_21: HOSPITAL_FALLBACK_IMAGES[20],
};

/*
 * Assign remaining IDs deterministically, avoiding images
 * already assigned to the explicitly mapped hospital IDs.
 */
const generatedHospitalPhotos = new Map<string, string>();

const getHospitalId = (hospital: any): string =>
  String(hospital?.id ?? hospital?.hospitalId ?? hospital?.name ?? '');

const getStableHospitalPhoto = (hospital: any): string => {
  const id = getHospitalId(hospital);

  if (!id) {
    return HOSPITAL_FALLBACK_IMAGES[20];
  }

  if (HOSPITAL_PHOTO_BY_ID[id]) {
    return HOSPITAL_PHOTO_BY_ID[id];
  }

  const existing = generatedHospitalPhotos.get(id);

  if (existing) {
    return existing;
  }

  const usedPhotos = new Set([
    ...Object.values(HOSPITAL_PHOTO_BY_ID),
    ...generatedHospitalPhotos.values(),
  ]);

  let hash = 0;

  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }

  let selectedPhoto: string | undefined;

  for (let offset = 0; offset < HOSPITAL_FALLBACK_IMAGES.length; offset++) {
    const candidate =
      HOSPITAL_FALLBACK_IMAGES[
        (hash + offset) % HOSPITAL_FALLBACK_IMAGES.length
      ];

    if (!usedPhotos.has(candidate)) {
      selectedPhoto = candidate;
      break;
    }
  }

  /*
   * More than 21 hospitals cannot have 21 unique images each.
   * The first 21 distinct hospital IDs get unique assignments.
   */
  selectedPhoto ??= HOSPITAL_FALLBACK_IMAGES[hash % HOSPITAL_FALLBACK_IMAGES.length];

  generatedHospitalPhotos.set(id, selectedPhoto);

  return selectedPhoto;
};

const HOSPITAL_RATINGS: Record<string, HospitalRating> = {
  hosp_1: { rating: 4.8, reviewCount: 245 },
  hosp_2: { rating: 4.6, reviewCount: 189 },
  hosp_3: { rating: 4.7, reviewCount: 312 },
  hosp_4: { rating: 4.5, reviewCount: 156 },
  hosp_5: { rating: 4.4, reviewCount: 98 },
  hosp_6: { rating: 4.6, reviewCount: 134 },
  hosp_7: { rating: 4.7, reviewCount: 201 },
  hosp_8: { rating: 4.3, reviewCount: 76 },
};

const DEMO_RATINGS: HospitalRating[] = [
  { rating: 4.5, reviewCount: 50 },
  { rating: 4.2, reviewCount: 65 },
  { rating: 4.6, reviewCount: 82 },
  { rating: 4.3, reviewCount: 47 },
  { rating: 4.7, reviewCount: 103 },
  { rating: 4.4, reviewCount: 59 },
  { rating: 4.8, reviewCount: 121 },
  { rating: 4.1, reviewCount: 38 },
];

/* =========================================================
   HELPERS
========================================================= */

const formatDate = (date: string) => {
  if (!date) return '';

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatScheduleTime = (time: string): string => {
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return time;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const getDateInHospitalTimeZone = (date: Date): string => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  return `${year}-${month}-${day}`;
};

const isFutureHospitalDateTime = (date: string, time: string): boolean => {
  const appointmentTimestamp = Date.parse(`${date}T${time}:00+05:30`);
  return Number.isFinite(appointmentTimestamp) && appointmentTimestamp > Date.now();
};

const formatDateTime = (value: string) => {
  if (!value) return '';

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const getHospitalImage = (hospital: any): string => {
  return getStableHospitalPhoto(hospital);
};

const getHospitalRating = (hospital: any, index: number) => {
  const id = getHospitalId(hospital);
  const demo =
    HOSPITAL_RATINGS[id] ??
    DEMO_RATINGS[index % DEMO_RATINGS.length];

  const rawRating =
    hospital?.averageRating ??
    hospital?.average_rating ??
    hospital?.rating;

  const parsedRating = Number(
    typeof rawRating === 'object' && rawRating !== null
      ? rawRating.value ?? rawRating.rating
      : rawRating
  );

  const hasActualRating =
    rawRating !== undefined &&
    rawRating !== null &&
    rawRating !== '' &&
    Number.isFinite(parsedRating) &&
    parsedRating >= 0 &&
    parsedRating <= 5;

  const rawCount =
    hospital?.reviewCount ??
    hospital?.reviewsCount ??
    hospital?.ratingCount ??
    hospital?.totalReviews;

  const parsedCount = Number(rawCount);

  const hasActualCount =
    rawCount !== undefined &&
    rawCount !== null &&
    rawCount !== '' &&
    Number.isFinite(parsedCount) &&
    parsedCount >= 0;

  return {
    rating: hasActualRating ? parsedRating : demo.rating,
    reviewCount: hasActualCount ? parsedCount : demo.reviewCount,
    isDemo: !hasActualRating,
    isReviewCountDemo: !hasActualCount,
  };
};

const getDoctorImage = (doctor: any): string =>
  doctor?.avatarUrl ||
  doctor?.imageUrl ||
  doctor?.image ||
  DOCTOR_FALLBACK_IMAGE;

/* =========================================================
   REUSABLE HOSPITAL PHOTO
========================================================= */


const HospitalPhoto: React.FC<{
  hospital: any;
  className?: string;
}> = ({ hospital, className = '' }) => {
  const hospitalId = getHospitalId(hospital);

  const primaryImage = getHospitalImage(hospital);

  const fallbackImages = useMemo(() => {
    const assignedIndex = HOSPITAL_FALLBACK_IMAGES.indexOf(primaryImage);

    return HOSPITAL_FALLBACK_IMAGES.filter(
      (image, index) => index !== assignedIndex
    );
  }, [primaryImage]);

  const [src, setSrc] = useState(primaryImage);
  const [fallbackIndex, setFallbackIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(primaryImage);
    setFallbackIndex(0);
    setFailed(false);
  }, [primaryImage, hospitalId]);

  const handleError = () => {
    if (fallbackIndex < fallbackImages.length) {
      setSrc(fallbackImages[fallbackIndex]);
      setFallbackIndex((index) => index + 1);
      return;
    }

    setFailed(true);
  };

  return (
    <div className={`relative overflow-hidden bg-[#e8f0e5] ${className}`}>
      {!failed ? (
        <img
          key={`${hospitalId}-${src}`}
          src={src}
          alt={`${hospital?.name || 'Hospital'} building`}
          loading="eager"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          onError={handleError}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#e5efe0] to-[#cbdcc5] text-[#477653]">
          <Hospital className="h-12 w-12" />
          <span className="mt-2 px-3 text-center text-sm font-semibold">
            {hospital?.name || 'Healthcare Facility'}
          </span>
          <span className="mt-1 text-xs text-[#64836a]">
            Hospital image unavailable
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent p-4 pt-12">
        <div className="flex items-center gap-2 text-white">
          <Hospital className="h-4 w-4" />
          <span className="text-sm font-semibold">
            Healthcare Facility
          </span>
        </div>
      </div>
    </div>
  );
};


const HospitalStars: React.FC<{ rating: number }> = ({ rating }) => (
  <div
    className="flex items-center gap-0.5"
    aria-label={`Rating ${rating.toFixed(1)} out of 5`}
  >
    {Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`h-3.5 w-3.5 ${
          index < Math.round(rating)
            ? 'fill-amber-400 text-amber-400'
            : 'text-slate-200'
        }`}
      />
    ))}
  </div>
);

/* =========================================================
   DOCTOR PHOTO
========================================================= */

const DoctorPhoto: React.FC<{
  doctor: any;
  className?: string;
}> = ({ doctor, className = '' }) => {
  const primaryImage = getDoctorImage(doctor);
  const [src, setSrc] = useState(primaryImage);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(primaryImage);
    setFailed(false);
  }, [primaryImage]);

  return failed ? (
    <div
      className={`flex items-center justify-center bg-[#edf5e9] text-[#54815a] ${className}`}
    >
      <Stethoscope className="h-7 w-7" />
    </div>
  ) : (
    <img
      src={src}
      alt={doctor?.name || 'Doctor'}
      loading="lazy"
      className={className}
      onError={() => {
        if (src !== DOCTOR_FALLBACK_IMAGE) {
          setSrc(DOCTOR_FALLBACK_IMAGE);
        } else {
          setFailed(true);
        }
      }}
    />
  );
};

/* =========================================================
   NOTIFICATION LOG MODAL
========================================================= */

interface AppointmentNotificationLogProps {
  appointmentId: string | number;
  onClose: () => void;
}

const AppointmentNotificationLog: React.FC<
  AppointmentNotificationLogProps
> = ({ appointmentId, onClose }) => {
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadNotifications = async () => {
      try {
        setLoading(true);
        setError('');

        const token = localStorage.getItem('aegis_token');

        const response = await fetch(
          `/api/notifications/appointment/${appointmentId}`,
          {
            headers: token
              ? { Authorization: `Bearer ${token}` }
              : undefined,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load notification history (${response.status})`
          );
        }

        const data = await response.json();

        if (!cancelled) {
          setNotifications(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load notification history.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadNotifications();

    return () => {
      cancelled = true;
    };
  }, [appointmentId]);

  const channelLabel = (channel: NotificationLog['channel']) => {
    switch (channel) {
      case 'EMAIL':
        return 'Email';
      case 'SMS':
        return 'SMS';
      case 'WHATSAPP':
        return 'WhatsApp';
      case 'VOICE_CALL':
        return 'Voice Call';
      default:
        return channel;
    }
  };

  const statusClass = (status: NotificationLog['status']) => {
    switch (status) {
      case 'SENT':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'FAILED':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'SKIPPED':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Notification Activity
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              Appointment #{appointmentId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification activity"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-5">
          {loading && (
            <p className="py-12 text-center text-sm text-slate-500">
              Loading notification activity...
            </p>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && notifications.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <Send className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 font-semibold text-slate-800">
                No notification activity
              </p>
              <p className="mt-1 text-sm text-slate-500">
                There are no recorded notifications for this appointment.
              </p>
            </div>
          )}

          {!loading && !error && notifications.length > 0 && (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {channelLabel(notification.channel)}
                        </span>
                        <span
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusClass(
                            notification.status
                          )}`}
                        >
                          {notification.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {notification.type}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {notification.recipient}
                      </p>
                    </div>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(notification.createdAt)}
                    </p>
                  </div>

                  {notification.subject && (
                    <p className="mt-3 text-sm font-medium text-slate-800">
                      {notification.subject}
                    </p>
                  )}

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {notification.message}
                  </p>

                  {notification.failureReason && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <strong>Failure reason:</strong>{' '}
                      {notification.failureReason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   MAIN PATIENT APPOINTMENTS PAGE
========================================================= */

export const PatientAppointments: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    setSelectedHospitalId,
    doctors,
    patientProfile,
    activeEvent,
    predictions,
    bookAppointment,
    checkAppointmentAvailability,
    getAppointmentDayAvailability,
  } = useApp();

  const todayDate = getDateInHospitalTimeZone(new Date());
  const defaultAppointmentDate = getDateInHospitalTimeZone(
    new Date(Date.now() + 24 * 60 * 60 * 1000)
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [aptDate, setAptDate] = useState(defaultAppointmentDate);
  const [aptSlot, setAptSlot] = useState('');
  const [clockHour, setClockHour] = useState<number | null>(null);
  const [clockMinute, setClockMinute] = useState<number | null>(null);
  const [clockTouched, setClockTouched] = useState(false);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const timePickerRef = useRef<HTMLDivElement | null>(null);
  const [scheduleRefreshVersion, setScheduleRefreshVersion] = useState(0);
  const [doctorSchedules, setDoctorSchedules] = useState<
    Record<string, DoctorScheduleState>
  >({});
  const [aptType, setAptType] =
    useState<AppointmentCategory>('PREVENTIVE');
  const [symptoms, setSymptoms] = useState('Respiratory checkup');
  const [patientEmail, setPatientEmail] = useState(
    patientProfile?.email || ''
  );
  const [patientPhone, setPatientPhone] = useState(
    patientProfile?.phone || ''
  );
  const [bookingStep, setBookingStep] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const bookingInProgress = useRef(false);
  const [availabilityState, setAvailabilityState] = useState<{
    status: 'idle' | 'checking' | 'available' | 'unavailable' | 'error';
    message: string;
    patientConflict: boolean;
    doctorConflict: boolean;
  }>({
    status: 'idle',
    message: '',
    patientConflict: false,
    doctorConflict: false,
  });
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [dispatchReceipt, setDispatchReceipt] = useState<any>(null);
  const [
    notificationsForAppointmentId,
    setNotificationsForAppointmentId,
  ] = useState<string | number | null>(null);

  const approvedHospitals = useMemo(
    () =>
      hospitals.filter(
        (hospital: any) =>
          hospital.status === 'APPROVED' ||
          hospital.approvalStatus === 'APPROVED' ||
          !hospital.status
      ),
    [hospitals]
  );

  const targetHospId =
    selectedHospitalId || approvedHospitals[0]?.id || '';

  const selectedHospital = useMemo(
    () =>
      approvedHospitals.find(
        (hospital: any) =>
          String(hospital.id) === String(targetHospId)
      ),
    [approvedHospitals, targetHospId]
  );

  const selectedHospitalIndex = useMemo(
    () =>
      approvedHospitals.findIndex(
        (hospital: any) =>
          String(hospital.id) === String(targetHospId)
      ),
    [approvedHospitals, targetHospId]
  );

  const hospitalDoctors = useMemo(
    () =>
      targetHospId
        ? doctors.filter(
            (doctor: any) =>
              String(doctor.hospitalId) === String(targetHospId)
          )
        : [],
    [doctors, targetHospId]
  );

  const selectedDoctor = useMemo(
    () =>
      hospitalDoctors.find(
        (doctor: any) =>
          String(doctor.id) === String(selectedDoctorId)
      ),
    [hospitalDoctors, selectedDoctorId]
  );

  const doctorScheduleForSelectedDate = selectedDoctor
    ? doctorSchedules[
        getDoctorIdentityKey(selectedDoctor.hospitalId, selectedDoctor.id)
      ]
    : undefined;
  const selectedDoctorSchedule =
    doctorScheduleForSelectedDate?.data &&
    doctorScheduleForSelectedDate.data.date !== aptDate
      ? { status: 'loading' as const }
      : doctorScheduleForSelectedDate;
  const selectedDoctorDutyStatus = getDoctorStatusDisplay(
    selectedDoctorSchedule?.status === 'loaded' &&
      selectedDoctorSchedule.data?.date === aptDate
      ? selectedDoctorSchedule.data.dutyStatus
      : undefined
  );
  const clockCandidate =
    clockHour !== null && clockMinute !== null
      ? `${String(clockHour).padStart(2, '0')}:${String(clockMinute).padStart(2, '0')}`
      : '';
  const availableClockSlots =
    selectedDoctorSchedule?.status === 'loaded' &&
    selectedDoctorSchedule.data?.date === aptDate
      ? selectedDoctorSchedule.data.slots.filter(
          (slot) =>
            slot.available &&
            isFutureHospitalDateTime(aptDate, slot.time.slice(0, 5))
        )
      : [];
  const availableClockHours = Array.from(
    new Set(availableClockSlots.map((slot) => Number(slot.time.slice(0, 2))))
  ).sort((first, second) => first - second);
  const availableClockMinutes = Array.from(
    new Set(
      availableClockSlots
        .filter((slot) => Number(slot.time.slice(0, 2)) === clockHour)
        .map((slot) => Number(slot.time.slice(3, 5)))
    )
  ).sort((first, second) => first - second);
  const clockCandidateSlot =
    selectedDoctorSchedule?.status === 'loaded' &&
    selectedDoctorSchedule.data?.date === aptDate
      ? selectedDoctorSchedule.data.slots.find(
          (slot) => slot.time.slice(0, 5) === clockCandidate
        )
      : undefined;
  const clockCandidateAvailable = Boolean(
    clockCandidateSlot?.available &&
      isFutureHospitalDateTime(aptDate, clockCandidate)
  );
  const clockCandidateMessage = selectedDoctorSchedule?.status === 'error'
    ? selectedDoctorSchedule.error || 'Unable to load the doctor’s schedule.'
    : selectedDoctorSchedule?.status !== 'loaded'
      ? 'Loading the doctor’s availability for this date.'
      : !availableClockSlots.length
        ? 'No appointment times are available for this date.'
        : !clockTouched
          ? 'Choose an available start time.'
          : !clockCandidate
            ? 'Choose an hour and minute.'
            : clockCandidateSlot?.message ||
              'This start time is not available in the doctor’s saved schedule.';

  const selectedPrediction = useMemo(
    () =>
      targetHospId && predictions
        ? predictions.find(
            (prediction: any) =>
              String(prediction.hospitalId) === String(targetHospId)
          )
        : undefined,
    [predictions, targetHospId]
  );

  const eventRiskLevel =
    selectedPrediction?.riskLevel ||
    activeEvent?.severity ||
    '';

  const isNonUrgentCategory =
    aptType !== 'URGENT' && aptType !== 'URGENT_TRIAGE';

  const willBeAutoDeferred =
    Boolean(activeEvent) &&
    ['HIGH', 'EXTREME'].includes(
      String(eventRiskLevel).toUpperCase()
    ) &&
    isNonUrgentCategory;

  const clearBookingFeedback = () => {
    setBookingError('');
    setBookingSuccess('');
    setDispatchReceipt(null);
  };

  useEffect(() => {
    if (!timePickerOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !timePickerRef.current?.contains(event.target)
      ) {
        setTimePickerOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTimePickerOpen(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [timePickerOpen]);

  useEffect(() => {
    const refreshSchedulesOnFocus = () => {
      setScheduleRefreshVersion((version) => version + 1);
    };

    window.addEventListener('focus', refreshSchedulesOnFocus);
    window.addEventListener('aegis:doctor-schedule-updated', refreshSchedulesOnFocus);
    return () => {
      window.removeEventListener('focus', refreshSchedulesOnFocus);
      window.removeEventListener('aegis:doctor-schedule-updated', refreshSchedulesOnFocus);
    };
  }, []);

  useEffect(() => {
    if (bookingStep < 2 || !targetHospId || !aptDate || hospitalDoctors.length === 0) {
      setDoctorSchedules({});
      return;
    }

    let active = true;
    const loadingSchedules = Object.fromEntries(
      hospitalDoctors.map((doctor: any) => [
        getDoctorIdentityKey(String(doctor.hospitalId), String(doctor.id)),
        { status: 'loading' as const },
      ])
    );
    setDoctorSchedules(loadingSchedules);

    const loadDoctorSchedules = async () => {
      const entries = await Promise.all(
        hospitalDoctors.map(async (doctor: any) => {
          const doctorId = String(doctor.id);
          const doctorKey = getDoctorIdentityKey(
            String(doctor.hospitalId),
            doctorId
          );
          try {
            const data = await getAppointmentDayAvailability(
              targetHospId,
              doctorId,
              String(doctor.name || ''),
              aptDate
            );
            return [doctorKey, { status: 'loaded' as const, data }] as const;
          } catch (error) {
            return [
              doctorKey,
              {
                status: 'error' as const,
                error: error instanceof Error
                  ? error.message
                  : 'Unable to load this doctor’s schedule.',
              },
            ] as const;
          }
        })
      );

      if (active) {
        setDoctorSchedules(Object.fromEntries(entries));
      }
    };

    void loadDoctorSchedules();
    return () => {
      active = false;
    };
  }, [
    aptDate,
    bookingStep,
    getAppointmentDayAvailability,
    hospitalDoctors,
    scheduleRefreshVersion,
    targetHospId,
  ]);

  useEffect(() => {
    if (!selectedDoctor || !aptDate) {
      setAvailabilityState({
        status: 'idle',
        message: 'Choose a doctor and date to load appointment availability.',
        patientConflict: false,
        doctorConflict: false,
      });
      return;
    }

    const doctorSchedule =
      doctorSchedules[
        getDoctorIdentityKey(selectedDoctor.hospitalId, selectedDoctor.id)
      ];
    if (!doctorSchedule || doctorSchedule.status === 'loading') {
      setAvailabilityState({
        status: 'checking',
        message: 'Loading working hours and available appointment times...',
        patientConflict: false,
        doctorConflict: false,
      });
      return;
    }

    if (doctorSchedule.status === 'error' || !doctorSchedule.data) {
      setAvailabilityState({
        status: 'error',
        message: doctorSchedule.error || 'Unable to load the doctor’s schedule.',
        patientConflict: false,
        doctorConflict: false,
      });
      return;
    }

    if (!aptSlot && !clockTouched) {
      setAvailabilityState({
        status: 'idle',
        message: 'Choose an available appointment time.',
        patientConflict: false,
        doctorConflict: false,
      });
      return;
    }

    if (!aptSlot && clockTouched) {
      if (clockHour !== null && clockMinute !== null && !clockCandidateAvailable) {
        setBookingError(
          clockCandidateMessage ||
            'The selected appointment time is no longer available. Please choose another time.'
        );
        setClockHour(null);
        setClockMinute(null);
        setClockTouched(false);
      }
      setAvailabilityState({
        status: clockCandidateAvailable ? 'available' : 'unavailable',
        message: clockCandidateMessage,
        patientConflict: false,
        doctorConflict: false,
      });
      return;
    }

    const selectedSlot = doctorSchedule.data.slots.find(
      (slot) => slot.time.slice(0, 5) === aptSlot
    );
    if (!selectedSlot || !selectedSlot.available) {
      setAvailabilityState({
        status: 'unavailable',
        message: selectedSlot?.message ||
          'This time is no longer within the doctor’s available working hours.',
        patientConflict: false,
        doctorConflict: false,
      });
      setBookingError(
        selectedSlot?.message ||
          'The selected appointment time is no longer available. Please choose another time.'
      );
      setAptSlot('');
      setClockHour(null);
      setClockMinute(null);
      setClockTouched(false);
      return;
    }

    setAvailabilityState({
      status: 'available',
      message: selectedSlot.message,
      patientConflict: false,
      doctorConflict: false,
    });
  }, [
    aptDate,
    aptSlot,
    clockCandidateAvailable,
    clockCandidateMessage,
    clockTouched,
    clockHour,
    clockMinute,
    doctorSchedules,
    selectedDoctor,
  ]);

  const handleHospitalSelect = (hospitalId: string) => {
    clearBookingFeedback();
    setAvailabilityState({
      status: 'idle',
      message: '',
      patientConflict: false,
      doctorConflict: false,
    });
    setSelectedHospitalId(hospitalId);
    setSelectedDoctorId('');
    setAptSlot('');
    setClockHour(null);
    setClockMinute(null);
    setClockTouched(false);
    setTimePickerOpen(false);
    setBookingStep(2);
  };

  const handleDoctorSelect = (doctorId: string) => {
    clearBookingFeedback();
    setAvailabilityState({
      status: 'idle',
      message: '',
      patientConflict: false,
      doctorConflict: false,
    });
    setSelectedDoctorId(doctorId);
    setAptSlot('');
    setClockHour(null);
    setClockMinute(null);
    setClockTouched(false);
    setTimePickerOpen(false);
    setBookingStep(3);
  };

  const handleBackToHospitals = () => {
    clearBookingFeedback();
    setSelectedDoctorId('');
    setAptSlot('');
    setClockHour(null);
    setClockMinute(null);
    setTimePickerOpen(false);
    setClockTouched(false);
    setBookingStep(1);
  };

  const handleBackToDoctors = () => {
    clearBookingFeedback();
    setBookingStep(2);
  };

  const handleBookAppointment = async () => {
    if (bookingInProgress.current) {
      return;
    }

    clearBookingFeedback();

    if (!targetHospId) {
      setBookingError('Please select a hospital before booking.');
      setBookingStep(1);
      return;
    }

    if (!selectedDoctor) {
      setBookingError('Please select a doctor before booking.');
      setBookingStep(2);
      return;
    }

    if (!aptDate) {
      setBookingError('Please select an appointment date.');
      return;
    }

    if (aptDate < getDateInHospitalTimeZone(new Date())) {
      setBookingError('Please select today or a future date.');
      return;
    }

    if (!aptSlot.trim()) {
      setBookingError('Please select an appointment time.');
      return;
    }

    if (!isFutureHospitalDateTime(aptDate, aptSlot)) {
      setAvailabilityState({
        status: 'error',
        message: 'This time has passed. Please select a future appointment time.',
        patientConflict: false,
        doctorConflict: false,
      });
      setBookingError('This time has passed. Please select a future appointment time.');
      return;
    }

    if (!patientEmail.trim()) {
      setBookingError('Please enter the patient email.');
      return;
    }

    if (!patientPhone.trim()) {
      setBookingError('Please enter the patient phone number.');
      return;
    }

    bookingInProgress.current = true;
    setBookingLoading(true);

    try {
      const freshAvailability = await checkAppointmentAvailability(
        targetHospId,
        selectedDoctor.id,
        selectedDoctor.name,
        `${aptDate}T${aptSlot}:00`
      );
      setAvailabilityState({
        status: freshAvailability.available ? 'available' : 'unavailable',
        message: freshAvailability.message,
        patientConflict: freshAvailability.patientConflict,
        doctorConflict: freshAvailability.doctorConflict,
      });

      if (!freshAvailability.available) {
        setBookingError(freshAvailability.message);
        return;
      }

      const result = await bookAppointment(
        targetHospId,
        selectedDoctor.id,
        aptDate,
        aptSlot,
        aptType,
        symptoms,
        patientEmail.trim(),
        patientPhone.trim()
      );

      if (result?.success === false) {
        throw new Error(
          result.error || 'Unable to book the appointment.'
        );
      }

      setAptSlot('');
      setClockHour(null);
      setClockMinute(null);
      setClockTouched(false);
      setTimePickerOpen(false);
      try {
        const refreshedAvailability = await getAppointmentDayAvailability(
          targetHospId,
          selectedDoctor.id,
          selectedDoctor.name,
          aptDate
        );
        setDoctorSchedules((current) => ({
          ...current,
          [getDoctorIdentityKey(selectedDoctor.hospitalId, selectedDoctor.id)]: {
            status: 'loaded',
            data: refreshedAvailability,
          },
        }));
      } catch (refreshError) {
        const message = refreshError instanceof Error
          ? refreshError.message
          : 'The booking succeeded, but availability could not be refreshed.';
        setDoctorSchedules((current) => ({
          ...current,
          [getDoctorIdentityKey(selectedDoctor.hospitalId, selectedDoctor.id)]: {
            status: 'error',
            error: message,
          },
        }));
      }

      setBookingSuccess(
        willBeAutoDeferred
          ? 'Your appointment request has been submitted and is subject to event-based scheduling.'
          : 'Your appointment has been booked successfully.'
      );

      setDispatchReceipt(
        result?.appointment || null
      );
    } catch (error) {
      setBookingError(
        error instanceof Error
          ? error.message
          : 'Unable to book the appointment. Please try again.'
      );
    } finally {
      bookingInProgress.current = false;
      setBookingLoading(false);
    }
  };

  if (approvedHospitals.length === 0) {
    return (
      <div className="min-h-full bg-[#f4f8f2] p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-2xl border border-[#dce8d8] bg-white p-10 text-center shadow-sm">
            <Hospital className="mx-auto h-12 w-12 text-[#719274]" />
            <h2 className="mt-4 text-xl font-bold text-[#304735]">
              No hospitals available
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
              There are currently no approved hospitals available
              for appointment booking.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#f4f8f2] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="mb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#d5e5d0] bg-[#edf5e9] px-3 py-1 text-xs font-semibold text-[#477653]">
                <CalendarDays className="h-3.5 w-3.5" />
                Appointment Booking
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-[#263d2e] sm:text-3xl">
                Book a Consultation
              </h1>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Choose a hospital, select your doctor, and provide
                your preferred consultation details.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#dce8d8] bg-white px-4 py-3 shadow-sm">
              <UserRound className="h-5 w-5 text-[#54815a]" />
              <div>
                <p className="text-xs text-slate-500">Patient</p>
                <p className="text-sm font-semibold text-[#304735]">
                  {patientProfile?.name || 'Patient'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* STEPPER */}
        <div className="mb-6 rounded-2xl border border-[#dce8d8] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            {[
              { step: 1, label: 'Hospital' },
              { step: 2, label: 'Doctor' },
              { step: 3, label: 'Booking Details' },
            ].map((item, index) => {
              const active = bookingStep === item.step;
              const completed = bookingStep > item.step;

              return (
                <React.Fragment key={item.step}>
                  <div className="flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                        active
                          ? 'bg-[#477653] text-white'
                          : completed
                            ? 'bg-[#e0eedb] text-[#477653]'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {completed ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        item.step
                      )}
                    </div>
                    <span
                      className={`hidden text-sm font-semibold sm:block ${
                        active ? 'text-[#477653]' : 'text-slate-500'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {index < 2 && (
                    <div
                      className={`mx-2 h-px flex-1 ${
                        bookingStep > item.step
                          ? 'bg-[#a8c8a1]'
                          : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {bookingError && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Booking could not be completed
              </p>
              <p className="mt-1 leading-5">{bookingError}</p>
            </div>
            <button
              type="button"
              onClick={() => setBookingError('')}
              className="ml-auto rounded-lg p-1 hover:bg-red-100"
              aria-label="Dismiss booking error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {bookingSuccess && (
          <div className="mb-5 rounded-xl border border-[#c9dfc2] bg-[#edf5e9] p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#477653]" />
              <div>
                <p className="font-semibold text-[#304735]">
                  Appointment request submitted
                </p>
                <p className="mt-1 text-sm leading-5 text-[#52745a]">
                  {bookingSuccess}
                </p>
              </div>
            </div>

            {dispatchReceipt && (
              <div className="mt-4 rounded-xl border border-[#dce8d8] bg-white p-4">
                <div className="flex items-center gap-2">
                  <Send className="h-4 w-4 text-[#54815a]" />
                  <p className="text-sm font-semibold text-slate-900">
                    Booking Receipt
                  </p>
                </div>
                {dispatchReceipt.id && (
                  <p className="mt-2 text-xs text-slate-500">
                    Appointment ID:{' '}
                    <span className="font-semibold text-slate-700">
                      #{dispatchReceipt.id}
                    </span>
                  </p>
                )}
                {(dispatchReceipt.id || dispatchReceipt.appointmentId) && (
                  <button
                    type="button"
                    onClick={() =>
                      setNotificationsForAppointmentId(
                        dispatchReceipt.id ??
                          dispatchReceipt.appointmentId
                      )
                    }
                    className="mt-3 text-sm font-semibold text-[#477653] hover:underline"
                  >
                    View notification activity
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 1: HOSPITALS */}
        {bookingStep === 1 && (
          <section>
            <div className="mb-4">
              <h2 className="text-lg font-bold text-[#304735]">
                Select a Hospital
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Compare hospitals and choose where you want to book
                your consultation.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {approvedHospitals.map((hospital: any, index: number) => {
                const isSelected =
                  String(hospital.id) === String(targetHospId);
                const rating = getHospitalRating(hospital, index);

                const specialties = hospital.specialties
                  ? Array.isArray(hospital.specialties)
                    ? hospital.specialties
                    : [hospital.specialties]
                  : [];

                return (
                  <button
                    key={hospital.id}
                    type="button"
                    onClick={() =>
                      handleHospitalSelect(String(hospital.id))
                    }
                    className={`group overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition duration-200 focus:outline-none focus:ring-2 focus:ring-[#8eb78a] focus:ring-offset-2 ${
                      isSelected
                        ? 'border-[#6d9d70] ring-2 ring-[#dcebd8]'
                        : 'border-[#dce8d8] hover:-translate-y-0.5 hover:border-[#a8c8a1] hover:shadow-lg'
                    }`}
                  >
                    <HospitalPhoto
                      hospital={hospital}
                      className="relative h-48"
                    />

                    <div className="p-4">
                      <h3 className="font-bold leading-6 text-[#304735]">
                        {hospital.name || 'Hospital'}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#edf5e9] px-2 py-1 text-sm font-bold text-[#477653]">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {rating.rating.toFixed(1)}
                        </span>
                        <HospitalStars rating={rating.rating} />
                        <span className="text-xs text-slate-500">
                          {rating.isDemo ? 'Demo rating' : 'Patient rating'}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-400">
                        {rating.isReviewCountDemo
                          ? 'Illustrative rating — not verified'
                          : `${rating.reviewCount} reviews`}
                      </p>

                      {hospital.address && (
                        <div className="mt-3 flex items-start gap-2 text-sm text-slate-500">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#719274]" />
                          <span>{hospital.address}</span>
                        </div>
                      )}

                      {specialties.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {specialties.slice(0, 3).map(
                            (specialty: string, specialtyIndex: number) => (
                              <span
                                key={`${specialty}-${specialtyIndex}`}
                                className="rounded-lg bg-[#f1f5ef] px-2.5 py-1 text-xs font-medium text-[#5f7062]"
                              >
                                {specialty}
                              </span>
                            )
                          )}
                        </div>
                      )}

                      <div className="mt-4 flex items-center justify-between border-t border-[#edf1e9] pt-3">
                        <span className="text-xs font-medium text-slate-500">
                          Select hospital
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#477653]">
                          Continue
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Fallback hospital images are illustrative. Hospital-specific
              image URLs in your data take precedence.
            </p>
          </section>
        )}

        {/* STEP 2: DOCTORS */}
        {bookingStep === 2 && (
          <section>
            <div className="mb-5">
              <button
                type="button"
                onClick={handleBackToHospitals}
                className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#64836a] hover:text-[#304735]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to hospitals
              </button>
              <h2 className="text-lg font-bold text-[#304735]">
                Select a Doctor
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {selectedHospital?.name || 'Selected hospital'}
              </p>
            </div>

            {hospitalDoctors.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cbdcc6] bg-white p-10 text-center shadow-sm">
                <Stethoscope className="mx-auto h-10 w-10 text-[#719274]" />
                <h3 className="mt-4 font-bold text-[#304735]">
                  No doctors available
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  There are currently no doctors available for this hospital.
                </p>
                <button
                  type="button"
                  onClick={handleBackToHospitals}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#477653] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#365f41]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Choose another hospital
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {hospitalDoctors.map((doctor: any) => {
                  const scheduleState =
                    doctorSchedules[
                      getDoctorIdentityKey(
                        String(doctor.hospitalId),
                        String(doctor.id)
                      )
                    ];
                  const dutyStatus = getDoctorStatusDisplay(
                    scheduleState?.status === 'loaded' &&
                      scheduleState.data?.date === aptDate
                      ? scheduleState.data.dutyStatus
                      : undefined
                  );

                  return (
                    <div
                      key={doctor.id}
                      className="overflow-hidden rounded-2xl border border-[#dce8d8] bg-white shadow-sm transition hover:shadow-md"
                    >
                    <div className="flex items-center gap-4 border-b border-[#edf1e9] p-5">
                      <DoctorPhoto
                        doctor={doctor}
                        className="h-16 w-16 rounded-2xl object-cover ring-1 ring-[#dce8d8]"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate font-bold text-[#304735]">
                          {doctor.name || 'Doctor'}
                        </h3>
                        <p className="mt-1 text-sm font-medium text-[#54815a]">
                          {doctor.specialty ||
                            doctor.specialization ||
                            'Medical Specialist'}
                        </p>
                        {doctor.qualification && (
                          <p className="mt-1 text-xs text-slate-500">
                            {doctor.qualification}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 p-5">
                      {(doctor.experienceYears ?? doctor.experience) !== undefined &&
                        (doctor.experienceYears ?? doctor.experience) !== null && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-slate-500">Experience</span>
                            <span className="font-semibold text-[#304735]">
                              {doctor.experienceYears ?? doctor.experience} years
                            </span>
                          </div>
                        )}

                      {scheduleState?.status === 'loading' && (
                        <p className="text-xs text-slate-500" role="status">
                          Loading configured duty hours for {formatDate(aptDate)}…
                        </p>
                      )}
                      {scheduleState?.status === 'error' && (
                        <p className="text-xs text-rose-700" role="status">
                          Schedule not available for {formatDate(aptDate)}. {scheduleState.error}
                        </p>
                      )}
                      {scheduleState?.status === 'loaded' &&
                        scheduleState.data?.date === aptDate && (
                          <div className="space-y-2 rounded-xl bg-[#f5f8f3] p-3 text-sm">
                            <div className="flex items-center gap-2 text-[#304735]">
                              <CalendarDays className="h-4 w-4 shrink-0 text-[#54815a]" />
                              <span className="font-semibold">
                                Configured duty hours — {scheduleState.data.dayOfWeek}, {formatDate(scheduleState.data.date)}
                              </span>
                            </div>
                            {scheduleState.data.workingPeriods.length > 0 ? (
                              <>
                                <p className="text-xs text-slate-500">
                                  Working hours (appointment slots are shown separately):
                                </p>
                                {scheduleState.data.workingPeriods.map((period, index) => (
                                  <div
                                    key={`${period.startTime}-${period.endTime}-${index}`}
                                    className="flex items-start gap-2 text-slate-600"
                                  >
                                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#54815a]" />
                                    <span>
                                      {formatScheduleTime(period.startTime)}–{formatScheduleTime(period.endTime)} IST
                                    </span>
                                  </div>
                                ))}
                              </>
                            ) : (
                              <p className="text-xs text-slate-500">
                                This doctor is not scheduled to work on the selected date.
                              </p>
                            )}
                            {scheduleState.data.unavailablePeriods.length > 0 && (
                              <div className="border-t border-[#dce8d8] pt-2">
                                <p className="text-xs font-semibold text-slate-600">
                                  Blocked periods:
                                </p>
                                {scheduleState.data.unavailablePeriods.map((period, index) => (
                                  <p
                                    key={`${period.startTime}-${period.endTime}-${period.ruleType}-${index}`}
                                    className="mt-1 text-xs text-slate-600"
                                  >
                                    {(period.ruleType || 'BLOCKED').replaceAll('_', ' ')} ·{' '}
                                    {formatScheduleTime(period.startTime)}–{formatScheduleTime(period.endTime)} IST
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-slate-500">Duty status for selected date</span>
                        {dutyStatus.label && (
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${dutyStatus.className}`}>
                            {dutyStatus.label}
                          </span>
                        )}
                      </div>

                      {doctor.languages && (
                        <div className="flex items-start gap-2 text-sm">
                          <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#54815a]" />
                          <span className="text-slate-600">
                            {Array.isArray(doctor.languages)
                              ? doctor.languages.join(', ')
                              : doctor.languages}
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          handleDoctorSelect(String(doctor.id))
                        }
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#477653] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#365f41]"
                      >
                        Book Consultation
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* STEP 3: BOOKING DETAILS */}
        {bookingStep === 3 && (
          <section>
            <div className="mb-5">
              <button
                type="button"
                onClick={handleBackToDoctors}
                className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#64836a] hover:text-[#304735]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to doctors
              </button>
              <h2 className="text-lg font-bold text-[#304735]">
                Consultation Details
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Provide the date, time, consultation category, and
                contact details for your appointment.
              </p>
            </div>

            <div className="mb-5 rounded-2xl border border-[#dce8d8] bg-[#f5f8f3] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#54815a]">
                Duty status legend
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  ON DUTY
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-amber-800">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  IN SURGERY
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-slate-700">
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  OFF DUTY
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-700">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  UNAVAILABLE / FULLY BOOKED
                </span>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#dce8d8] bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-4">
                    {selectedDoctor && (
                      <DoctorPhoto
                        doctor={selectedDoctor}
                        className="h-16 w-16 rounded-2xl object-cover ring-1 ring-[#dce8d8]"
                      />
                    )}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Selected Doctor
                      </p>
                      <h3 className="mt-1 font-bold text-[#304735]">
                        {selectedDoctor?.name || 'Doctor not selected'}
                      </h3>
                      <p className="mt-1 text-sm text-[#54815a]">
                        {selectedDoctor?.specialization || 'Medical Specialist'}
                      </p>
                      <div className="mt-2">
                        {selectedDoctorSchedule?.status === 'loaded' &&
                        selectedDoctorSchedule.data?.date === aptDate ? (
                          <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${selectedDoctorDutyStatus.className}`}>
                            {selectedDoctorDutyStatus.label}
                          </span>
                        ) : selectedDoctorSchedule?.status === 'error' ? (
                          <p className="text-xs text-rose-700" role="alert">
                            Could not load duty status for this date.
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500" role="status">
                            Checking availability for {formatDate(aptDate)}…
                          </p>
                        )}
                      </div>
                      {selectedDoctor?.experienceYears != null && (
                        <p className="mt-1 text-xs text-slate-500">
                          {selectedDoctor.experienceYears} years of experience
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-500">
                        {selectedHospital?.name}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#dce8d8] bg-white p-5 shadow-sm">
                  <div className="mb-5">
                    <h3 className="font-bold text-[#304735]">Date & Time</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Choose your preferred consultation slot.
                    </p>
                  </div>

                  <div className="space-y-5">
                    <div className="w-full">
                      <label className="mb-2 block w-full text-sm font-semibold text-slate-700">
                        Appointment Date
                      </label>
                      <div className="relative w-full">
                        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="date"
                          min={todayDate}
                          value={aptDate}
                          onChange={(event) => {
                            setAptDate(event.target.value);
                            setAptSlot('');
                            setClockHour(null);
                            setClockMinute(null);
                            setClockTouched(false);
                            setTimePickerOpen(false);
                            setAvailabilityState({
                              status: 'idle',
                              message: '',
                              patientConflict: false,
                              doctorConflict: false,
                            });
                          }}
                          className="block h-12 w-full min-w-0 rounded-xl border border-[#dce8d8] bg-white px-3 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb]"
                        />
                      </div>
                    </div>

                    <div className="w-full min-w-0">
                      <label className="mb-2 block w-full text-sm font-semibold text-slate-700">
                        Appointment Time
                      </label>
                      <div className="relative" ref={timePickerRef}>
                        <button
                          type="button"
                          disabled={!availableClockSlots.length}
                          aria-haspopup="dialog"
                          aria-expanded={timePickerOpen}
                          onClick={() => {
                            if (timePickerOpen) {
                              setTimePickerOpen(false);
                              return;
                            }
                            const currentTime = aptSlot || (
                              clockHour !== null && clockMinute !== null
                                ? clockCandidate
                                : ''
                            );
                            if (currentTime) {
                              setClockHour(Number(currentTime.slice(0, 2)));
                              setClockMinute(Number(currentTime.slice(3, 5)));
                            } else {
                              setClockHour(null);
                              setClockMinute(null);
                            }
                            setTimePickerOpen(true);
                          }}
                          className="flex h-12 w-full min-w-0 items-center justify-between rounded-xl border border-[#dce8d8] bg-white px-3 text-sm text-slate-800 outline-none transition hover:border-[#9fbea0] focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                            <span className="truncate">
                              {aptSlot ? `${formatScheduleTime(aptSlot)} IST` : 'Select a time'}
                            </span>
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${timePickerOpen ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                          />
                        </button>

                        {timePickerOpen && (
                          <div
                            role="dialog"
                            aria-label="Choose appointment time"
                            className="absolute left-0 top-full z-30 mt-2 w-full min-w-[260px] rounded-xl border border-[#dce8d8] bg-white p-3 shadow-lg"
                          >
                            <div className="grid grid-cols-2 gap-2">
                              <label className="text-xs font-medium text-slate-600">
                                Hour
                                <select
                                  value={clockHour ?? ''}
                                  onChange={(event) => {
                                    const hour = event.target.value === ''
                                      ? null
                                      : Number(event.target.value);
                                    clearBookingFeedback();
                                    setClockHour(hour);
                                    setClockMinute(null);
                                    setClockTouched(hour !== null);
                                    setAptSlot('');
                                  }}
                                  className="mt-1 block h-10 w-full rounded-lg border border-[#dce8d8] bg-white px-2 text-sm text-slate-800 outline-none focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb]"
                                >
                                  <option value="">Hour</option>
                                  {availableClockHours.map((hour) => (
                                    <option key={hour} value={hour}>
                                      {String(hour).padStart(2, '0')}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="text-xs font-medium text-slate-600">
                                Minute
                                <select
                                  value={clockMinute ?? ''}
                                  disabled={clockHour === null}
                                  onChange={(event) => {
                                    const minute = event.target.value === ''
                                      ? null
                                      : Number(event.target.value);
                                    clearBookingFeedback();
                                    setClockMinute(minute);
                                    setClockTouched(minute !== null);
                                    setAptSlot('');
                                  }}
                                  className="mt-1 block h-10 w-full rounded-lg border border-[#dce8d8] bg-white px-2 text-sm text-slate-800 outline-none focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb] disabled:cursor-not-allowed disabled:bg-slate-50"
                                >
                                  <option value="">Minute</option>
                                  {availableClockMinutes.map((minute) => (
                                    <option key={minute} value={minute}>
                                      {String(minute).padStart(2, '0')}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <span className="text-[11px] text-slate-500">24-hour time · IST</span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setTimePickerOpen(false)}
                                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={!clockCandidateAvailable}
                                  onClick={() => {
                                    clearBookingFeedback();
                                    if (!clockCandidate || !clockCandidateSlot?.available ||
                                      !isFutureHospitalDateTime(aptDate, clockCandidate)) {
                                      return;
                                    }
                                    setAptSlot(clockCandidate);
                                    setAvailabilityState({
                                      status: 'available',
                                      message: clockCandidateSlot.message,
                                      patientConflict: false,
                                      doctorConflict: false,
                                    });
                                    setTimePickerOpen(false);
                                  }}
                                  className="rounded-lg bg-[#477653] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#365f41] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  Confirm
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      {selectedDoctorSchedule?.status === 'loading' && (
                        <p className="mt-2 text-xs text-slate-500" role="status">
                          Checking appointment times...
                        </p>
                      )}
                      {selectedDoctorSchedule?.status === 'error' && (
                        <p className="mt-2 text-xs text-rose-700" role="alert">
                          Unable to load appointment times: {selectedDoctorSchedule.error}
                        </p>
                      )}
                      {selectedDoctorSchedule?.status === 'loaded' &&
                        selectedDoctorSchedule.data?.date === aptDate &&
                        !availableClockSlots.length && (
                          <p className="mt-2 text-xs text-slate-600" role="status">
                            {selectedDoctorSchedule.data.workingPeriods.length === 0
                              ? 'This doctor is not scheduled to work on the selected date.'
                              : 'No appointment times are available for this date. Please select another date.'}
                          </p>
                        )}
                      <p className="mt-2 text-xs text-slate-500">
                        30-minute appointment · IST
                      </p>
                      {aptSlot && availabilityState.message && (
                        <p
                          className={`mt-2 text-xs ${
                            availabilityState.status === 'available'
                              ? 'text-emerald-800'
                              : 'text-rose-700'
                          }`}
                          role="status"
                          aria-live="polite"
                        >
                          {availabilityState.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#dce8d8] bg-white p-5 shadow-sm">
                  <div className="mb-5">
                    <h3 className="font-bold text-[#304735]">
                      Consultation Type
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Select the reason/category for your consultation.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      {
                        value: 'ROUTINE',
                        label: 'Routine',
                        description: 'General non-urgent consultation.',
                      },
                      {
                        value: 'SPECIALIST',
                        label: 'Specialist',
                        description: 'Consultation with a specialist.',
                      },
                      {
                        value: 'PREVENTIVE',
                        label: 'Preventive',
                        description: 'Checkups and preventive care.',
                      },
                      {
                        value: 'URGENT',
                        label: 'Urgent',
                        description: 'Requires prompt medical attention.',
                      },
                    ].map((item) => {
                      const selected = aptType === item.value;

                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() =>
                            setAptType(item.value as AppointmentCategory)
                          }
                          className={`rounded-xl border p-4 text-left transition ${
                            selected
                              ? 'border-[#6d9d70] bg-[#edf5e9] ring-2 ring-[#dcebd8]'
                              : 'border-[#dce8d8] bg-white hover:border-[#a8c8a1]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border ${
                                selected
                                  ? 'border-[#477653] bg-[#477653]'
                                  : 'border-slate-300'
                              }`}
                            >
                              {selected && (
                                <Check className="h-3 w-3 text-white" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#304735]">
                                {item.label}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                {item.description}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#dce8d8] bg-white p-5 shadow-sm">
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Symptoms / Reason for Visit
                  </label>
                  <textarea
                    value={symptoms}
                    onChange={(event) => setSymptoms(event.target.value)}
                    rows={4}
                    placeholder="Describe the symptoms or reason for your visit..."
                    className="w-full resize-none rounded-xl border border-[#dce8d8] bg-white px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb]"
                  />
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                    <Info className="h-3.5 w-3.5" />
                    Provide relevant information to help the doctor prepare.
                  </div>
                </div>

                <div className="rounded-2xl border border-[#dce8d8] bg-white p-5 shadow-sm">
                  <div className="mb-5">
                    <h3 className="font-bold text-[#304735]">Contact Details</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Appointment notifications will use these details.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="email"
                          value={patientEmail}
                          onChange={(event) =>
                            setPatientEmail(event.target.value)
                          }
                          className="w-full rounded-xl border border-[#dce8d8] bg-white py-3 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Phone
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="tel"
                          value={patientPhone}
                          onChange={(event) =>
                            setPatientPhone(event.target.value)
                          }
                          className="w-full rounded-xl border border-[#dce8d8] bg-white py-3 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-[#6d9d70] focus:ring-2 focus:ring-[#e0eedb]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* APPOINTMENT SUMMARY */}
              <aside className="lg:sticky lg:top-6 lg:self-start">
                <div className="overflow-hidden rounded-2xl border border-[#dce8d8] bg-white shadow-sm">
                  <div className="border-b border-[#dce8d8] bg-[#f0f6ed] px-5 py-4">
                    <h3 className="font-bold text-[#304735]">
                      Appointment Summary
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Review your details before booking.
                    </p>
                  </div>

                  <div className="space-y-5 p-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Hospital
                      </p>
                      <div className="mt-2 flex items-start gap-2">
                        <Hospital className="mt-0.5 h-4 w-4 shrink-0 text-[#54815a]" />
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {selectedHospital?.name || 'Not selected'}
                          </p>
                          {selectedHospital && (
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              <span className="text-xs font-semibold text-[#54815a]">
                                {getHospitalRating(
                                  selectedHospital,
                                  selectedHospitalIndex
                                ).rating.toFixed(1)}
                              </span>
                              <span className="text-xs text-slate-400">
                                {getHospitalRating(
                                  selectedHospital,
                                  selectedHospitalIndex
                                ).isDemo
                                  ? 'Demo rating'
                                  : 'Patient rating'}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Doctor
                      </p>
                      <div className="mt-2 flex items-start gap-2">
                        <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-[#54815a]" />
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {selectedDoctor?.name || 'Not selected'}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {selectedDoctor?.specialization || ''}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Date & Time
                      </p>
                      <div className="mt-2 space-y-2">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Calendar className="h-4 w-4 text-[#54815a]" />
                          {formatDate(aptDate)}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Clock className="h-4 w-4 text-[#54815a]" />
                          {aptSlot ? `${formatScheduleTime(aptSlot)} IST` : 'Not selected'}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Category
                      </p>
                      <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-[#f1f5ef] px-3 py-1.5 text-xs font-semibold text-[#52745a]">
                        <HeartPulse className="h-3.5 w-3.5" />
                        {aptType}
                      </div>
                    </div>

                    {activeEvent && (
                      <div
                        className={`rounded-xl border p-4 ${
                          willBeAutoDeferred
                            ? 'border-amber-200 bg-amber-50'
                            : 'border-[#c9dfc2] bg-[#edf5e9]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {willBeAutoDeferred ? (
                            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                          ) : (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#54815a]" />
                          )}
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                willBeAutoDeferred
                                  ? 'text-amber-800'
                                  : 'text-[#304735]'
                              }`}
                            >
                              {willBeAutoDeferred
                                ? 'Event-based scheduling applies'
                                : 'Appointment policy check'}
                            </p>
                            <p
                              className={`mt-1 text-xs leading-5 ${
                                willBeAutoDeferred
                                  ? 'text-amber-700'
                                  : 'text-[#52745a]'
                              }`}
                            >
                              {willBeAutoDeferred
                                ? 'Because the current event risk is elevated and this is a non-urgent consultation, the request may be automatically deferred according to hospital policy.'
                                : 'Your appointment will be processed according to the current hospital scheduling and event policy.'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="border-t border-[#edf1e9] pt-5">
                      <button
                        type="button"
                        disabled={
                          bookingLoading ||
                          !aptSlot ||
                           availabilityState.status !== 'available'
                        }
                        onClick={handleBookAppointment}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#477653] px-4 py-3.5 text-sm font-bold text-white transition hover:bg-[#365f41] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {bookingLoading ? (
                          <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Booking...
                          </>
                        ) : (
                          <>
                            <CalendarDays className="h-4 w-4" />
                            Confirm Appointment
                          </>
                        )}
                      </button>
                      <p className="mt-3 text-center text-xs leading-5 text-slate-400">
                        Your appointment request will be submitted to
                        the selected hospital.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-[#dce8d8] bg-white p-5 shadow-sm">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                    <div>
                      <p className="text-sm font-semibold text-[#304735]">
                        Important
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        For medical emergencies, use the Emergency
                        section instead of booking a routine consultation.
                      </p>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        )}
      </div>

      {notificationsForAppointmentId !== null && (
        <AppointmentNotificationLog
          appointmentId={notificationsForAppointmentId}
          onClose={() => setNotificationsForAppointmentId(null)}
        />
      )}
    </div>
  );
};

export default PatientAppointments;

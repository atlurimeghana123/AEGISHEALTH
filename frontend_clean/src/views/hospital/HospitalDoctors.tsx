import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Doctor } from '../../types';
import {
  isValidDoctorEmail,
  isVerifiedDoctorIdentity,
} from '../../utils/doctorEmail';
import {
  Activity,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Filter,
  GraduationCap,
  HeartPulse,
  Mail,
  Pencil,
  Search,
  Save,
  Stethoscope,
  UserRound,
  Users,
  X,
} from 'lucide-react';

/* =========================================================
   DEMO DOCTOR PHOTOS
   Illustrative portraits, not verified photos of actual doctors.
========================================================= */

const maleDoctorPhotos = [
  'https://randomuser.me/api/portraits/men/32.jpg',
  'https://randomuser.me/api/portraits/men/45.jpg',
  'https://randomuser.me/api/portraits/men/68.jpg',
  'https://randomuser.me/api/portraits/men/75.jpg',
  'https://randomuser.me/api/portraits/men/91.jpg',
];

const femaleDoctorPhotos = [
  'https://randomuser.me/api/portraits/women/44.jpg',
  'https://randomuser.me/api/portraits/women/32.jpg',
  'https://randomuser.me/api/portraits/women/68.jpg',
  'https://randomuser.me/api/portraits/women/65.jpg',
  'https://randomuser.me/api/portraits/women/79.jpg',
];

/* =========================================================
   DOCTOR NAME NORMALIZATION

   Handles:
   - Dr. Priya Sharma
   - priya sharma
   - Priya Sharma
   - Extra spaces and inconsistent capitalization
========================================================= */

const normalizeDoctorName = (name: string): string =>
  name
    .normalize('NFKC')
    .replace(/^dr\.?\s*/i, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

const getFirstName = (name: string): string =>
  normalizeDoctorName(name).split(' ')[0] || '';

/* =========================================================
   FEMALE DOCTOR NAMES

   Store names in lowercase without extra spaces.
   Both first names and full names are supported.
========================================================= */

const femaleDoctorNames = new Set(
  [
    'priya',
    'meera',
    'ananya',
    'varshitha',
    'varsha',
    'sneha',
    'kavya',
    'divya',
    'lakshmi',
    'sowmya',
    'neha',
    'pooja',
    'anjali',
    'aishwarya',
    'isha',
    'riya',
    'deepa',
    'deepika',
    'swathi',
    'sarah',
    'mary',
    'fatima',
    'ayesha',
    'nancy',
    'monica',
    'kavita',
    'farhana',

    // Full-name entries also work.
    'kavita deshmukh',
    'farhana begum',
  ].map(normalizeDoctorName)
);

/* =========================================================
   MALE DOCTOR NAMES

   Store names in lowercase without extra spaces.
   Both first names and full names are supported.
========================================================= */

const maleDoctorNames = new Set(
  [
    'arvind',
    'siddharth',
    'rohan',
    'marcus',
    'rahul',
    'kiran',
    'vijay',
    'venkat',
    'praveen',
    'suresh',
    'ramesh',
    'mahesh',
    'harish',
    'naveen',
    'akhil',
    'aditya',
    'vikram',
    'varun',
    'manoj',
    'krishna',
    'amit',
    'raj',
    'john',
    'david',
    'james',
    'robert',
    'tariq',
    'balaji',

    // Full-name entries also work.
    'tariq mansoor',
    'balaji sundaram',
  ].map(normalizeDoctorName)
);

/* =========================================================
   DOCTOR INITIALS FALLBACK
========================================================= */

const getInitials = (name: string): string => {
  const cleanName = name
    .replace(/^dr\.?\s*/i, '')
    .trim();

  return (
    cleanName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'DR'
  );
};

/* =========================================================
   DOCTOR PHOTO MATCHING

   Fixes:
   - Case sensitivity
   - Extra spaces
   - Full names versus first names
   - Names beginning with Dr. or Dr
   - Stable portrait selection for each doctor

   Unknown names are not assigned a guessed gender.
========================================================= */

const getDoctorPhoto = (doctorName: string): string | null => {
  const normalizedName = normalizeDoctorName(doctorName);

  if (!normalizedName) {
    return null;
  }

  const firstName = getFirstName(normalizedName);

  let photoList: string[] | null = null;

  const isFemale =
    femaleDoctorNames.has(normalizedName) ||
    femaleDoctorNames.has(firstName);

  const isMale =
    maleDoctorNames.has(normalizedName) ||
    maleDoctorNames.has(firstName);

  if (isFemale && !isMale) {
    photoList = femaleDoctorPhotos;
  } else if (isMale && !isFemale) {
    photoList = maleDoctorPhotos;
  }

  // Do not guess a gender for an unrecognized name.
  if (!photoList) {
    return null;
  }

  // Consistent photo selection for the same normalized name.
  let hash = 0;

  for (let i = 0; i < normalizedName.length; i++) {
    hash = (hash * 31 + normalizedName.charCodeAt(i)) >>> 0;
  }

  return photoList[hash % photoList.length];
};

/* =========================================================
   DOCTOR STATUS STYLES
========================================================= */

const statusStyles: Record<
  Doctor['status'],
  {
    label: string;
    classes: string;
    dot: string;
  }
> = {
  AVAILABLE: {
    label: 'Available',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  ON_DUTY: {
    label: 'On Duty',
    classes: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500',
  },
  IN_SURGERY: {
    label: 'In Surgery',
    classes: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
  },
  OFF_DUTY: {
    label: 'Off Duty',
    classes: 'bg-slate-100 text-slate-600 ring-slate-200',
    dot: 'bg-slate-400',
  },
  UNAVAILABLE: {
    label: 'Unavailable / Fully Booked',
    classes: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
  },
};

const WEEK_DAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

interface WeeklyPeriod {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

interface SavedDateRule {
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

/* =========================================================
   MAIN DOCTOR DIRECTORY
========================================================= */

export const HospitalDoctors: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    doctors,
    currentUser,
    isAuthenticated,
    updateDoctorStatus,
    updateDoctorEmail,
  } = useApp();

  const hospital =
    hospitals.find((h) => h.id === selectedHospitalId) ||
    hospitals[0];

  const hospitalDoctors = useMemo(
    () =>
      hospital
        ? doctors.filter(
            (doctor) => doctor.hospitalId === hospital.id
          )
        : [],
    [doctors, hospital]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | Doctor['status']
  >('ALL');

  const filteredDoctors = hospitalDoctors.filter((doctor) => {
    const query = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !query ||
      doctor.name.toLowerCase().includes(query) ||
      doctor.specialization.toLowerCase().includes(query) ||
      doctor.qualification.toLowerCase().includes(query) ||
      doctor.roomNumber.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === 'ALL' ||
      doctor.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const availableCount = hospitalDoctors.filter(
    (doctor) => doctor.status === 'AVAILABLE'
  ).length;

  const onDutyCount = hospitalDoctors.filter(
    (doctor) => doctor.status === 'ON_DUTY'
  ).length;

  const surgeryCount = hospitalDoctors.filter(
    (doctor) => doctor.status === 'IN_SURGERY'
  ).length;

  const offDutyCount = hospitalDoctors.filter(
    (doctor) => doctor.status === 'OFF_DUTY'
  ).length;

  const unavailableCount = hospitalDoctors.filter(
    (doctor) => doctor.status === 'UNAVAILABLE'
  ).length;

  if (!hospital) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <Stethoscope className="mx-auto mb-3 h-10 w-10 text-emerald-600" />
        <h2 className="text-lg font-semibold text-slate-800">
          No hospital selected
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Select a hospital to view its doctor roster.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-6 bg-slate-50/70 p-1 font-sans text-slate-800 sm:p-2">
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="note">
        Profile details and roster statuses are illustrative frontend data. Email updates are enabled only for doctor identities verified against the backend roster.
      </p>
      {/* PAGE HEADER */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-7 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <Stethoscope className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Clinical Team
                </span>

                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Hospital staff directory
                </span>
              </div>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Doctor Directory
              </h1>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                {hospital.name}
              </p>

              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
                View doctor profiles, check availability, review
                shift assignments, and manage clinical status.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-sm">
              <Users className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500">
                Demo roster doctors
              </p>
              <p className="text-2xl font-bold leading-tight text-slate-900">
                {hospitalDoctors.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STATUS SUMMARY CARDS */}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <SummaryCard
          title="Available"
          value={availableCount}
          icon={<CheckCircle2 className="h-5 w-5" />}
          iconClass="bg-emerald-50 text-emerald-700"
          description="Ready for consultations"
        />

        <SummaryCard
          title="On Duty"
          value={onDutyCount}
          icon={<Activity className="h-5 w-5" />}
          iconClass="bg-blue-50 text-blue-700"
          description="Currently on shift"
        />

        <SummaryCard
          title="In Surgery"
          value={surgeryCount}
          icon={<HeartPulse className="h-5 w-5" />}
          iconClass="bg-rose-50 text-rose-700"
          description="Assigned to surgery"
        />

        <SummaryCard
          title="Off Duty"
          value={offDutyCount}
          icon={<Clock3 className="h-5 w-5" />}
          iconClass="bg-slate-100 text-slate-600"
          description="Currently off shift"
        />

        <SummaryCard
          title="Unavailable"
          value={unavailableCount}
          icon={<Clock3 className="h-5 w-5" />}
          iconClass="bg-rose-50 text-rose-700"
          description="Not accepting appointments"
        />
      </section>

      {/* SEARCH AND FILTERS */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Medical professionals
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Search, filter, and manage this hospital's doctors.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search name, specialty, room..."
                aria-label="Search doctors"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
            </div>

            <div className="relative w-full sm:w-48">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as 'ALL' | Doctor['status']
                  )
                }
                aria-label="Filter doctors by status"
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              >
                <option value="ALL">All statuses</option>
                <option value="AVAILABLE">Available</option>
                <option value="ON_DUTY">On Duty</option>
                <option value="IN_SURGERY">In Surgery</option>
                <option value="OFF_DUTY">Off Duty</option>
                <option value="UNAVAILABLE">Unavailable</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">
            Showing{' '}
            <span className="font-semibold text-slate-800">
              {filteredDoctors.length}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-800">
              {hospitalDoctors.length}
            </span>{' '}
            doctors
          </p>

          {(searchTerm || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ALL');
              }}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* DOCTOR PROFILE GRID */}

      {filteredDoctors.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <UserRound className="h-7 w-7" />
          </div>

          <h3 className="mt-4 text-base font-semibold text-slate-800">
            No doctors found
          </h3>

          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            No doctors match your current search or status filter.
            Try changing your search criteria.
          </p>

          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('ALL');
            }}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Show all doctors
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredDoctors.map((doctor) => (
            <DoctorCard
              key={`${doctor.hospitalId}-${doctor.id}`}
              doctor={doctor}
              canManageEmail={
                isAuthenticated &&
                currentUser.role === 'HOSPITAL' &&
                currentUser.associatedHospitalId === doctor.hospitalId &&
                isVerifiedDoctorIdentity(doctor)
              }
              onSaveEmail={updateDoctorEmail}
              onStatusChange={(status) =>
                updateDoctorStatus(doctor.hospitalId, doctor.id, status)
              }
            />
          ))}
        </section>
      )}

      {/* PAGE FOOTER */}

      <footer className="flex flex-col gap-2 border-t border-slate-200 px-1 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {hospital.name}
        </span>
        <span>Doctor roster and shift management</span>
      </footer>
    </div>
  );
};

/* =========================================================
   SUMMARY CARD
========================================================= */

interface SummaryCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  iconClass: string;
  description: string;
}

const SummaryCard: React.FC<SummaryCardProps> = ({
  title,
  value,
  icon,
  iconClass,
  description,
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-200 sm:p-5">
    <div className="flex items-start justify-between gap-2">
      <div>
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          {title}
        </p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {value}
        </p>
      </div>

      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}
      >
        {icon}
      </div>
    </div>

    <p className="mt-3 text-[11px] leading-5 text-slate-500 sm:text-xs">
      {description}
    </p>
  </div>
);

/* =========================================================
   DOCTOR PROFILE CARD
========================================================= */

interface DoctorCardProps {
  doctor: Doctor;
  onStatusChange: (status: Doctor['status']) => void;
  canManageEmail: boolean;
  onSaveEmail: (
    hospitalId: string,
    doctorId: string,
    email: string
  ) => Promise<{ success: boolean; email?: string; error?: string }>;
}

const DoctorCard: React.FC<DoctorCardProps> = ({
  doctor,
  onStatusChange,
  canManageEmail,
  onSaveEmail,
}) => {
  const {
    currentUser,
    getDoctorEmail,
    getDoctorWeeklySchedule,
    saveDoctorWeeklySchedule,
    saveDoctorAvailabilityRule,
    getDoctorAvailabilityRules,
  } = useApp();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleStart, setScheduleStart] = useState('');
  const [scheduleEnd, setScheduleEnd] = useState('');
  const [scheduleType, setScheduleType] = useState<
    'WORKING_HOURS' | 'OFF_DUTY' | 'SURGERY' | 'BLOCKED'
  >('WORKING_HOURS');
  const [allDayUnavailable, setAllDayUnavailable] = useState(false);
  const [unavailabilityType, setUnavailabilityType] =
    useState<'PLANNED' | 'EMERGENCY'>('PLANNED');
  const [unavailabilityReason, setUnavailabilityReason] = useState('');
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState('');
  const [scheduleRuleId, setScheduleRuleId] = useState<number | undefined>();
  const [scheduleRuleActive, setScheduleRuleActive] = useState(true);
  const [savedDateRules, setSavedDateRules] = useState<SavedDateRule[]>([]);
  const [dateRulesLoading, setDateRulesLoading] = useState(false);
  const [deactivatingRuleId, setDeactivatingRuleId] = useState<number | null>(null);
  const [dateRuleMessage, setDateRuleMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);
  const [weeklyPeriods, setWeeklyPeriods] = useState<WeeklyPeriod[]>([]);
  const [weeklyLoading, setWeeklyLoading] = useState(true);
  const [weeklySaving, setWeeklySaving] = useState(false);
  const [weeklyMessage, setWeeklyMessage] = useState('');
  const [emailEditing, setEmailEditing] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [doctorEmail, setDoctorEmail] = useState<string | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const dateRuleLoadRequest = useRef(0);

  const canManageSchedule =
    currentUser.role === 'HOSPITAL' &&
    currentUser.associatedHospitalId === doctor.hospitalId;
  const loadDateRules = useCallback(async () => {
    const requestId = ++dateRuleLoadRequest.current;
    if (!canManageSchedule) {
      setSavedDateRules([]);
      setDateRulesLoading(false);
      return { success: false, error: 'Schedule access is unavailable.' };
    }
    setDateRulesLoading(true);
    setSavedDateRules([]);
    const result = await getDoctorAvailabilityRules(
      doctor.hospitalId,
      doctor.id
    );
    if (requestId === dateRuleLoadRequest.current) {
      if (result.success) {
        setSavedDateRules(result.rules || []);
      } else {
        setDateRuleMessage({
          success: false,
          text: result.error || 'Unable to load saved date-specific rules.',
        });
      }
      setDateRulesLoading(false);
    }
    return result;
  }, [
    canManageSchedule,
    doctor.hospitalId,
    doctor.id,
    getDoctorAvailabilityRules,
  ]);

  const deactivateDateRule = async (rule: SavedDateRule) => {
    if (deactivatingRuleId !== null) return;
    const confirmed = window.confirm(
      `Deactivate the ${rule.ruleType.replace(/_/g, ' ').toLowerCase()} rule for ${rule.date}?`
    );
    if (!confirmed) return;

    setDateRuleMessage(null);
    setDeactivatingRuleId(rule.ruleId);
    const result = await saveDoctorAvailabilityRule(doctor.hospitalId, doctor.id, {
      ruleId: rule.ruleId,
      active: false,
      doctorName: rule.doctorName,
      date: rule.date,
      startTime: rule.startTime.slice(0, 5),
      endTime: rule.endTime.slice(0, 5),
      ruleType: rule.ruleType,
      fullDay: rule.ruleType === 'OFF_DUTY'
        && rule.startTime.slice(0, 5) === '00:00'
        && rule.endTime.slice(0, 5) === '23:59',
      unavailabilityType: rule.unavailabilityType || 'PLANNED',
      reason: rule.notes || 'Unavailability reported',
    });
    if (!result.success) {
      setDateRuleMessage({
        success: false,
        text: result.error || 'Unable to deactivate this date-specific rule.',
      });
      setDeactivatingRuleId(null);
      return;
    }

    setSavedDateRules((current) => current.map((savedRule) =>
      savedRule.ruleId === rule.ruleId
        ? { ...savedRule, active: false }
        : savedRule
    ));
    setDateRuleMessage({
      success: true,
      text: 'Date-specific rule deactivated.',
    });
    const refreshed = await loadDateRules();
    if (!refreshed.success) {
      setDateRuleMessage({
        success: false,
        text: `Rule deactivated, but the saved rules could not be refreshed: ${
          refreshed.error || 'please reload the page.'
        }`,
      });
    }
    setDeactivatingRuleId(null);
  };

  const photoUrl = doctor.avatarUrl || getDoctorPhoto(doctor.name);
  const currentStatus = statusStyles[doctor.status];

  const loadPercentage =
    doctor.maxPatientsPerShift > 0
      ? Math.min(
          100,
          Math.round(
            (doctor.currentPatientCount /
              doctor.maxPatientsPerShift) *
              100
          )
        )
      : 0;

  useEffect(() => {
    let active = true;
    if (!canManageEmail) {
      setDoctorEmail(null);
      setEmailFeedback(null);
      setEmailLoading(false);
      return () => {
        active = false;
      };
    }

    setEmailLoading(true);
    setEmailFeedback(null);
    void getDoctorEmail(doctor.hospitalId, doctor.id).then((result) => {
      if (!active) return;
      if (result.success) {
        setDoctorEmail(result.email ?? null);
      } else {
        setDoctorEmail(null);
        setEmailFeedback({
          success: false,
          message: result.error || 'Unable to retrieve this doctor email.',
        });
      }
      setEmailLoading(false);
    });

    return () => {
      active = false;
    };
  }, [canManageEmail, doctor.hospitalId, doctor.id]);

  useEffect(() => {
    let active = true;
    const loadWeeklySchedule = async () => {
      setWeeklyLoading(true);
      setWeeklyMessage('');
      try {
        const schedule = await getDoctorWeeklySchedule(
          doctor.hospitalId,
          doctor.id
        );
        if (!active) return;
        if (schedule.configured) {
          setWeeklyPeriods(schedule.periods);
          return;
        }

        const shiftTimes = doctor.shift.match(/\((\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})\)/);
        if (!shiftTimes) {
          setWeeklyPeriods([]);
          setWeeklyMessage('No recurring schedule is configured. Set the doctor’s weekly working periods below.');
          return;
        }

        const initialPeriods: WeeklyPeriod[] = WEEK_DAYS
          .slice(0, 5)
          .map((dayOfWeek) => ({
            dayOfWeek,
            startTime: shiftTimes[1],
            endTime: shiftTimes[2],
          }));
        setWeeklyPeriods(initialPeriods);
        setWeeklyMessage('The existing shift is prefilled for weekdays as an unsaved draft. Confirm the doctor’s working days and save to make it authoritative.');
      } catch (error) {
        if (active) {
          setWeeklyMessage(error instanceof Error
            ? error.message
            : 'Unable to load the recurring schedule.');
        }
      } finally {
        if (active) setWeeklyLoading(false);
      }
    };

    void loadWeeklySchedule();
    return () => {
      active = false;
    };
  }, [doctor.hospitalId, doctor.id, doctor.name, doctor.shift]);

  useEffect(() => {
    void loadDateRules();
  }, [loadDateRules]);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
      {/* DOCTOR IDENTITY */}

      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-2xl bg-emerald-50 ring-1 ring-slate-200 sm:h-[88px] sm:w-[88px]">
            {photoUrl && !photoFailed ? (
              <img
                src={photoUrl}
                alt={`Illustrative demo portrait for ${doctor.name}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setPhotoFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xl font-bold text-emerald-700">
                {getInitials(doctor.name)}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="break-words text-base font-bold text-slate-900">
                  {doctor.name}
                </h3>
                <p className="mt-1 text-sm font-medium leading-5 text-emerald-700">
                  {doctor.specialization}
                </p>
              </div>

              <span
                className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ${currentStatus.classes}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`}
                />
                {currentStatus.label}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="h-3.5 w-3.5" />
                {doctor.qualification}
              </span>

              <span className="hidden text-slate-300 sm:inline">•</span>

              <span>
                {doctor.experienceYears}{' '}
                {doctor.experienceYears === 1 ? 'year' : 'years'}{' '}
                experience
              </span>
            </div>
          </div>
        </div>

        {/* SHIFT, ROOM AND PATIENT LOAD */}

        <div className="mt-5 grid grid-cols-3 gap-2">
          <InfoTile
            icon={<CalendarDays className="h-4 w-4" />}
            label="Shift"
            value={doctor.shift}
          />

          <InfoTile
            icon={<BedDouble className="h-4 w-4" />}
            label="Consult room"
            value={doctor.roomNumber}
          />

          <InfoTile
            icon={<Users className="h-4 w-4" />}
            label="Patient load"
            value={`${doctor.currentPatientCount} / ${doctor.maxPatientsPerShift}`}
          />
        </div>

        {/* WORKLOAD BAR */}

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600">
              Shift workload
            </span>
            <span className="text-xs font-semibold text-slate-700">
              {loadPercentage}%
            </span>
          </div>

          <div
            className="h-1.5 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label={`${doctor.name} shift workload`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={loadPercentage}
          >
            <div
              className={`h-full rounded-full transition-all ${
                loadPercentage >= 90
                  ? 'bg-rose-500'
                  : loadPercentage >= 70
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${loadPercentage}%` }}
            />
          </div>
        </div>

        <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-700">
                  Doctor email
                </p>
                <p className="break-all text-sm text-slate-600">
                  {emailLoading
                    ? 'Loading…'
                    : doctorEmail ||
                      (emailFeedback && !emailFeedback.success
                        ? 'Unavailable'
                        : 'Not set')}
                </p>
              </div>
            </div>

            {canManageEmail && !emailEditing && (
              <button
                type="button"
                onClick={() => {
                  setEmailDraft(doctor.email || '');
                  setEmailFeedback(null);
                  setEmailEditing(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit email
              </button>
            )}
          </div>

          {canManageEmail && emailEditing && (
            <form
              className="mt-3 space-y-2"
              onSubmit={async (event) => {
                event.preventDefault();
                setEmailFeedback(null);
                const normalizedEmail = emailDraft.trim();
                if (!isValidDoctorEmail(normalizedEmail)) {
                  setEmailFeedback({
                    success: false,
                    message: 'Enter a valid email address.',
                  });
                  return;
                }

                setEmailSaving(true);
                const result = await onSaveEmail(
                  doctor.hospitalId,
                  doctor.id,
                  normalizedEmail
                );
                setEmailSaving(false);
                if (result.success) {
                  setDoctorEmail(result.email || normalizedEmail);
                  setEmailDraft(result.email || normalizedEmail);
                  setEmailEditing(false);
                  setEmailFeedback({
                    success: true,
                    message: 'Doctor email saved.',
                  });
                } else {
                  setEmailFeedback({
                    success: false,
                    message: result.error || 'Unable to save this email address.',
                  });
                }
              }}
            >
              <label
                htmlFor={`doctor-email-${doctor.id}`}
                className="block text-xs font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id={`doctor-email-${doctor.id}`}
                aria-label={`Email address for ${doctor.name}`}
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={emailDraft}
                onChange={(event) => setEmailDraft(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={emailSaving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {emailSaving ? 'Saving…' : 'Save email'}
                </button>
                <button
                  type="button"
                  disabled={emailSaving}
                  onClick={() => {
                    setEmailEditing(false);
                    setEmailFeedback(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </div>
            </form>
          )}

          {!canManageEmail && currentUser.role === 'HOSPITAL' &&
            currentUser.associatedHospitalId === doctor.hospitalId &&
            !isVerifiedDoctorIdentity(doctor) && (
              <p className="mt-2 text-xs text-amber-800" role="note">
                Email updates are unavailable because this entry does not match a verified backend doctor profile.
              </p>
            )}

          {emailFeedback && (
            <p
              className={`mt-2 text-xs ${emailFeedback.success ? 'text-emerald-800' : 'text-rose-700'}`}
              role={emailFeedback.success ? 'status' : 'alert'}
            >
              {emailFeedback.message}
            </p>
          )}
        </section>
      </div>

      <form
        className="space-y-3 border-t border-slate-100 bg-white px-4 py-4 sm:px-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setScheduleMessage('');
          setScheduleSaving(true);
          const result = await saveDoctorAvailabilityRule(
            doctor.hospitalId,
            doctor.id,
            {
              ...(scheduleRuleId ? { ruleId: scheduleRuleId } : {}),
              active: scheduleRuleActive,
              doctorName: doctor.name,
              date: scheduleDate,
              startTime: allDayUnavailable ? '00:00' : scheduleStart,
              endTime: allDayUnavailable ? '23:59' : scheduleEnd,
              ruleType: allDayUnavailable ? 'OFF_DUTY' : scheduleType,
              fullDay: allDayUnavailable,
              ...(allDayUnavailable || scheduleType === 'OFF_DUTY'
                ? {
                    unavailabilityType,
                    reason: unavailabilityReason.trim(),
                  }
                : {}),
            }
          );
          setScheduleSaving(false);
          setScheduleMessage(
            result.success
              ? 'Schedule saved. Affected patients with active appointments will be notified.'
              : result.error || 'Unable to save this schedule.'
          );
          if (result.success) {
            setScheduleRuleId(undefined);
            setScheduleRuleActive(true);
            setUnavailabilityReason('');
            setUnavailabilityType('PLANNED');
            await loadDateRules();
          }
        }}
      >
        <div>
          <p className="text-xs font-semibold text-slate-700">Manage date-specific duty schedule (IST)</p>
          <p className="mt-1 text-[11px] text-slate-500">
            Date-specific working hours replace the recurring hours for that date. Surgery and off-duty periods block overlapping slots without changing other dates.
          </p>
        </div>
        <p className="text-[11px] text-slate-500" role="note">
          For planned unavailability, aim for 24 hours’ notice (at least 12 hours when possible). Tomorrow’s changes are best reported before noon today. Emergency updates can be reported immediately.
        </p>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={allDayUnavailable}
            onChange={(event) => setAllDayUnavailable(event.target.checked)}
            className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
          />
          Mark this date unavailable all day
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            aria-label={`Schedule date for ${doctor.name}`}
            type="date"
            required
            value={scheduleDate}
            onChange={(event) => setScheduleDate(event.target.value)}
            className="rounded-lg border border-slate-200 px-2 py-2 text-xs"
          />
          <select
            aria-label={`Schedule type for ${doctor.name}`}
            value={scheduleType}
            disabled={allDayUnavailable}
            onChange={(event) => setScheduleType(event.target.value as typeof scheduleType)}
            className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
          >
            <option value="WORKING_HOURS">Working hours</option>
            <option value="OFF_DUTY">Off-duty period</option>
            <option value="SURGERY">Surgery</option>
            <option value="BLOCKED">Other blocked period</option>
          </select>
          <input
            aria-label={`Period start for ${doctor.name}`}
            type="time"
            required
            disabled={allDayUnavailable}
            value={scheduleStart}
            onChange={(event) => setScheduleStart(event.target.value)}
            className="rounded-lg border border-slate-200 px-2 py-2 text-xs"
          />
          <input
            aria-label={`Period end for ${doctor.name}`}
            type="time"
            required
            disabled={allDayUnavailable}
            value={scheduleEnd}
            onChange={(event) => setScheduleEnd(event.target.value)}
            className="rounded-lg border border-slate-200 px-2 py-2 text-xs"
          />
        </div>
        {(allDayUnavailable || scheduleType === 'OFF_DUTY') && (
          <div className="grid gap-2 rounded-lg border border-emerald-100 bg-emerald-50/60 p-3 sm:grid-cols-2">
            <label className="text-xs text-slate-700">
              Unavailability type
              <select
                required
                aria-label={`Unavailability type for ${doctor.name}`}
                value={unavailabilityType}
                onChange={(event) =>
                  setUnavailabilityType(event.target.value as typeof unavailabilityType)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
              >
                <option value="PLANNED">Planned</option>
                <option value="EMERGENCY">Emergency</option>
              </select>
            </label>
            <label className="text-xs text-slate-700 sm:col-span-2">
              Reason for unavailability
              <textarea
                required
                maxLength={255}
                aria-label={`Reason for unavailability for ${doctor.name}`}
                value={unavailabilityReason}
                onChange={(event) => setUnavailabilityReason(event.target.value)}
                placeholder="e.g. Emergency leave, surgery, hospital duty"
                rows={2}
                className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
              />
            </label>
          </div>
        )}
        <button
          type="submit"
          disabled={scheduleSaving}
          className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
        >
          {scheduleSaving
            ? 'Saving schedule…'
            : scheduleRuleId
              ? 'Update schedule period'
              : 'Save schedule period'}
        </button>
        {scheduleRuleId && (
          <button
            type="button"
            onClick={() => {
              setScheduleRuleId(undefined);
              setScheduleDate('');
              setScheduleStart('');
              setScheduleEnd('');
              setAllDayUnavailable(false);
            }}
            className="ml-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            Stop editing
          </button>
        )}
        {scheduleMessage && (
          <p className="text-xs text-slate-600" role="status">{scheduleMessage}</p>
        )}
        {dateRuleMessage && (
          <p
            className={`text-xs ${dateRuleMessage.success ? 'text-emerald-800' : 'text-rose-700'}`}
            role={dateRuleMessage.success ? 'status' : 'alert'}
          >
            {dateRuleMessage.text}
          </p>
        )}
        <div className="border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Saved date-specific rules</p>
          {dateRulesLoading ? (
            <p className="mt-2 text-xs text-slate-500">Loading saved rules…</p>
          ) : savedDateRules.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No date-specific rules saved.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {savedDateRules.map((rule) => (
                <li
                  key={rule.ruleId}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs ${
                    rule.active ? 'bg-slate-50' : 'bg-slate-100 opacity-75'
                  }`}
                >
                  <span className="text-slate-700">
                    <span>
                      <strong>{rule.date}</strong>
                      {' · '}{rule.ruleType.replace(/_/g, ' ')}
                      {rule.unavailabilityType &&
                        ` · ${rule.unavailabilityType.toLowerCase()}`}
                      {' · '}{rule.startTime}–{rule.endTime}
                      {' · '}
                      <strong>{rule.active ? 'Active' : 'Inactive'}</strong>
                    </span>
                    {rule.notes && (
                      <span className="mt-1 block text-[11px] text-slate-500">
                        Reason: {rule.notes}
                      </span>
                    )}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setScheduleRuleId(rule.ruleId);
                        setScheduleRuleActive(rule.active);
                        setScheduleDate(rule.date);
                        setScheduleStart(rule.startTime.slice(0, 5));
                        setScheduleEnd(rule.endTime.slice(0, 5));
                        setScheduleType(rule.ruleType);
                        setAllDayUnavailable(
                          rule.ruleType === 'OFF_DUTY' &&
                          rule.startTime.slice(0, 5) === '00:00' &&
                          rule.endTime.slice(0, 5) === '23:59'
                        );
                        setUnavailabilityType(rule.unavailabilityType || 'PLANNED');
                        setUnavailabilityReason(rule.notes || '');
                        setScheduleMessage('');
                      }}
                      className="rounded-md border border-emerald-200 px-2 py-1 font-semibold text-emerald-800"
                    >
                      Edit
                    </button>
                    {rule.active && (
                      <button
                        type="button"
                        disabled={deactivatingRuleId !== null}
                        onClick={() => void deactivateDateRule(rule)}
                        className="rounded-md border border-rose-200 px-2 py-1 font-semibold text-rose-700 disabled:cursor-wait disabled:opacity-50"
                      >
                        {deactivatingRuleId === rule.ruleId
                          ? 'Deactivating…'
                          : 'Deactivate'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </form>

      <form
        className="space-y-3 border-t border-slate-100 bg-[#f4f8f2] px-4 py-4 sm:px-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setWeeklyMessage('');
          setWeeklySaving(true);
          const result = await saveDoctorWeeklySchedule(
            doctor.hospitalId,
            doctor.id,
            doctor.name,
            weeklyPeriods
          );
          setWeeklySaving(false);
          setWeeklyMessage(
            result.success
              ? 'Recurring weekly schedule saved. Patient availability will use it unless a date-specific working-hours override exists.'
              : result.error || 'Unable to save the recurring schedule.'
          );
        }}
      >
        <div>
          <p className="text-xs font-semibold text-slate-700">Recurring weekly schedule · IST</p>
          <p className="mt-1 text-[11px] text-slate-500">
            This backend schedule repeats every week. Date-specific working hours override it for that date; surgery and off-duty periods block matching times.
          </p>
        </div>
        {weeklyLoading ? (
          <p className="text-xs text-slate-500" role="status">Loading saved weekly schedule…</p>
        ) : (
          <>
            <div className="space-y-2">
              {weeklyPeriods.map((period, index) => (
                <div key={`${period.dayOfWeek}-${index}`} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2">
                  <select
                    aria-label={`Weekly working day for ${doctor.name}, period ${index + 1}`}
                    value={period.dayOfWeek}
                    onChange={(event) => setWeeklyPeriods((current) =>
                      current.map((item, itemIndex) => itemIndex === index
                        ? { ...item, dayOfWeek: event.target.value }
                        : item
                      )
                    )}
                    className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                  >
                    {WEEK_DAYS.map((day) => <option key={day} value={day}>{day[0] + day.slice(1).toLowerCase()}</option>)}
                  </select>
                  <input
                    aria-label={`Weekly start time for ${doctor.name}, period ${index + 1}`}
                    type="time"
                    required
                    value={period.startTime}
                    onChange={(event) => setWeeklyPeriods((current) =>
                      current.map((item, itemIndex) => itemIndex === index
                        ? { ...item, startTime: event.target.value }
                        : item
                      )
                    )}
                    className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                  />
                  <input
                    aria-label={`Weekly end time for ${doctor.name}, period ${index + 1}`}
                    type="time"
                    required
                    value={period.endTime}
                    onChange={(event) => setWeeklyPeriods((current) =>
                      current.map((item, itemIndex) => itemIndex === index
                        ? { ...item, endTime: event.target.value }
                        : item
                      )
                    )}
                    className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                  />
                  <button
                    type="button"
                    aria-label={`Remove weekly period ${index + 1} for ${doctor.name}`}
                    onClick={() => setWeeklyPeriods((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index)
                    )}
                    className="rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-600 hover:bg-slate-100"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setWeeklyPeriods((current) => [
                  ...current,
                  { dayOfWeek: 'MONDAY', startTime: '', endTime: '' },
                ])}
                className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                Add working period
              </button>
              <button
                type="submit"
                disabled={weeklySaving}
                className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {weeklySaving ? 'Saving weekly schedule…' : 'Save weekly schedule'}
              </button>
            </div>
          </>
        )}
        {weeklyMessage && <p className="text-xs text-slate-600" role="status">{weeklyMessage}</p>}
      </form>

      {/* STATUS MANAGEMENT */}

      <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
        <div className="mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-700">
            Manage doctor status
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              'AVAILABLE',
              'ON_DUTY',
              'IN_SURGERY',
              'OFF_DUTY',
              'UNAVAILABLE',
            ] as Doctor['status'][]
          ).map((status) => {
            const isSelected = doctor.status === status;
            const label = statusStyles[status].label;

            return (
              <button
                key={status}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onStatusChange(status)}
                disabled={isSelected}
                className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition ${
                  isSelected
                    ? 'cursor-default border-emerald-600 bg-emerald-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
                }`}
              >
                {isSelected && (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
};

/* =========================================================
   INFORMATION TILE
========================================================= */

interface InfoTileProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}

const InfoTile: React.FC<InfoTileProps> = ({
  icon,
  label,
  value,
}) => (
  <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:p-3">
    <div className="flex items-center gap-1.5 text-slate-500">
      {icon}
      <span className="truncate text-[10px] font-medium sm:text-xs">
        {label}
      </span>
    </div>

    <p className="mt-2 break-words text-xs font-semibold text-slate-800 sm:text-sm">
      {value}
    </p>
  </div>
);

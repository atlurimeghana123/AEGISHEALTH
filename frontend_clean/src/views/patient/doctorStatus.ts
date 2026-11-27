export interface DoctorStatusDisplay {
  label: string;
  className: string;
}

const STATUS_DISPLAY: Record<string, DoctorStatusDisplay> = {
  ON_DUTY: {
    label: 'ON DUTY',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  IN_SURGERY: {
    label: 'IN SURGERY',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  OFF_DUTY: {
    label: 'OFF DUTY',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  UNAVAILABLE: {
    label: 'UNAVAILABLE / FULLY BOOKED',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
  },
};

export const getDoctorStatusDisplay = (value: unknown): DoctorStatusDisplay => {
  const status = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return STATUS_DISPLAY[status] ?? {
    label: '',
    className: 'border-transparent bg-transparent text-transparent',
  };
};

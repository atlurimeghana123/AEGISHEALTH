import React, { useEffect, useState } from 'react';
import {
  FileText,
  Calendar,
  Pill,
  ClipboardList,
  Loader2,
  CheckCircle2,
  RefreshCw,
  Stethoscope,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface BackendPrescription {
  id: number;
  appointmentId: number;
  hospitalId: string;
  doctorName: string;
  diagnosis: string;
  medications: string;
  instructions: string | null;
  nextCheckupDate: string | null;
  createdAt: string;
}

export const PatientPrescriptions: React.FC = () => {
  const { hospitals } = useApp();

  const [prescriptions, setPrescriptions] = useState<BackendPrescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('aegis_token');

        if (!token) {
          if (!cancelled) {
            setError('AUTH_REQUIRED');
          }
          return;
        }

        const res = await fetch('/api/prescriptions/patient/my', {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        const text = await res.text();

        if (!res.ok) {
          if (!cancelled) {
            if (res.status === 401 || res.status === 403) {
              setError('AUTH_REQUIRED');
            } else {
              setError(
                'We could not load your prescriptions right now. Please try again.'
              );
            }
          }
          return;
        }

        const data = text ? JSON.parse(text) : [];

        if (!Array.isArray(data)) {
          throw new Error('Invalid prescriptions response');
        }

        if (!cancelled) {
          setPrescriptions(data);
        }
      } catch {
        if (!cancelled) {
          setError(
            'Unable to connect to the prescription service. Please try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  const hospitalName = (id: string) =>
    hospitals.find((h) => h.id === id)?.name || id;

  const retryLoading = () => {
    setLoadKey((key) => key + 1);
  };

  return (
    <div className="min-h-full space-y-6 bg-slate-50/70 font-sans text-slate-800">

      {/* PAGE HEADER */}
      <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
            <FileText className="h-6 w-6 text-emerald-600" />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              My Prescriptions
            </h1>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              View your prescribed medications, doctor's instructions,
              and recommended follow-up checkups.
            </p>
          </div>
        </div>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
            <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
          </div>

          <h2 className="text-base font-semibold text-slate-800">
            Loading prescriptions
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Please wait while we retrieve your prescription records.
          </p>
        </div>
      )}

      {/* AUTHENTICATION ERROR */}
      {!loading && error === 'AUTH_REQUIRED' && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-amber-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <ShieldAlert className="h-8 w-8 text-amber-600" />
          </div>

          <h2 className="text-xl font-bold text-slate-900">
            Session Verification Required
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            We couldn't verify your session to retrieve your prescriptions.
            Please log in again to access your prescription records.
          </p>

          <button
            type="button"
            onClick={() => {
              window.location.reload();
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Page
          </button>
        </div>
      )}

      {/* OTHER ERRORS */}
      {!loading && error !== '' && error !== 'AUTH_REQUIRED' && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
            <ShieldAlert className="h-7 w-7 text-rose-500" />
          </div>

          <h2 className="text-lg font-bold text-slate-900">
            Unable to Load Prescriptions
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            {error}
          </p>

          <button
            type="button"
            onClick={retryLoading}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && prescriptions.length === 0 && (
        <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
            <ClipboardList className="h-10 w-10 text-emerald-600" />
          </div>

          <span className="mb-3 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Prescription Records
          </span>

          <h2 className="text-xl font-bold text-slate-900">
            No Prescriptions Yet
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            You don't have any prescriptions at the moment. Prescriptions
            provided by your doctor after a consultation will appear here.
          </p>

          <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-left">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span className="text-xs leading-5 text-emerald-800">
              Your prescription history will be available here whenever
              your doctor adds a prescription.
            </span>
          </div>
        </div>
      )}

      {/* PRESCRIPTION CARDS */}
      {!loading && !error && prescriptions.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {prescriptions.map((p) => (
            <article
              key={p.id}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
            >
              {/* DOCTOR DETAILS */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                    <Stethoscope className="h-5 w-5 text-emerald-700" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900">
                      Dr. {p.doctorName}
                    </h3>

                    <p className="mt-1 text-xs font-medium text-emerald-700">
                      {hospitalName(p.hospitalId)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Prescribed On
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    {new Date(p.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* DIAGNOSIS */}
              <div>
                <h4 className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Diagnosis
                </h4>
                <p className="text-sm leading-6 text-slate-700">
                  {p.diagnosis}
                </p>
              </div>

              {/* MEDICATIONS */}
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <h4 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  <Pill className="h-4 w-4 text-emerald-600" />
                  Medications
                </h4>

                <p className="whitespace-pre-line text-sm leading-6 text-slate-700">
                  {p.medications}
                </p>
              </div>

              {/* INSTRUCTIONS */}
              {p.instructions && (
                <div>
                  <h4 className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Doctor's Instructions
                  </h4>

                  <p className="text-sm leading-6 text-slate-700">
                    {p.instructions}
                  </p>
                </div>
              )}

              {/* NEXT CHECKUP */}
              {p.nextCheckupDate && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
                  <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />

                  <div>
                    <p className="text-xs font-bold text-emerald-800">
                      Recommended Follow-up
                    </p>

                    <p className="mt-1 text-xs leading-5 text-emerald-700">
                      {new Date(p.nextCheckupDate).toLocaleDateString(
                        undefined,
                        {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        }
                      )}
                    </p>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

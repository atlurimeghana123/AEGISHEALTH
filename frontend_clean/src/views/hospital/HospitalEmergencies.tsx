import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Emergency } from '../../types';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Clock,
  Navigation,
  Radio,
  ShieldAlert,
  XCircle,
  Activity,
  Building2,
  Ambulance,
  MapPin,
  FileText,
} from 'lucide-react';

export const HospitalEmergencies: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    emergencies,
    updateEmergencyStatus,
  } = useApp();

  const hospital =
    hospitals.find((h) => h.id === selectedHospitalId) || hospitals[0];

  const hospitalEmergencies = hospital
    ? emergencies.filter((e) => e.hospitalId === hospital.id)
    : [];

  const [divertModalEmg, setDivertModalEmg] =
    useState<Emergency | null>(null);

  const [targetHospId, setTargetHospId] = useState('');

  const [divertReason, setDivertReason] = useState(
    'ICU capacity requires review. Please confirm receiving hospital capacity before diversion.'
  );

  const [divertError, setDivertError] = useState('');

  const inTransitCount = hospitalEmergencies.filter(
    (e) => e.status === 'IN_TRANSIT' || e.status === 'DISPATCHED'
  ).length;

  const criticalCount = hospitalEmergencies.filter(
    (e) => e.severity === 'CRITICAL' && e.status !== 'DIVERTED'
  ).length;

  const acceptedCount = hospitalEmergencies.filter(
    (e) => e.status === 'ACCEPTED'
  ).length;

  const handleOpenDivert = (emg: Emergency) => {
    const firstPartner = hospitals.find(
      (h) => h.id !== hospital?.id && h.status === 'APPROVED'
    );

    setTargetHospId(firstPartner?.id || '');
    setDivertReason(
      'ICU capacity requires review. Please confirm receiving hospital capacity before diversion.'
    );
    setDivertError('');
    setDivertModalEmg(emg);
  };

  const handleConfirmDivert = () => {
    if (!divertModalEmg) return;

    if (!targetHospId) {
      setDivertError('Please select an approved receiving hospital.');
      return;
    }

    if (targetHospId === hospital?.id) {
      setDivertError('Please select a different receiving hospital.');
      return;
    }

    if (!divertReason.trim()) {
      setDivertError('Please provide a clinical or capacity justification.');
      return;
    }

    updateEmergencyStatus(
      divertModalEmg.id,
      'DIVERTED',
      targetHospId,
      divertReason.trim()
    );

    setDivertModalEmg(null);
    setDivertError('');
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';

      case 'DIVERTED':
        return 'bg-violet-50 text-violet-800 border-violet-200';

      case 'IN_TRANSIT':
        return 'bg-sky-50 text-sky-800 border-sky-200';

      case 'DISPATCHED':
        return 'bg-amber-50 text-amber-800 border-amber-200';

      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'bg-rose-50 text-rose-700 border-rose-200';

      case 'HIGH':
        return 'bg-orange-50 text-orange-800 border-orange-200';

      case 'MEDIUM':
        return 'bg-amber-50 text-amber-800 border-amber-200';

      default:
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
  };

  if (!hospital) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center shadow-sm">
        <Building2 className="mx-auto mb-3 h-10 w-10 text-emerald-600" />
        <h2 className="text-lg font-bold text-slate-800">
          No Hospital Selected
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Select a hospital to view its emergency dispatch information.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-6 bg-[#f5faf7] p-1 font-sans text-slate-800">

      {/* Page Header */}
      <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <div className="border-b border-emerald-50 px-5 py-5 sm:px-7">
          <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">

            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-800">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  EMERGENCY RESPONSE
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                  <Radio className="h-3.5 w-3.5" />
                  Telemetry Status
                </span>
              </div>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Emergency Ambulance Triage
              </h1>

              <p className="mt-1.5 text-sm text-slate-500">
                {hospital.name}
              </p>

              <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-500">
                Review incoming emergencies, monitor estimated arrivals,
                reserve required resources, and coordinate hospital diversions.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
                <Ambulance className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">
                  In Transit / Dispatched
                </p>
                <p className="mt-0.5 text-2xl font-bold text-emerald-800">
                  {inTransitCount}
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:p-5">

          <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/60 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-rose-600 shadow-sm">
              <AlertOctagon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Critical Cases
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {criticalCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Accepted Cases
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {acceptedCount}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Emergency Records
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {hospitalEmergencies.length}
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* Emergency List Heading */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Inbound Emergency Cases
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Emergency information and response actions for this hospital.
            </p>
          </div>

          <span className="w-fit rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800">
            {hospitalEmergencies.length} records
          </span>
        </div>

        {hospitalEmergencies.length === 0 ? (
          <div className="rounded-2xl border border-emerald-100 bg-white px-5 py-14 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h3 className="text-base font-bold text-slate-900">
              No Active Emergency Dispatches
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              There are currently no emergency records assigned to{' '}
              {hospital.name}.
            </p>
          </div>
        ) : (
          hospitalEmergencies.map((emg) => {
            const isCritical = emg.severity === 'CRITICAL';
            const isAccepted = emg.status === 'ACCEPTED';
            const isDiverted = emg.status === 'DIVERTED';

            return (
              <article
                key={emg.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
                  isCritical
                    ? 'border-rose-200'
                    : 'border-emerald-100'
                }`}
              >
                {/* Case Accent */}
                <div
                  className={`h-1 ${
                    isCritical
                      ? 'bg-rose-500'
                      : emg.severity === 'HIGH'
                      ? 'bg-orange-400'
                      : 'bg-emerald-500'
                  }`}
                />

                <div className="space-y-5 p-4 sm:p-5">

                  {/* Patient Heading */}
                  <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800">
                          {emg.id}
                        </span>

                        <h3 className="text-base font-bold text-slate-900">
                          {emg.patientName}
                        </h3>

                        <span
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wide ${getSeverityStyle(
                            emg.severity
                          )}`}
                        >
                          {emg.severity}
                        </span>

                        <span
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatusStyle(
                            emg.status
                          )}`}
                        >
                          {emg.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Patient contact:</span>
                        <span className="font-medium text-slate-700">
                          {emg.patientPhone}
                        </span>
                      </p>

                      <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
                        {emg.conditionDescription}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-100 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800">
                        <Activity className="h-4 w-4" />
                        Required: {emg.resourceRequired}
                      </span>
                    </div>
                  </div>

                  {/* Emergency Details */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Navigation className="h-4 w-4 text-emerald-700" />
                        Distance to Hospital
                      </div>
                      <p className="mt-2 text-lg font-bold text-slate-900">
                        {emg.distanceKm}{' '}
                        <span className="text-xs font-medium text-slate-500">
                          km
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Clock className="h-4 w-4 text-amber-700" />
                        Estimated Arrival
                      </div>
                      <p className="mt-2 text-lg font-bold text-slate-900">
                        {emg.etaMinutes}{' '}
                        <span className="text-xs font-medium text-slate-500">
                          minutes
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 sm:col-span-2 xl:col-span-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <MapPin className="h-4 w-4 text-emerald-700" />
                        GPS Origin
                      </div>
                      <p className="mt-2 break-words font-mono text-sm font-semibold text-slate-800">
                        {emg.coordinates.lat.toFixed(4)},{' '}
                        {emg.coordinates.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>

                  {/* Diversion Destination */}
                  {emg.divertedToHospitalName && (
                    <div className="flex items-start gap-3 rounded-xl border border-violet-100 bg-violet-50 p-3.5">
                      <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                      <div>
                        <p className="text-xs font-semibold text-violet-900">
                          Diversion Destination
                        </p>
                        <p className="mt-1 text-sm text-violet-800">
                          {emg.divertedToHospitalName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {!isAccepted && !isDiverted && (
                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
                      <button
                        type="button"
                        onClick={() =>
                          updateEmergencyStatus(emg.id, 'ACCEPTED')
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Accept Emergency
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenDivert(emg)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                      >
                        <Navigation className="h-4 w-4" />
                        Divert to Another Hospital
                      </button>
                    </div>
                  )}

                  {isAccepted && (
                    <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-emerald-900">
                          Emergency Accepted
                        </p>
                        <p className="mt-1 text-xs leading-5 text-emerald-800">
                          This emergency has been accepted by the hospital.
                          Verify the assigned bed and required clinical team
                          in the resource management section.
                        </p>
                      </div>
                    </div>
                  )}

                  {isDiverted && (
                    <div className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4">
                      <Navigation className="h-5 w-5 shrink-0 text-violet-700" />
                      <div>
                        <p className="text-sm font-bold text-violet-900">
                          Emergency Diverted
                        </p>
                        <p className="mt-1 text-xs text-violet-800">
                          {emg.divertedToHospitalName
                            ? `Destination: ${emg.divertedToHospitalName}`
                            : 'This emergency has been marked as diverted.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Telemetry Log */}
                  {emg.trackingUpdates &&
                    emg.trackingUpdates.length > 0 && (
                      <details className="group overflow-hidden rounded-xl border border-emerald-100 bg-[#f7fbf8]">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
                          <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                            <Radio className="h-4 w-4 text-emerald-700" />
                            Ambulance Telemetry & Routing Log
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-800">
                              {emg.trackingUpdates.length} updates
                            </span>
                          </span>

                          <ArrowRight className="h-4 w-4 rotate-90 text-emerald-700 transition-transform group-open:rotate-[270deg]" />
                        </summary>

                        <div className="space-y-3 border-t border-emerald-100 px-4 py-4">
                          {emg.trackingUpdates.map((step, sIdx) => (
                            <div
                              key={sIdx}
                              className="flex items-start gap-3 text-xs leading-5 text-slate-600"
                            >
                              <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800">
                                {sIdx + 1}
                              </span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Diversion Modal */}
      {divertModalEmg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setDivertModalEmg(null);
              setDivertError('');
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="divert-modal-title"
            className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start gap-3 border-b border-emerald-100 bg-emerald-50/70 p-5 sm:p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800 shadow-sm">
                <Navigation className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <h3
                  id="divert-modal-title"
                  className="text-base font-bold text-slate-900"
                >
                  Divert Emergency
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Select an approved partner hospital for emergency{' '}
                  <strong>{divertModalEmg.id}</strong> —{' '}
                  {divertModalEmg.patientName}.
                </p>
              </div>

              <button
                type="button"
                aria-label="Close diversion dialog"
                onClick={() => {
                  setDivertModalEmg(null);
                  setDivertError('');
                }}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-white hover:text-slate-700"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">

              {/* Selected Emergency Summary */}
              <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-rose-800">
                    {divertModalEmg.id}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getSeverityStyle(
                      divertModalEmg.severity
                    )}`}
                  >
                    {divertModalEmg.severity}
                  </span>
                </div>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {divertModalEmg.patientName}
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-600">
                  {divertModalEmg.conditionDescription}
                </p>
              </div>

              {/* Destination */}
              <div>
                <label
                  htmlFor="recipient-hospital"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Receiving Hospital
                  <span className="ml-1 text-rose-600">*</span>
                </label>

                <select
                  id="recipient-hospital"
                  value={targetHospId}
                  onChange={(e) => {
                    setTargetHospId(e.target.value);
                    setDivertError('');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                >
                  <option value="">Select a receiving hospital</option>

                  {hospitals
                    .filter(
                      (h) =>
                        h.id !== hospital.id &&
                        h.status === 'APPROVED'
                    )
                    .map((hosp) => (
                      <option key={hosp.id} value={hosp.id}>
                        {hosp.name} ({hosp.tier})
                      </option>
                    ))}
                </select>

                <p className="mt-1.5 text-[11px] leading-5 text-slate-500">
                  Only approved partner hospitals are listed. Confirm
                  receiving capacity before routing an ambulance.
                </p>
              </div>

              {/* Reason */}
              <div>
                <label
                  htmlFor="divert-reason"
                  className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"
                >
                  <FileText className="h-4 w-4 text-emerald-700" />
                  Clinical / Capacity Justification
                  <span className="text-rose-600">*</span>
                </label>

                <textarea
                  id="divert-reason"
                  rows={4}
                  value={divertReason}
                  onChange={(e) => {
                    setDivertReason(e.target.value);
                    setDivertError('');
                  }}
                  placeholder="Enter the reason for diverting this emergency..."
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-6 text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              {divertError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800"
                >
                  {divertError}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={() => {
                  setDivertModalEmg(null);
                  setDivertError('');
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmDivert}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
              >
                <Navigation className="h-4 w-4" />
                Confirm Diversion
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
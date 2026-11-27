import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EmergencySeverity, Emergency } from '../../types';
import { rankHospitalsForEmergency } from '../../utils/engine';
import {
  AlertOctagon,
  HeartPulse,
  Navigation,
  Radio,
  MapPin,
  Ambulance,
  Activity,
  Clock,
  ShieldCheck,
  Building2,
  BedDouble,
  Wind,
  CheckCircle2,
} from 'lucide-react';

export const PatientEmergency: React.FC = () => {
  const {
    patientProfile,
    hospitals,
    resources,
    predictions,
    emergencies,
    triggerEmergencySOS,
    activeEvent,
  } = useApp();

  const [severity, setSeverity] =
    useState<EmergencySeverity>('CRITICAL');

  const [resourceRequired, setResourceRequired] = useState<
    'ICU_BED' | 'VENTILATOR' | 'GENERAL_BED' | 'AMBULANCE_ONLY'
  >('ICU_BED');

  const [conditionNotes, setConditionNotes] = useState<string>(
    'Acute respiratory distress and thoracic trauma from cyclone windborne debris'
  );

  const [activeSOS, setActiveSOS] = useState<Emergency | null>(null);

  // Calculate the required resource for hospital ranking.
  const rankResource: 'AMBULANCE' | 'ICU' | 'VENTILATOR' | 'SURGERY' =
    resourceRequired === 'VENTILATOR'
      ? 'VENTILATOR'
      : resourceRequired === 'ICU_BED'
        ? 'ICU'
        : 'AMBULANCE';

  // Preserve the existing live hospital-ranking engine.
  const rankedFacilities = rankHospitalsForEmergency(
    patientProfile.coordinates,
    rankResource,
    hospitals,
    resources,
    predictions,
    activeEvent !== null
  );

  const topRecommended = rankedFacilities[0];

  const handleTriggerSOS = () => {
    const createdEmergency = triggerEmergencySOS(
      patientProfile.coordinates,
      conditionNotes || 'Emergency 1-Click SOS Inbound',
      rankResource,
      topRecommended?.hospital.id
    );

    if (createdEmergency) {
      setActiveSOS(createdEmergency);
    }
  };

  // Find an existing active emergency for this patient.
  const existingActiveEmergency =
    activeSOS ||
    emergencies.find(
      (e) =>
        e.patientId === patientProfile.userId &&
        e.status !== 'RESOLVED'
    );

  return (
    <div className="min-h-full space-y-6 bg-slate-50/70 p-1 font-sans text-slate-800">

      {/* PAGE HEADER */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-r from-white via-white to-emerald-50 p-6 shadow-sm">
        <div className="relative z-10">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-[11px] font-bold tracking-wide text-rose-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
              NATIONAL EMERGENCY DISPATCH MODE
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
              <Radio className="h-3.5 w-3.5" />
              GPS Coordinates Locked
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            1-Click SOS Emergency Ambulance Dispatch
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
            Automated multi-factor dispatch engine optimizing ETA,
            ICU availability, and crisis surge risk.
          </p>
        </div>

        <div className="pointer-events-none absolute -right-5 -top-8 hidden h-48 w-48 items-center justify-center rounded-full bg-emerald-100/50 md:flex">
          <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white shadow-md">
            <HeartPulse className="h-16 w-16 text-emerald-600" />
          </div>
        </div>
      </div>

      {/* ACTIVE EMERGENCY TRACKING */}
      {existingActiveEmergency && (
        <div className="space-y-4 rounded-2xl border border-rose-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <HeartPulse className="h-7 w-7 animate-pulse" />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold text-white">
                    DISPATCH #{existingActiveEmergency.id}
                  </span>

                  <span className="rounded-full border border-rose-100 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700">
                    {existingActiveEmergency.status}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900">
                  Ambulance En Route to:{' '}
                  {existingActiveEmergency.hospitalName}
                </h2>

                <p className="text-sm leading-6 text-slate-500">
                  Resource Pre-Staged:{' '}
                  <strong className="text-emerald-700">
                    {existingActiveEmergency.resourceRequired}
                  </strong>
                  {' · '}
                  Patient: {existingActiveEmergency.patientName}
                  {' ('}
                  {existingActiveEmergency.patientPhone}
                  {')'}
                </p>
              </div>
            </div>

            <div className="min-w-48 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 md:text-right">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 md:justify-end">
                <Clock className="h-4 w-4" />
                Estimated Ambulance Arrival
              </div>

              <div className="mt-1 text-3xl font-bold text-emerald-700">
                {existingActiveEmergency.etaMinutes} mins
              </div>

              <p className="mt-1 text-xs text-slate-500">
                {existingActiveEmergency.distanceKm} km away
              </p>
            </div>
          </div>

          {existingActiveEmergency.trackingUpdates && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                Live Dispatch Telemetry Log
              </h3>

              <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-4">
                {existingActiveEmergency.trackingUpdates.map(
                  (step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 text-sm text-slate-600"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{step}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">

        {/* SOS FORM */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6 xl:col-span-4">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertOctagon className="h-5 w-5" />
            </div>

            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">
                Emergency SOS Parameters
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Provide emergency details for dispatch
              </p>
            </div>
          </div>

          <div className="space-y-5">

            {/* SEVERITY */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Triage Severity Level
              </label>

              <div className="grid grid-cols-3 gap-2">
                {(
                  ['CRITICAL', 'HIGH', 'MODERATE'] as EmergencySeverity[]
                ).map((sev) => {
                  const selected = severity === sev;

                  const selectedStyle =
                    sev === 'CRITICAL'
                      ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                      : sev === 'HIGH'
                        ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                        : 'border-sky-600 bg-sky-600 text-white shadow-sm';

                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverity(sev)}
                      aria-pressed={selected}
                      className={`rounded-xl border px-2 py-3 text-[10px] font-bold transition-all sm:text-xs ${
                        selected
                          ? selectedStyle
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50'
                      }`}
                    >
                      {sev}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* REQUIRED RESOURCE */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Critical Resource Needed
              </label>

              <select
                value={resourceRequired}
                onChange={(e) =>
                  setResourceRequired(
                    e.target.value as
                      | 'ICU_BED'
                      | 'VENTILATOR'
                      | 'GENERAL_BED'
                      | 'AMBULANCE_ONLY'
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="ICU_BED">ICU Resuscitation Bed</option>
                <option value="VENTILATOR">Mechanical Ventilator</option>
                <option value="GENERAL_BED">General Acute Bed</option>
                <option value="AMBULANCE_ONLY">Rapid Transport Only</option>
              </select>
            </div>

            {/* CONDITION */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Condition Description
              </label>

              <textarea
                rows={4}
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                placeholder="Describe the emergency condition..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            {/* GPS LOCATION - EXISTING DATA PRESERVED */}
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-sm">
                  <MapPin className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    GPS Location
                  </h3>
                  <p className="text-xs text-emerald-700">
                    Patient coordinates
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>Latitude</span>
                  <strong className="font-mono text-slate-800">
                    {patientProfile.coordinates.lat.toFixed(4)}
                  </strong>
                </div>

                <div className="flex flex-wrap justify-between gap-2">
                  <span>Longitude</span>
                  <strong className="font-mono text-slate-800">
                    {patientProfile.coordinates.lng.toFixed(4)}
                  </strong>
                </div>

                <div className="border-t border-emerald-100 pt-2">
                  <span className="mb-1 block font-semibold text-slate-700">
                    Address
                  </span>
                  <p className="break-words leading-5">
                    {patientProfile.address}
                  </p>
                </div>
              </div>
            </div>

            {/* DISPATCH BUTTON */}
            <button
              type="button"
              onClick={handleTriggerSOS}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-700 px-4 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-100"
            >
              <HeartPulse className="h-5 w-5" />
              DISPATCH EMERGENCY SOS NOW
            </button>

            <p className="text-center text-xs leading-5 text-slate-400">
              Use this action for genuine emergencies.
            </p>
          </div>
        </section>

        {/* HOSPITAL RANKING */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6 xl:col-span-8">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Navigation className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">
                  Optimal Hospital Dispatch Ranking
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Calculated live by the existing optimization engine
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
              Haversine + Crisis-Weighted
            </span>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs leading-6 text-slate-600">
              The optimization engine ranks facilities using a composite
              scoring function:
            </p>

            <code className="mt-2 block break-words text-xs leading-5 text-emerald-800">
              Score = (ETA × 2.0) + SurgeRiskPenalty - ResourceAvailabilityBonus
            </code>

            <p className="mt-1 text-xs text-slate-500">
              Lower score indicates the optimal destination.
            </p>
          </div>

          {/* LIVE HOSPITAL DATA */}
          <div className="space-y-3">
            {rankedFacilities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <Building2 className="mx-auto mb-3 h-8 w-8 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-800">
                  No hospitals available for ranking
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Please check the registered hospital data and try again.
                </p>
              </div>
            ) : (
              rankedFacilities.map((item, idx) => {
                const isTop = idx === 0;
                const hospitalResource = resources[item.hospital.id];

                return (
                  <article
                    key={item.hospital.id}
                    className={`rounded-xl border p-4 transition-all ${
                      isTop
                        ? 'border-emerald-400 bg-emerald-50/70 shadow-sm ring-1 ring-emerald-100'
                        : 'border-slate-200 bg-white hover:border-emerald-200 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">

                        {/* HOSPITAL NAME AND RANK */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              isTop
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            #{idx + 1}
                          </span>

                          <Building2
                            className={`h-5 w-5 shrink-0 ${
                              isTop
                                ? 'text-emerald-700'
                                : 'text-slate-400'
                            }`}
                          />

                          <h3 className="text-sm font-bold leading-5 text-slate-900">
                            {item.hospital.name}
                          </h3>

                          {isTop && (
                            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[9px] font-bold tracking-wide text-white">
                              RECOMMENDED
                            </span>
                          )}
                        </div>

                        <div className="ml-10 mt-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                            {item.hospital.tier}
                          </span>
                        </div>

                        <p className="ml-10 mt-2 break-words text-xs leading-5 text-slate-500">
                          {item.hospital.address}
                        </p>

                        {/* DISTANCE AND RESOURCE DETAILS */}
                        <div className="ml-10 mt-4 flex flex-wrap gap-x-4 gap-y-3 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                            <span>Distance:</span>
                            <strong className="text-slate-900">
                              {item.distanceKm} km
                            </strong>
                          </div>

                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Clock className="h-3.5 w-3.5 text-amber-600" />
                            <span>ETA:</span>
                            <strong className="text-amber-700">
                              ~{item.etaMinutes} min
                            </strong>
                          </div>

                          <div className="flex items-center gap-1.5 text-slate-600">
                            <BedDouble className="h-3.5 w-3.5 text-emerald-700" />
                            <span>Free ICU:</span>
                            <strong className="text-emerald-700">
                              {hospitalResource?.icuBeds ?? 0}
                            </strong>
                          </div>

                          <div className="flex items-center gap-1.5 text-slate-600">
                            <Wind className="h-3.5 w-3.5 text-teal-700" />
                            <span>Free Vents:</span>
                            <strong className="text-teal-700">
                              {hospitalResource?.ventilators ?? 0}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* COMPOSITE SCORE */}
                      <div
                        className={`flex shrink-0 items-center justify-between gap-4 rounded-xl p-3 sm:min-w-28 sm:flex-col sm:items-end sm:gap-1 ${
                          isTop
                            ? 'bg-white/80'
                            : 'bg-slate-50'
                        }`}
                      >
                        <div className="text-xs text-slate-500">
                          Composite Score
                        </div>

                        <div className="text-xl font-bold text-slate-900">
                          {Math.round(item.compositeScore)}
                        </div>

                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          Risk:
                          <strong className="text-emerald-700">
                            {item.riskLevel}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
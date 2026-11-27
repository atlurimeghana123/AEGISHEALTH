import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  Bed,
  Building2,
  CheckCircle2,
  HeartPulse,
  LineChart,
  MapPin,
  Navigation,
  Users,
  Wind,
} from 'lucide-react';

export const HospitalDashboard: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    resources,
    predictions,
    activeEvent,
    emergencies,
    appointments,
    doctors,
    navigate,
    updateEmergencyStatus,
  } = useApp();

  const hospital =
    hospitals.find((h) => h.id === selectedHospitalId) ||
    hospitals[0];

  // Show a safe fallback while hospital data is loading.
  if (!hospital) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center shadow-sm">
        <Building2 className="mx-auto mb-3 h-10 w-10 text-emerald-600" />
        <h2 className="text-lg font-semibold text-slate-800">
          Hospital information unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Please select a hospital to view its dashboard.
        </p>
      </div>
    );
  }

  const res = resources[hospital.id];
  if (!res) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900" role="status">
        Capacity data is unavailable for this hospital. No other hospital&apos;s resource data is shown as a fallback.
      </div>
    );
  }

  const pred = predictions.find(
    (p) => p.hospitalId === hospital.id
  );

  const hospitalEmergencies = emergencies.filter(
    (e) => e.hospitalId === hospital.id
  );

  const hospitalAppointments = appointments.filter(
    (a) => a.hospitalId === hospital.id
  );

  const hospitalDoctors = doctors.filter(
    (d) => d.hospitalId === hospital.id
  );

  const percentage = (available: number, total: number) =>
    total > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((available / total) * 100))
        )
      : 0;

  const bedPercent = percentage(
    res.generalBeds,
    res.totalGeneralBeds
  );

  const icuPercent = percentage(
    res.icuBeds,
    res.totalIcuBeds
  );

  const ventPercent = percentage(
    res.ventilators,
    res.totalVentilators
  );

  const ambPercent = percentage(
    res.ambulances,
    res.totalAmbulances
  );

  const o2Percent = percentage(
    res.oxygenCylinders,
    res.totalOxygenCylinders
  );

  const isExtreme = pred?.riskLevel === 'EXTREME';
  const isHigh = pred?.riskLevel === 'HIGH';

  const resourceCards = [
    {
      title: 'General Beds',
      available: res.generalBeds,
      total: res.totalGeneralBeds,
      percent: bedPercent,
      unit: 'beds',
      note: `${res.totalGeneralBeds - res.generalBeds} in use`,
      icon: Bed,
      color: 'text-emerald-700',
      barColor:
        bedPercent < 20
          ? 'bg-rose-500'
          : bedPercent < 40
          ? 'bg-amber-500'
          : 'bg-emerald-600',
    },
    {
      title: 'ICU Beds',
      available: res.icuBeds,
      total: res.totalIcuBeds,
      percent: icuPercent,
      unit: 'beds',
      note: res.icuBeds < 5 ? 'Low reserve' : 'Reserve available',
      icon: HeartPulse,
      color: 'text-emerald-700',
      barColor:
        icuPercent < 25
          ? 'bg-rose-500'
          : icuPercent < 50
          ? 'bg-amber-500'
          : 'bg-emerald-600',
    },
    {
      title: 'Mechanical Ventilators',
      available: res.ventilators,
      total: res.totalVentilators,
      percent: ventPercent,
      unit: 'units',
      note: `${res.totalVentilators - res.ventilators} in use`,
      icon: Activity,
      color: 'text-emerald-700',
      barColor:
        ventPercent < 20 ? 'bg-amber-500' : 'bg-emerald-600',
    },
    {
      title: 'Ambulances Ready',
      available: res.ambulances,
      total: res.totalAmbulances,
      percent: ambPercent,
      unit: 'vehicles',
      note: `${res.totalAmbulances - res.ambulances} dispatched`,
      icon: Navigation,
      color: 'text-emerald-700',
      barColor: 'bg-emerald-600',
    },
    {
      title: 'Oxygen Cylinders',
      available: res.oxygenCylinders,
      total: res.totalOxygenCylinders,
      percent: o2Percent,
      unit: 'cylinders',
      note: `${o2Percent}% available`,
      icon: Wind,
      color: 'text-emerald-700',
      barColor:
        o2Percent < 20 ? 'bg-amber-500' : 'bg-emerald-600',
    },
  ];

  const cardClass =
    'rounded-2xl border border-emerald-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md';

  const primaryButtonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2';

  const secondaryButtonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500';

  return (
    <div className="min-h-full space-y-6 bg-[#f5faf7] p-3 font-sans text-slate-800 sm:p-5 lg:p-6">
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="note">
        Resource and doctor figures on this dashboard come from frontend demo data and are not persisted by the backend.
      </p>

      {/* HOSPITAL HEADER */}
      <section className={`${cardClass} relative overflow-hidden p-5 sm:p-6`}>
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-emerald-50" />
        <div className="pointer-events-none absolute right-24 top-24 h-32 w-32 rounded-full bg-teal-50/80" />

        <div className="relative flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-emerald-100 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800">
                {hospital.hospitalCode}
              </span>

              <span className="rounded-lg border border-teal-100 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                {hospital.tier}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {hospital.status}
              </span>
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                Live capacity unknown
              </span>
            </div>

            <div className="flex items-start gap-3">
              <div className="hidden rounded-2xl bg-emerald-100 p-3 text-emerald-800 sm:block">
                <Building2 className="h-7 w-7" />
              </div>

              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {hospital.name}
                </h1>

                {hospital.tagline && (
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {hospital.tagline}
                  </p>
                )}

                {hospital.address && (
                  <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-slate-500">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{hospital.address}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2">
            <button
              onClick={() => navigate('hospital/analysis')}
              className={primaryButtonClass}
            >
              <LineChart className="h-4 w-4" />
              Deep Visual Analysis
            </button>

            <button
              onClick={() => navigate('hospital/resources')}
              className={secondaryButtonClass}
            >
              <Activity className="h-4 w-4" />
              Adjust Inventory
            </button>
          </div>
        </div>
      </section>

      {/* HOSPITAL DETAILS */}
      <section className={`${cardClass} overflow-hidden`}>
        <div className="flex items-center gap-3 border-b border-emerald-100 px-5 py-4">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">
            <Building2 className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-bold text-slate-900">
              Hospital Details
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Overview of the currently selected hospital
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl bg-[#f5faf7] p-4">
            <p className="text-xs font-medium text-slate-500">
              Hospital Name
            </p>
            <p className="mt-2 break-words text-sm font-semibold text-slate-900">
              {hospital.name}
            </p>
          </div>

          <div className="rounded-xl bg-[#f5faf7] p-4">
            <p className="text-xs font-medium text-slate-500">
              Hospital ID
            </p>
            <p className="mt-2 break-words font-mono text-sm font-semibold text-emerald-800">
              {hospital.hospitalCode || hospital.id}
            </p>
          </div>

          <div className="rounded-xl bg-[#f5faf7] p-4">
            <p className="text-xs font-medium text-slate-500">
              Hospital Category
            </p>
            <p className="mt-2 break-words text-sm font-semibold text-slate-900">
              {hospital.tier || 'Not specified'}
            </p>
          </div>

          <div className="rounded-xl bg-[#f5faf7] p-4">
            <p className="text-xs font-medium text-slate-500">
              Current Risk Level
            </p>
            <div className="mt-2">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                  isExtreme
                    ? 'bg-rose-100 text-rose-800'
                    : isHigh
                    ? 'bg-amber-100 text-amber-800'
                    : pred
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {pred?.riskLevel || 'No prediction'}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#f5faf7] p-4 sm:col-span-2 xl:col-span-4">
            <p className="text-xs font-medium text-slate-500">
              Hospital Address
            </p>
            <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-slate-800">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{hospital.address || 'Address not available'}</span>
            </p>
          </div>
        </div>
      </section>

      {/* CRISIS ALERT */}
      {activeEvent && pred && (
        <section
          className={`rounded-2xl border p-5 shadow-sm ${
            isExtreme
              ? 'border-rose-200 bg-rose-50'
              : isHigh
              ? 'border-amber-200 bg-amber-50'
              : 'border-emerald-200 bg-emerald-50'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3">
              <div
                className={`shrink-0 rounded-xl p-3 ${
                  isExtreme
                    ? 'bg-rose-100 text-rose-700'
                    : isHigh
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                <AlertOctagon className="h-6 w-6" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold leading-6 text-slate-900">
                    Local Crisis Impact: {activeEvent.title}
                  </h2>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                      isExtreme
                        ? 'bg-rose-600 text-white'
                        : isHigh
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    Risk: {pred.riskLevel}
                  </span>
                </div>

                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {pred.remedyAction}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                  <span>
                    AI Surge Multiplier:{' '}
                    <strong className="text-slate-900">
                      {pred.demandSurgeFactor}x
                    </strong>
                  </span>

                  <span>
                    Predicted Deficit:{' '}
                    <strong className="text-slate-900">
                      {pred.expectedShortage.icuBeds} ICU Beds /{' '}
                      {pred.expectedShortage.generalBeds} General Beds
                    </strong>
                  </span>

                  <span>
                    Confidence:{' '}
                    <strong className="text-emerald-800">
                      {pred.confidenceScore}%
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigate('hospital/appointments')}
              className={secondaryButtonClass}
            >
              Review Triage Queue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* RESOURCE SUMMARY */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Resource Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Current availability and capacity across the hospital
            </p>
          </div>

          <button
            onClick={() => navigate('hospital/resources')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
          >
            Manage Resources
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {resourceCards.map((item) => {
            const Icon = item.icon;

            return (
              <article
                key={item.title}
                className={`${cardClass} p-5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-800">
                    <Icon className="h-5 w-5" />
                  </div>

                  <span
                    className={`text-xs font-semibold ${
                      item.percent < 20
                        ? 'text-rose-700'
                        : 'text-emerald-800'
                    }`}
                  >
                    {item.percent}% available
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-medium text-slate-600">
                  {item.title}
                </h3>

                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold tracking-tight text-slate-900">
                    {item.available}
                  </span>

                  <span className="text-xs text-slate-500">
                    / {item.total} {item.unit}
                  </span>
                </div>

                <div
                  className="mt-4 h-2 overflow-hidden rounded-full bg-emerald-50"
                  role="progressbar"
                  aria-label={`${item.title} availability`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.percent}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.barColor}`}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  {item.note}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* HOSPITAL ACTIVITY SUMMARY */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          onClick={() => navigate('hospital/doctors')}
          className={`${cardClass} flex items-center gap-4 p-5 text-left`}
        >
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800">
            <Users className="h-6 w-6" />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Registered Doctors
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {hospitalDoctors.length}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              View doctor roster
            </p>
          </div>
        </button>

        <button
          onClick={() => navigate('hospital/appointments')}
          className={`${cardClass} flex items-center gap-4 p-5 text-left`}
        >
          <div className="rounded-xl bg-teal-50 p-3 text-teal-800">
            <Building2 className="h-6 w-6" />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Hospital Appointments
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {hospitalAppointments.length}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              View appointment records
            </p>
          </div>
        </button>

        <button
          onClick={() => navigate('hospital/emergencies')}
          className={`${cardClass} flex items-center gap-4 p-5 text-left`}
        >
          <div className="rounded-xl bg-amber-50 p-3 text-amber-800">
            <Navigation className="h-6 w-6" />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Emergency Records
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {hospitalEmergencies.length}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              View emergency queue
            </p>
          </div>
        </button>
      </section>

      {/* EMERGENCIES AND DOCTORS */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* EMERGENCY QUEUE */}
        <div className={`${cardClass} p-5 xl:col-span-2`}>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                <Navigation className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Live Inbound Emergency Ambulances
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {hospitalEmergencies.length} emergency record(s)
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate('hospital/emergencies')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
            >
              Full Ambulance Triage
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {hospitalEmergencies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-[#f8fcf9] px-4 py-10 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  No active inbound ambulances
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  No emergency ambulances are currently assigned to this hospital.
                </p>
              </div>
            ) : (
              hospitalEmergencies.map((emg) => (
                <article
                  key={emg.id}
                  className="rounded-xl border border-emerald-100 bg-[#f8fcf9] p-4"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-800">
                          {emg.id}
                        </span>

                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                            emg.severity === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {emg.severity}
                        </span>

                        <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-medium text-emerald-900">
                          Requires: {emg.resourceRequired}
                        </span>
                      </div>

                      <h3 className="mt-2 text-sm font-semibold text-slate-900">
                        {emg.patientName}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {emg.conditionDescription}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                        <span>
                          Distance: {emg.distanceKm} km
                        </span>

                        <span className="font-semibold text-amber-700">
                          ETA: {emg.etaMinutes} mins
                        </span>

                        <span>
                          Status:{' '}
                          <strong className="text-emerald-800">
                            {emg.status}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {emg.status !== 'ACCEPTED' && (
                        <button
                          onClick={() =>
                            updateEmergencyStatus(
                              emg.id,
                              'ACCEPTED'
                            )
                          }
                          className={primaryButtonClass}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Accept & Lock Bed
                        </button>
                      )}

                      <button
                        onClick={() => navigate('hospital/emergencies')}
                        className={secondaryButtonClass}
                      >
                        Divert / Route
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* DOCTOR ROSTER */}
        <div className={`${cardClass} p-5`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                <Users className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Specialized Doctors
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {hospitalDoctors.length} registered
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate('hospital/doctors')}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
            >
              Roster
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 max-h-96 space-y-3 overflow-y-auto pr-1">
            {hospitalDoctors.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 px-4 py-8 text-center">
                <Users className="mx-auto h-7 w-7 text-emerald-600" />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  No doctors listed
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  No doctors are currently associated with this hospital.
                </p>
              </div>
            ) : (
              hospitalDoctors.slice(0, 10).map((doc) => (
                <article
                  key={doc.id}
                  className="rounded-xl border border-emerald-100 bg-[#f8fcf9] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-slate-900">
                        {doc.name}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {doc.specialization}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {doc.currentPatientCount} patients
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${
                        doc.status === 'AVAILABLE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.status === 'IN_SURGERY'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {doc.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>

          {hospitalDoctors.length > 10 && (
            <button
              onClick={() => navigate('hospital/doctors')}
              className="mt-4 w-full rounded-xl border border-emerald-200 px-3 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              View all {hospitalDoctors.length} doctors
            </button>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="flex flex-col justify-between gap-2 border-t border-emerald-100 py-4 text-xs text-slate-500 sm:flex-row sm:items-center">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Hospital Command Center
        </span>

        <span>
          {hospital.name} · Hospital Resource Management
        </span>
      </footer>
    </div>
  );
};
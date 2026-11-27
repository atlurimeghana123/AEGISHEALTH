import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock3,
  HeartPulse,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Activity,
  Droplets,
  Navigation,
  Stethoscope,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';
import { calculateHaversineDistance } from '../../utils/engine';

export const PatientDashboard: React.FC = () => {
  const {
    patientProfile,
    appointments,
    emergencies,
    hospitals,
    resources,
    navigate,
    cancelAppointment,
  } = useApp();
  const [cancellingAppointmentId, setCancellingAppointmentId] =
    useState<string | null>(null);
  const [appointmentActionError, setAppointmentActionError] =
    useState<{ id: string; message: string } | null>(null);

  /* ============================================================
     DATA
  ============================================================ */

  const patientAppointments = appointments.filter(
    (appointment) =>
      appointment.patientId === patientProfile.userId
  );

  const activeEmergencies = emergencies.filter(
    (emergency) =>
      emergency.patientId === patientProfile.userId &&
      emergency.status !== 'RESOLVED'
  );

  const approvedHospitals = hospitals
    .filter((hospital) => hospital.status === 'APPROVED')
    .slice(0, 3);

  const firstName =
    patientProfile.name?.split(' ')[0] || 'Patient';

  const currentHour = new Date().getHours();

  const greeting =
    currentHour < 12
      ? 'Good Morning'
      : currentHour < 17
      ? 'Good Afternoon'
      : 'Good Evening';

  /* ============================================================
     HELPERS
  ============================================================ */

  const getAppointmentStatusClass = (status: string) => {
    if (status === 'CONFIRMED') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    }

    if (status === 'DEFERRED') {
      return 'bg-red-50 text-red-700 border-red-100';
    }

    return 'bg-slate-50 text-slate-600 border-slate-200';
  };

  const getEmergencyStatusClass = () => {
    return 'bg-red-50 text-red-700 border-red-100';
  };

  /* ============================================================
     UI
  ============================================================ */

  return (
    <div className="min-h-full bg-[#f5f8f7] text-slate-800">
      <div className="max-w-[1600px] mx-auto p-4 sm:p-5 lg:p-6 space-y-5">

        {/* ======================================================
            PAGE HEADER
        ====================================================== */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
              <span>Dashboard</span>
              <span>/</span>
              <span className="text-slate-500">
                Patient Dashboard
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900">
              Patient Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            AegisHealth Portal Online
          </div>
        </div>

        {/* ======================================================
            HERO
        ====================================================== */}

        <section className="relative overflow-hidden rounded-2xl bg-[#168878] min-h-[190px] border border-emerald-700/20">

          {/* subtle background pattern */}
          <div className="absolute inset-0 opacity-[0.08] pointer-events-none">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
          </div>

          {/* decorative circle */}
          <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full border border-white/10" />
          <div className="absolute right-16 -bottom-24 w-52 h-52 rounded-full border border-white/10" />

          <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-7">

            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-emerald-50/80 text-xs font-medium mb-3">
                <Activity className="w-3.5 h-3.5" />
                AegisHealth Patient Care
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {greeting}, {firstName}
              </h2>

              <p className="mt-2 text-sm text-emerald-50/85 max-w-xl leading-relaxed">
                Stay on top of your healthcare, appointments and
                nearby care resources from one place.
              </p>

              <div className="flex flex-wrap gap-2 mt-5">
                <button
                  onClick={() =>
                    navigate('patient/appointments')
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#167c6f] rounded-lg text-xs font-bold hover:bg-emerald-50 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  View Appointments
                </button>

                <button
                  onClick={() =>
                    navigate('patient/hospitals')
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 border border-white/20 text-white rounded-lg text-xs font-semibold hover:bg-white/15 transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  Find Hospitals
                </button>
              </div>
            </div>

            {/* Patient mini profile */}
            <div className="w-full lg:w-auto lg:min-w-[280px] bg-white/10 border border-white/15 rounded-xl p-4 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center">
                  <User className="w-5 h-5 text-[#168878]" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {patientProfile.name}
                  </p>

                  <p className="text-[11px] text-emerald-50/75 mt-0.5">
                    Patient ID: {patientProfile.patientCode}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4">
                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-emerald-50/60">
                    Blood Group
                  </p>

                  <p className="text-sm font-bold text-white mt-0.5">
                    {patientProfile.bloodGroup}
                  </p>
                </div>

                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wide text-emerald-50/60">
                    Status
                  </p>

                  <p className="text-sm font-bold text-white mt-0.5">
                    Active
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ======================================================
            OVERVIEW STATISTICS
        ====================================================== */}

        <section className="grid grid-cols-2 xl:grid-cols-4 gap-3">

          {/* Appointments */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Calendar className="w-4 h-4 text-emerald-600" />
              </div>

              <span className="text-[10px] font-medium text-slate-400">
                CARE
              </span>
            </div>

            <p className="text-2xl font-bold text-slate-900 mt-3">
              {patientAppointments.length}
            </p>

            <p className="text-xs text-slate-500 mt-0.5">
              Scheduled appointments
            </p>

            <button
              onClick={() =>
                navigate('patient/appointments')
              }
              className="mt-3 text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1"
            >
              Manage appointments
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Emergency */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  activeEmergencies.length > 0
                    ? 'bg-red-50'
                    : 'bg-slate-50'
                }`}
              >
                <HeartPulse
                  className={`w-4 h-4 ${
                    activeEmergencies.length > 0
                      ? 'text-red-600'
                      : 'text-slate-500'
                  }`}
                />
              </div>

              <span className="text-[10px] font-medium text-slate-400">
                EMERGENCY
              </span>
            </div>

            <p className="text-2xl font-bold text-slate-900 mt-3">
              {activeEmergencies.length}
            </p>

            <p className="text-xs text-slate-500 mt-0.5">
              Active emergency cases
            </p>

            <button
              onClick={() =>
                navigate('patient/emergency')
              }
              className={`mt-3 text-[11px] font-semibold inline-flex items-center gap-1 ${
                activeEmergencies.length > 0
                  ? 'text-red-700'
                  : 'text-emerald-700'
              }`}
            >
              {activeEmergencies.length > 0
                ? 'Track emergency'
                : 'Emergency services'}
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Hospitals */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-emerald-600" />
              </div>

              <span className="text-[10px] font-medium text-slate-400">
                CARE NETWORK
              </span>
            </div>

            <p className="text-2xl font-bold text-slate-900 mt-3">
              {hospitals.filter(
                (hospital) => hospital.status === 'APPROVED'
              ).length}
            </p>

            <p className="text-xs text-slate-500 mt-0.5">
              Approved hospitals
            </p>

            <button
              onClick={() =>
                navigate('patient/hospitals')
              }
              className="mt-3 text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1"
            >
              Explore hospitals
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Blood group */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-rose-50 flex items-center justify-center">
                <Droplets className="w-4 h-4 text-rose-500" />
              </div>

              <span className="text-[10px] font-medium text-slate-400">
                MEDICAL ID
              </span>
            </div>

            <p className="text-2xl font-bold text-slate-900 mt-3">
              {patientProfile.bloodGroup}
            </p>

            <p className="text-xs text-slate-500 mt-0.5">
              Registered blood group
            </p>

            <div className="mt-3 text-[11px] text-slate-400">
              Keep this information available during emergencies.
            </div>
          </div>
        </section>

        {/* ======================================================
            ACTIVE EMERGENCY
        ====================================================== */}

        {activeEmergencies.length > 0 && (
          <section className="bg-white border border-red-200 rounded-xl overflow-hidden">

            <div className="px-5 py-4 bg-red-50/70 border-b border-red-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center">
                  <HeartPulse className="w-4 h-4 text-red-600" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Active Emergency
                  </h2>

                  <p className="text-[11px] text-red-600 mt-0.5">
                    Emergency response is currently active
                  </p>
                </div>
              </div>

              <button
                onClick={() =>
                  navigate('patient/emergency')
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700"
              >
                Open Emergency
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {activeEmergencies.map((emergency) => (
                <div
                  key={emergency.id}
                  className="border border-slate-200 rounded-xl p-4"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-5">

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-red-600">
                          {emergency.id}
                        </span>

                        <span
                          className={`px-2 py-1 rounded-md border text-[10px] font-bold ${getEmergencyStatusClass()}`}
                        >
                          {emergency.status}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 mt-2">
                        Ambulance → {emergency.hospitalName}
                      </h3>

                      <p className="text-xs text-slate-500 mt-1">
                        {emergency.conditionDescription}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 min-w-[190px]">
                      <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Clock3 className="w-3.5 h-3.5" />
                          <span className="text-[9px] uppercase font-semibold">
                            ETA
                          </span>
                        </div>

                        <p className="text-lg font-bold text-amber-600 mt-1">
                          {emergency.etaMinutes}
                          <span className="text-[10px] ml-1">
                            min
                          </span>
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Navigation className="w-3.5 h-3.5" />
                          <span className="text-[9px] uppercase font-semibold">
                            Distance
                          </span>
                        </div>

                        <p className="text-lg font-bold text-slate-800 mt-1">
                          {emergency.distanceKm}
                          <span className="text-[10px] ml-1">
                            km
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ======================================================
            MAIN CONTENT
        ====================================================== */}

        <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5">

          {/* ====================================================
              APPOINTMENTS
          ==================================================== */}

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">

            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <Stethoscope className="w-4 h-4 text-emerald-600" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Upcoming Appointments
                  </h2>

                  <p className="text-[11px] text-slate-500">
                    Your upcoming healthcare consultations
                  </p>
                </div>
              </div>

              <button
                onClick={() =>
                  navigate('patient/appointments')
                }
                className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
              >
                View all
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="p-5">

              {patientAppointments.length === 0 ? (
                <div className="py-10 text-center">
                  <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mx-auto">
                    <Calendar className="w-5 h-5 text-slate-300" />
                  </div>

                  <p className="text-sm font-semibold text-slate-600 mt-3">
                    No upcoming appointments
                  </p>

                  <p className="text-xs text-slate-400 mt-1">
                    You don't currently have a scheduled consultation.
                  </p>

                  <button
                    onClick={() =>
                      navigate('patient/appointments')
                    }
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700"
                  >
                    Book an appointment
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-3">

                  {patientAppointments.map((appointment) => {
                    const hospital = hospitals.find(
                      (item) => item.id === appointment.hospitalId
                    );
                    const hospitalPhone =
                      hospital?.contactPhone || hospital?.phone;
                    const canActOnUnavailableAppointment =
                      appointment.doctorUnavailable &&
                      (appointment.status === 'PENDING' ||
                        appointment.status === 'CONFIRMED');

                    return (
                    <div
                      key={appointment.id}
                      className="group border border-slate-200 rounded-xl p-4 hover:border-emerald-200 hover:bg-emerald-50/20 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                            <Stethoscope className="w-4 h-4 text-emerald-600" />
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900">
                              {appointment.doctorName}
                            </h3>

                            <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                              {appointment.doctorSpecialty}
                            </p>

                            <p className="text-xs text-slate-500 mt-1">
                              {appointment.hospitalName}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap md:flex-nowrap items-center gap-2">
                          <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-100">
                            <Calendar className="w-3 h-3 text-slate-400" />

                            <span className="text-[10px] font-mono font-medium text-slate-600">
                              {appointment.date}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-100">
                            <Clock3 className="w-3 h-3 text-slate-400" />

                            <span className="text-[10px] font-mono font-medium text-slate-600">
                              {appointment.slot}
                            </span>
                          </div>

                          <span
                            className={`px-2.5 py-2 rounded-lg border text-[9px] font-bold ${getAppointmentStatusClass(
                              appointment.status
                            )}`}
                          >
                            {appointment.status}
                          </span>
                        </div>
                      </div>

                      {canActOnUnavailableAppointment && (
                        <div
                          className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3"
                          role="alert"
                        >
                          <p className="text-xs font-semibold text-amber-900">
                            Doctor unavailable — please reschedule your appointment.
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                            Your original appointment remains in your history. Choose a new appointment time or contact the hospital for help. If you need urgent medical attention, contact local emergency services or visit the nearest emergency department; do not wait to reschedule.
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => navigate('patient/appointments')}
                              className="rounded-md bg-emerald-700 px-3 py-2 text-[11px] font-semibold text-white hover:bg-emerald-800"
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              disabled={cancellingAppointmentId === String(appointment.id)}
                              onClick={async () => {
                                if (!window.confirm('Cancel this appointment?')) return;
                                setAppointmentActionError(null);
                                setCancellingAppointmentId(String(appointment.id));
                                const result = await cancelAppointment(String(appointment.id));
                                setCancellingAppointmentId(null);
                                if (!result.success) {
                                  setAppointmentActionError({
                                    id: String(appointment.id),
                                    message: result.error || 'Unable to cancel this appointment.',
                                  });
                                }
                              }}
                              className="rounded-md border border-amber-300 bg-white px-3 py-2 text-[11px] font-semibold text-amber-900 disabled:cursor-wait disabled:opacity-60"
                            >
                              {cancellingAppointmentId === String(appointment.id)
                                ? 'Cancelling…'
                                : 'Cancel appointment'}
                            </button>
                            {hospitalPhone && (
                              <a
                                href={`tel:${hospitalPhone}`}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-[11px] font-semibold text-amber-900 underline"
                              >
                                <Phone className="h-3 w-3" />
                                Contact hospital
                              </a>
                            )}
                            {!hospitalPhone && hospital?.email && (
                              <a
                                href={`mailto:${hospital.email}`}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-[11px] font-semibold text-amber-900 underline"
                              >
                                <Mail className="h-3 w-3" />
                                Contact hospital
                              </a>
                            )}
                            {!hospitalPhone && !hospital?.email && (
                              <button
                                type="button"
                                onClick={() => navigate('patient/hospitals')}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-[11px] font-semibold text-amber-900 underline"
                              >
                                <Building2 className="h-3 w-3" />
                                Find hospital contact
                              </button>
                            )}
                          </div>
                          {appointmentActionError?.id === String(appointment.id) && (
                            <p className="mt-2 text-[11px] text-rose-700" role="status">
                              {appointmentActionError.message}
                            </p>
                          )}
                        </div>
                      )}

                      {appointment.automationReason && (
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <p className="text-[10px] leading-relaxed text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                            <span className="font-bold">
                              Event-Conditioned Policy:
                            </span>{' '}
                            {appointment.automationReason}
                          </p>
                        </div>
                      )}
                    </div>
                    );
                  })}

                </div>
              )}
            </div>
          </section>

          {/* ====================================================
              NEARBY HOSPITALS
          ==================================================== */}

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">

            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Nearby Hospitals
                  </h2>

                  <p className="text-[11px] text-slate-500">
                    Available care resources
                  </p>
                </div>
              </div>

              <button
                onClick={() =>
                  navigate('patient/hospitals')
                }
                className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
              >
                View all
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="p-5">

              {approvedHospitals.length === 0 ? (
                <div className="py-10 text-center">
                  <Building2 className="w-8 h-8 text-slate-200 mx-auto" />

                  <p className="text-sm font-semibold text-slate-600 mt-3">
                    No hospitals available
                  </p>
                </div>
              ) : (
                <div className="space-y-3">

                  {approvedHospitals.map((hospital) => {
                    const distance =
                      calculateHaversineDistance(
                        patientProfile.coordinates,
                        hospital.coordinates
                      );

                    const hospitalResources =
                      resources[hospital.id];

                    return (
                      <button
                        key={hospital.id}
                        onClick={() =>
                          navigate('patient/hospitals')
                        }
                        className="w-full text-left border border-slate-200 rounded-xl p-4 hover:border-emerald-200 hover:bg-emerald-50/20 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 truncate">
                              {hospital.name}
                            </h3>

                            <div className="flex items-center gap-1 mt-1">
                              <MapPin className="w-3 h-3 text-emerald-600" />

                              <span className="text-[10px] font-medium text-emerald-700">
                                {distance} km away
                              </span>
                            </div>
                          </div>

                          <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-4">

                          <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                            <p className="text-[9px] uppercase font-bold text-slate-400">
                              ICU
                            </p>

                            <p className="text-base font-bold text-slate-800 mt-1">
                              {hospitalResources?.icuBeds || 0}
                            </p>

                            <p className="text-[9px] text-slate-400">
                              available
                            </p>
                          </div>

                          <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                            <p className="text-[9px] uppercase font-bold text-slate-400">
                              Ventilators
                            </p>

                            <p className="text-base font-bold text-slate-800 mt-1">
                              {hospitalResources?.ventilators || 0}
                            </p>

                            <p className="text-[9px] text-slate-400">
                              available
                            </p>
                          </div>

                          <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                            <p className="text-[9px] uppercase font-bold text-slate-400">
                              Beds
                            </p>

                            <p className="text-base font-bold text-slate-800 mt-1">
                              {hospitalResources?.generalBeds || 0}
                            </p>

                            <p className="text-[9px] text-slate-400">
                              available
                            </p>
                          </div>

                        </div>
                      </button>
                    );
                  })}

                </div>
              )}
            </div>
          </section>
        </div>

        {/* ======================================================
            PATIENT INFORMATION / QUICK ACTIONS
        ====================================================== */}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Contact Information */}

          <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">

            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Patient Information
                </h2>

                <p className="text-[11px] text-slate-500">
                  Important information available to your care team
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">

              <div className="border border-slate-100 bg-slate-50/60 rounded-lg p-3">
                <p className="text-[9px] uppercase tracking-wide font-bold text-slate-400">
                  Patient ID
                </p>

                <p className="text-xs font-mono font-semibold text-slate-800 mt-1">
                  {patientProfile.patientCode}
                </p>
              </div>

              <div className="border border-slate-100 bg-slate-50/60 rounded-lg p-3">
                <p className="text-[9px] uppercase tracking-wide font-bold text-slate-400">
                  Phone
                </p>

                <p className="text-xs font-semibold text-slate-800 mt-1">
                  {patientProfile.phone}
                </p>
              </div>

              <div className="border border-slate-100 bg-slate-50/60 rounded-lg p-3">
                <p className="text-[9px] uppercase tracking-wide font-bold text-slate-400">
                  Blood Group
                </p>

                <p className="text-xs font-bold text-rose-600 mt-1">
                  {patientProfile.bloodGroup}
                </p>
              </div>

              <div className="border border-slate-100 bg-slate-50/60 rounded-lg p-3 sm:col-span-2">
                <p className="text-[9px] uppercase tracking-wide font-bold text-slate-400">
                  Address
                </p>

                <p className="text-xs font-medium text-slate-700 mt-1">
                  {patientProfile.address}
                </p>
              </div>

              <div className="border border-red-100 bg-red-50/40 rounded-lg p-3">
                <p className="text-[9px] uppercase tracking-wide font-bold text-red-400">
                  Emergency Contact
                </p>

                <p className="text-xs font-semibold text-red-700 mt-1">
                  {patientProfile.emergencyContact}
                </p>
              </div>
            </div>
          </section>

          {/* Quick actions */}

          <section className="bg-white border border-slate-200 rounded-xl p-5">

            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Activity className="w-4 h-4 text-emerald-600" />
              </div>

              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Quick Actions
                </h2>

                <p className="text-[11px] text-slate-500">
                  Access your care services
                </p>
              </div>
            </div>

            <div className="space-y-2">

              <button
                onClick={() =>
                  navigate('patient/appointments')
                }
                className="w-full flex items-center justify-between px-3 py-3 rounded-lg border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/40 transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Appointments
                </span>

                <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
              </button>

              <button
                onClick={() =>
                  navigate('patient/hospitals')
                }
                className="w-full flex items-center justify-between px-3 py-3 rounded-lg border border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/40 transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  Find Hospitals
                </span>

                <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
              </button>

              <button
                onClick={() =>
                  navigate('patient/emergency')
                }
                className="w-full flex items-center justify-between px-3 py-3 rounded-lg border border-red-100 bg-red-50/40 hover:bg-red-50 transition-colors"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-red-700">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Emergency / SOS
                </span>

                <ArrowRight className="w-3.5 h-3.5 text-red-300" />
              </button>
            </div>
          </section>
        </div>

        {/* ======================================================
            FOOTER
        ====================================================== */}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1 pb-2">

          <div className="flex items-center gap-2 text-[10px] text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            AegisHealth Patient Care Portal
          </div>

          <div className="flex items-center gap-2 text-[10px] text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            All systems operational
          </div>

        </div>

      </div>
    </div>
  );
};
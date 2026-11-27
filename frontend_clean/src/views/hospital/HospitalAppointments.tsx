import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AppointmentApprovalType,
  AppointmentStatus,
} from '../../types';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  ShieldCheck,
  Stethoscope,
  User,
  Users,
  AlertTriangle,
  XCircle,
  Activity,
  Building2,
  Search,
  Filter,
  MapPin,
  Phone,
} from 'lucide-react';

interface WritePrescriptionModalProps {
  appointmentId: string;
  patientName: string;
  onClose: () => void;
  onSaved: () => void;
}

const WritePrescriptionModal: React.FC<WritePrescriptionModalProps> = ({
  appointmentId,
  patientName,
  onClose,
  onSaved,
}) => {
  const [diagnosis, setDiagnosis] = useState('');
  const [medications, setMedications] = useState('');
  const [instructions, setInstructions] = useState('');
  const [nextCheckupDate, setNextCheckupDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setError('');

    if (!diagnosis.trim() || !medications.trim()) {
      setError('Diagnosis and at least one medication are required.');
      return;
    }

    setSaving(true);

    try {
      const token = localStorage.getItem('aegis_token');

      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          appointmentId: Number(appointmentId),
          diagnosis: diagnosis.trim(),
          medications: medications.trim(),
          instructions: instructions.trim() || null,
          nextCheckupDate: nextCheckupDate || null,
        }),
      });

      const text = await res.text();

      if (!res.ok) {
        let message = `Could not save prescription (HTTP ${res.status}).`;

        try {
          const parsed = text ? JSON.parse(text) : {};
          message = parsed.message || parsed.error || message;
        } catch {
          // Keep the default message if the server response is not JSON.
        }

        setError(message);
        return;
      }

      onSaved();
      onClose();
    } catch {
      setError('Could not reach the backend. Please check that the backend is running.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-emerald-100 bg-white px-3.5 py-3 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl border border-emerald-100 bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-emerald-100 pb-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FileText size={21} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Write Prescription
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Patient: {patientName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close prescription form"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-800"
          >
            <XCircle size={20} />
          </button>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <ShieldCheck size={17} />
            Prescription details
          </div>
          <p className="mt-1 text-xs leading-5 text-emerald-700">
            Complete the diagnosis and medication details before saving.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            Diagnosis <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            rows={3}
            placeholder="Enter the patient's diagnosis"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            Medications <span className="text-rose-500">*</span>
          </label>
          <p className="text-xs text-slate-500">
            Enter one medication per line, including dosage, frequency, and duration.
          </p>
          <textarea
            value={medications}
            onChange={(e) => setMedications(e.target.value)}
            rows={5}
            placeholder={
              'Medication name — dosage — frequency — duration'
            }
            className={`${inputClass} font-mono text-xs leading-6`}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            Instructions
            <span className="ml-1 font-normal text-slate-400">(Optional)</span>
          </label>
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={3}
            placeholder="Add relevant care instructions"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            Recommended next checkup
            <span className="ml-1 font-normal text-slate-400">(Optional)</span>
          </label>
          <input
            type="date"
            value={nextCheckupDate}
            onChange={(e) => setNextCheckupDate(e.target.value)}
            className={inputClass}
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CheckCircle2 size={16} />
            )}
            {saving ? 'Saving...' : 'Save Prescription'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const HospitalAppointments: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    appointments,
    updateAppointmentStatus,
  } = useApp();

  const hospital =
    hospitals.find((h) => h.id === selectedHospitalId) || hospitals[0];

  const hospitalAppointments = hospital
    ? appointments.filter((a) => a.hospitalId === hospital.id)
    : [];

  const [filterType, setFilterType] = useState<
    'ALL' | AppointmentApprovalType
  >('ALL');

  const [filterStatus, setFilterStatus] = useState<
    'ALL' | AppointmentStatus
  >('ALL');

  const [searchTerm, setSearchTerm] = useState('');

  const [prescriptionTarget, setPrescriptionTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  if (!hospital) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center">
        <Building2 className="mx-auto mb-3 text-emerald-600" size={34} />
        <h2 className="text-lg font-bold text-slate-800">
          No hospital selected
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Select a hospital to view its appointments.
        </p>
      </div>
    );
  }

  const filteredAppointments = hospitalAppointments.filter((apt) => {
    const matchesType =
      filterType === 'ALL' || apt.approvalType === filterType;

    const matchesStatus =
      filterStatus === 'ALL' || apt.status === filterStatus;

    const term = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !term ||
      String(apt.id).toLowerCase().includes(term) ||
      (apt.patientName || '').toLowerCase().includes(term) ||
      (apt.doctorName || '').toLowerCase().includes(term) ||
      (apt.doctorSpecialty || '').toLowerCase().includes(term);

    return matchesType && matchesStatus && matchesSearch;
  });

  const autoConditionedCount = hospitalAppointments.filter(
    (a) => a.approvalType === 'AUTO_EVENT_CONDITIONED'
  ).length;

  const confirmedCount = hospitalAppointments.filter(
    (a) => a.status === 'CONFIRMED'
  ).length;

  const pendingCount = hospitalAppointments.filter(
    (a) => a.status === 'PENDING'
  ).length;

  const deferredCount = hospitalAppointments.filter(
    (a) => a.status === 'DEFERRED'
  ).length;

  const selectClass =
    'w-full rounded-xl border border-emerald-100 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50';

  return (
    <div className="min-h-full space-y-6 bg-[#f6faf7] p-1 font-sans text-slate-800 sm:p-2">
      {/* Page header */}
      <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <div className="h-1.5 bg-emerald-600" />

        <div className="flex flex-col justify-between gap-5 p-5 sm:p-7 xl:flex-row xl:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                <ShieldCheck size={13} />
                Appointment Management
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                Policy rules active
              </span>
            </div>

            <h1 className="text-xl font-bold leading-snug tracking-tight text-slate-800 sm:text-2xl">
              Appointment Triage & Policy Audits
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                <Building2 size={15} />
                {hospital.name}
              </span>

              {hospital.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} />
                  {hospital.address}
                </span>
              )}
            </div>

            {hospital.tagline && (
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                {hospital.tagline}
              </p>
            )}

            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
              Manage appointment approvals, event-conditioned policies, and
              clinical scheduling for your hospital.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 xl:min-w-52">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm">
              <Activity size={22} />
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-800">
                Auto-event conditioned
              </p>
              <p className="mt-0.5 text-2xl font-bold tabular-nums text-slate-800">
                {autoConditionedCount}
              </p>
              <p className="text-[11px] text-slate-500">
                Appointment records
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Summary cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:shadow-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Calendar size={21} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Total appointments</p>
            <p className="mt-1 text-2xl font-bold text-slate-800">
              {hospitalAppointments.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:shadow-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Confirmed</p>
            <p className="mt-1 text-2xl font-bold text-slate-800">
              {confirmedCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:shadow-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Clock size={21} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Pending review</p>
            <p className="mt-1 text-2xl font-bold text-slate-800">
              {pendingCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:shadow-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <AlertTriangle size={21} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Deferred</p>
            <p className="mt-1 text-2xl font-bold text-slate-800">
              {deferredCount}
            </p>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Filter size={18} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Find appointments
            </h2>
            <p className="text-xs text-slate-500">
              Filter records by patient, doctor, approval protocol, or status.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Search records
            </label>
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Patient, doctor, or appointment ID"
                className="w-full rounded-xl border border-emerald-100 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Approval protocol
            </label>
            <select
              value={filterType}
              onChange={(e) =>
                setFilterType(
                  e.target.value as 'ALL' | AppointmentApprovalType
                )
              }
              className={selectClass}
            >
              <option value="ALL">All Protocols</option>
              <option value="AUTO_EVENT_CONDITIONED">
                Auto-Event Conditioned
              </option>
              <option value="MANUAL_REVIEW">Manual Clinical Review</option>
              <option value="SYSTEM_ROUTINE">Standard Routine</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">
              Current status
            </label>
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(
                  e.target.value as 'ALL' | AppointmentStatus
                )
              }
              className={selectClass}
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="DEFERRED">Deferred</option>
              <option value="PENDING">Pending Review</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-50 pt-4">
          <p className="text-xs text-slate-500">
            Showing{' '}
            <span className="font-bold text-emerald-800">
              {filteredAppointments.length}
            </span>{' '}
            of{' '}
            <span className="font-bold text-slate-700">
              {hospitalAppointments.length}
            </span>{' '}
            appointments
          </p>

          {(filterType !== 'ALL' ||
            filterStatus !== 'ALL' ||
            searchTerm !== '') && (
            <button
              onClick={() => {
                setFilterType('ALL');
                setFilterStatus('ALL');
                setSearchTerm('');
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {/* Appointment table */}
      <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-emerald-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Users size={20} />
            </div>
            <div>
              <h2 className="font-bold text-slate-800">
                Appointment records
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Review patient details, policies, and appointment actions.
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
            <Activity size={13} />
            {filteredAppointments.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-100 bg-[#f3f8f4] text-[11px] uppercase tracking-wider text-emerald-900">
                <th className="px-4 py-4 font-bold">Apt ID</th>
                <th className="px-4 py-4 font-bold">Patient details</th>
                <th className="px-4 py-4 font-bold">Attending doctor</th>
                <th className="px-4 py-4 font-bold">Date & slot</th>
                <th className="px-4 py-4 font-bold">Category</th>
                <th className="px-4 py-4 font-bold">Approval protocol</th>
                <th className="px-4 py-4 font-bold">Event automation reason</th>
                <th className="px-4 py-4 font-bold">Status</th>
                <th className="px-4 py-4 text-right font-bold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-emerald-50">
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Calendar size={25} />
                    </div>
                    <h3 className="mt-4 font-semibold text-slate-800">
                      No appointments found
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">
                      No appointments match the selected filters. Try changing
                      your search or clearing the filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((apt) => {
                  const isAuto =
                    apt.approvalType === 'AUTO_EVENT_CONDITIONED';

                  const statusStyle =
                    apt.status === 'CONFIRMED'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : apt.status === 'DEFERRED'
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : apt.status === 'COMPLETED'
                      ? 'border-teal-200 bg-teal-50 text-teal-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800';

                  return (
                    <tr
                      key={apt.id}
                      className="transition-colors hover:bg-[#f7fbf8]"
                    >
                      <td className="px-4 py-4 align-top">
                        <span className="inline-flex rounded-lg border border-emerald-100 bg-emerald-50/70 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800">
                          #{apt.id}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="flex min-w-[150px] items-start gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                            <User size={17} />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">
                              {apt.patientName}
                            </p>
                            {apt.patientPhone && (
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                <Phone size={12} />
                                {apt.patientPhone}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="flex min-w-[165px] items-start gap-2">
                          <Stethoscope
                            size={16}
                            className="mt-0.5 shrink-0 text-emerald-700"
                          />
                          <div>
                            <p className="font-semibold text-slate-800">
                              {apt.doctorName}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-emerald-700">
                              {apt.doctorSpecialty}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="min-w-[110px]">
                          <p className="font-medium text-slate-700">
                            {apt.date}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock size={12} />
                            {apt.slot}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span className="inline-flex rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {apt.type}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span
                          className={`inline-flex max-w-[180px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold leading-4 ${
                            isAuto
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-emerald-100 bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {isAuto ? (
                            <AlertTriangle size={13} className="shrink-0" />
                          ) : (
                            <ShieldCheck size={13} className="shrink-0" />
                          )}
                          {apt.approvalType.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top">
                        {apt.automationReason ? (
                          <div className="max-w-[260px] rounded-xl border border-emerald-100 bg-[#f7faf7] px-3 py-2.5 text-xs leading-5 text-slate-600">
                            {apt.automationReason}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Standard intake
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusStyle}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {apt.status.replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="flex min-w-[170px] flex-wrap justify-end gap-2">
                          {apt.status !== 'CONFIRMED' && (
                            <button
                              onClick={() =>
                                updateAppointmentStatus(
                                  apt.id,
                                  'CONFIRMED',
                                  'Manually confirmed by physician desk override'
                                )
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
                            >
                              <CheckCircle2 size={13} />
                              Confirm
                            </button>
                          )}

                          {apt.status !== 'DEFERRED' && (
                            <button
                              onClick={() =>
                                updateAppointmentStatus(
                                  apt.id,
                                  'DEFERRED',
                                  'Manually deferred for emergency ward capacity reserve'
                                )
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                            >
                              <XCircle size={13} />
                              Defer
                            </button>
                          )}

                          {apt.status === 'CONFIRMED' && (
                            <button
                              onClick={() =>
                                setPrescriptionTarget({
                                  id: String(apt.id),
                                  name: apt.patientName,
                                })
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:border-teal-300 hover:bg-teal-100"
                            >
                              <FileText size={13} />
                              Write Prescription
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 border-t border-emerald-100 bg-[#fbfdfb] px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Appointment records for{' '}
            <span className="font-semibold text-slate-700">
              {hospital.name}
            </span>
          </p>
          <p className="text-xs text-slate-400">
            Use the horizontal scrollbar to view all table columns.
          </p>
        </div>
      </section>

      {prescriptionTarget && (
        <WritePrescriptionModal
          appointmentId={prescriptionTarget.id}
          patientName={prescriptionTarget.name}
          onClose={() => setPrescriptionTarget(null)}
          onSaved={() => {
            // The backend handles prescription notifications.
          }}
        />
      )}
    </div>
  );
};
import React, { useMemo } from 'react';
import {
  CalendarDays,
  Clock3,
  Hospital,
  UserRound,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ConsultationHistory: React.FC = () => {
  const {
    appointments,
    currentUser,
    patientProfile,
  } = useApp();

  const patientAppointments = useMemo(() => {
    const patientId = String(
      currentUser?.id ||
        patientProfile?.userId ||
        ''
    );

    return appointments
      .filter(
        (appointment) =>
          String(appointment.patientId) === patientId
      )
      .sort((a, b) => {
        const dateA = new Date(
          `${a.date} ${a.slot}`
        ).getTime();

        const dateB = new Date(
          `${b.date} ${b.slot}`
        ).getTime();

        return dateB - dateA;
      });
  }, [
    appointments,
    currentUser?.id,
    patientProfile?.userId,
  ]);

  const completedCount = patientAppointments.filter(
    (a) => a.status === 'COMPLETED'
  ).length;

  const pendingCount = patientAppointments.filter(
    (a) =>
      a.status === 'PENDING' ||
      a.status === 'CONFIRMED'
  ).length;

  const cancelledCount = patientAppointments.filter(
    (a) =>
      a.status === 'CANCELLED' ||
      a.status === 'REJECTED'
  ).length;

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'CONFIRMED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';

      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200';

      case 'CANCELLED':
      case 'REJECTED':
        return 'bg-red-50 text-red-700 border-red-200';

      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'CONFIRMED':
        return <CheckCircle2 size={14} />;

      case 'PENDING':
        return <Clock3 size={14} />;

      case 'CANCELLED':
      case 'REJECTED':
        return <XCircle size={14} />;

      default:
        return <AlertCircle size={14} />;
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ClipboardList size={22} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Consultation History
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View all appointments you have booked and their current status.
            </p>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Appointments
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {patientAppointments.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Confirmed / Pending
          </p>

          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Completed
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Cancelled / Rejected
          </p>

          <p className="mt-2 text-2xl font-bold text-red-600">
            {cancelledCount}
          </p>
        </div>
      </div>

      {/* History */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Your Appointments
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            All appointments booked using your patient account.
          </p>
        </div>

        {patientAppointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <CalendarDays size={26} />
            </div>

            <h3 className="text-base font-semibold text-slate-900">
              No appointments yet
            </h3>

            <p className="mt-1 max-w-md text-sm text-slate-500">
              Your booked appointments will automatically appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left">
                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Appointment
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Hospital
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Doctor
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date & Time
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Category
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {patientAppointments.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="transition-colors hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <span className="font-semibold text-slate-900">
                          #{appointment.id}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Hospital
                            size={17}
                            className="text-emerald-600"
                          />

                          <span className="text-sm text-slate-700">
                            {appointment.hospitalName}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <UserRound
                            size={17}
                            className="text-slate-400"
                          />

                          <div>
                            <p className="text-sm font-medium text-slate-800">
                              {appointment.doctorName}
                            </p>

                            <p className="text-xs text-slate-500">
                              {appointment.doctorSpecialty}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="text-sm text-slate-700">
                          {appointment.date}
                        </div>

                        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                          <Clock3 size={13} />
                          {appointment.slot}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-sm text-slate-700">
                          {appointment.type}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
                            appointment.status
                          )}`}
                        >
                          {getStatusIcon(appointment.status)}
                          {appointment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile */}
            <div className="divide-y divide-slate-100 md:hidden">
              {patientAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="p-5"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        Appointment #{appointment.id}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        {appointment.hospitalName}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClass(
                        appointment.status
                      )}`}
                    >
                      {getStatusIcon(appointment.status)}
                      {appointment.status}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex gap-3">
                      <UserRound
                        size={17}
                        className="mt-0.5 text-slate-400"
                      />

                      <div>
                        <p className="text-xs text-slate-500">
                          Doctor
                        </p>

                        <p className="text-sm font-medium text-slate-800">
                          {appointment.doctorName}
                        </p>

                        <p className="text-xs text-slate-500">
                          {appointment.doctorSpecialty}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <CalendarDays
                        size={17}
                        className="mt-0.5 text-slate-400"
                      />

                      <div>
                        <p className="text-xs text-slate-500">
                          Date & Time
                        </p>

                        <p className="text-sm text-slate-800">
                          {appointment.date}
                        </p>

                        <p className="text-xs text-slate-500">
                          {appointment.slot}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Appointment Type
                      </p>

                      <p className="text-sm text-slate-800">
                        {appointment.type}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default ConsultationHistory;
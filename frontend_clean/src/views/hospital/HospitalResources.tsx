import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Activity,
  Bed,
  CheckCircle2,
  Clock,
  HeartPulse,
  History,
  Navigation,
  Save,
  ShieldCheck,
  Wind,
  TrendingUp,
  TrendingDown,
  RefreshCw,
} from 'lucide-react';

type ResourceType =
  | 'General Beds'
  | 'ICU Beds'
  | 'Ventilators'
  | 'Ambulances'
  | 'Oxygen Cylinders';

export const HospitalResources: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    resources,
    audits,
    updateResource,
    currentUser,
  } = useApp();

  const hospital =
    hospitals.find((h) => h.id === selectedHospitalId) ||
    hospitals[0];

  const res = hospital
    ? resources[hospital.id]
    : undefined;

  const hospitalAudits = hospital
    ? audits.filter((a) => a.hospitalId === hospital.id)
    : [];

  const [selectedResourceType, setSelectedResourceType] =
    useState<ResourceType>('General Beds');

  const [deltaValue, setDeltaValue] = useState<number>(-2);

  const [actorName, setActorName] = useState<string>(
    currentUser.name || 'Emergency Charge Nurse'
  );

  const [reason, setReason] = useState<string>(
    'Surge patient admission from Coastal Storm evacuation'
  );

  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState(false);

  const showFeedback = (message: string, isError = false) => {
    setFeedback(message);
    setFeedbackError(isError);

    window.setTimeout(() => {
      setFeedback((current) =>
        current === message ? null : current
      );
    }, 3500);
  };

  if (!hospital || !res) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <Activity className="mx-auto mb-3 h-10 w-10 text-emerald-600" />
        <h2 className="text-lg font-bold text-slate-800">
          Resource information unavailable
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Please select a hospital with available resource information.
        </p>
      </div>
    );
  }

  const safePercentage = (value: number, total: number) => {
    if (!Number.isFinite(total) || total <= 0) return 0;

    return Math.max(
      0,
      Math.min(100, Math.round((value / total) * 100))
    );
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();

    if (deltaValue === 0 || !Number.isFinite(deltaValue)) {
      showFeedback('Please enter a non-zero resource adjustment.', true);
      return;
    }

    if (!actorName.trim()) {
      showFeedback('Please enter the officer signature.', true);
      return;
    }

    if (!reason.trim()) {
      showFeedback('Please provide an audit justification.', true);
      return;
    }

    const success = updateResource(
      hospital.id,
      selectedResourceType,
      deltaValue,
      actorName.trim(),
      reason.trim()
    );

    if (success) {
      showFeedback(
        `Successfully recorded ${
          deltaValue > 0 ? `+${deltaValue}` : deltaValue
        } for ${selectedResourceType}. Audit log generated.`
      );
    } else {
      showFeedback(
        'The resource adjustment could not be completed. Please check the available capacity.',
        true
      );
    }
  };

  const handleQuickDelta = (
    type: ResourceType,
    delta: number
  ) => {
    const success = updateResource(
      hospital.id,
      type,
      delta,
      currentUser.name || 'Triage Officer',
      `Quick adjustment (${
        delta > 0 ? `+${delta}` : delta
      }) from live operations desk`
    );

    if (success) {
      showFeedback(
        `${type} updated successfully: ${
          delta > 0 ? `+${delta}` : delta
        }.`
      );
    } else {
      showFeedback(
        `Unable to update ${type}. Please check resource limits.`,
        true
      );
    }
  };

  const resourceCards: {
    title: string;
    type: ResourceType;
    value: number;
    capacity: number;
    icon: React.ElementType;
    iconColor: string;
    iconBackground: string;
    quickActions: { label: string; delta: number }[];
    description: string;
  }[] = [
    {
      title: 'General Ward Beds',
      type: 'General Beds',
      value: res.generalBeds,
      capacity: res.totalGeneralBeds,
      icon: Bed,
      iconColor: 'text-blue-600',
      iconBackground: 'bg-blue-50',
      quickActions: [
        { label: '-5', delta: -5 },
        { label: '-1', delta: -1 },
        { label: '+1', delta: 1 },
        { label: '+5', delta: 5 },
      ],
      description: 'General patient accommodation',
    },
    {
      title: 'ICU Resuscitation Beds',
      type: 'ICU Beds',
      value: res.icuBeds,
      capacity: res.totalIcuBeds,
      icon: HeartPulse,
      iconColor: 'text-rose-600',
      iconBackground: 'bg-rose-50',
      quickActions: [
        { label: '-2', delta: -2 },
        { label: '-1', delta: -1 },
        { label: '+1', delta: 1 },
        { label: '+2', delta: 2 },
      ],
      description: 'Critical care bed availability',
    },
    {
      title: 'Mechanical Ventilators',
      type: 'Ventilators',
      value: res.ventilators,
      capacity: res.totalVentilators,
      icon: Activity,
      iconColor: 'text-teal-600',
      iconBackground: 'bg-teal-50',
      quickActions: [
        { label: '-2', delta: -2 },
        { label: '-1', delta: -1 },
        { label: '+1', delta: 1 },
        { label: '+2', delta: 2 },
      ],
      description: 'Respiratory support equipment',
    },
    {
      title: 'Available Ambulances',
      type: 'Ambulances',
      value: res.ambulances,
      capacity: res.totalAmbulances,
      icon: Navigation,
      iconColor: 'text-amber-600',
      iconBackground: 'bg-amber-50',
      quickActions: [
        { label: '-1 Dispatch', delta: -1 },
        { label: '+1 Returned', delta: 1 },
      ],
      description: 'Ambulances currently available',
    },
    {
      title: 'Oxygen Jumbo Cylinders',
      type: 'Oxygen Cylinders',
      value: res.oxygenCylinders,
      capacity: res.totalOxygenCylinders,
      icon: Wind,
      iconColor: 'text-indigo-600',
      iconBackground: 'bg-indigo-50',
      quickActions: [
        { label: '-10', delta: -10 },
        { label: '+10', delta: 10 },
      ],
      description: 'Oxygen cylinder stock levels',
    },
  ];

  const totalResources = resourceCards.reduce(
    (sum, item) => sum + Math.max(0, item.value),
    0
  );

  const totalCapacity = resourceCards.reduce(
    (sum, item) => sum + Math.max(0, item.capacity),
    0
  );

  const totalAvailability = safePercentage(
    totalResources,
    totalCapacity
  );

  return (
    <div className="min-w-0 space-y-6 bg-slate-50/70 pb-6 font-sans text-slate-800">
      <p className="mx-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:mx-6" role="note">
        Resource values and adjustments here are frontend demo state only; no backend resource persistence API exists yet.
      </p>

      {/* Page header */}
      <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Audit interceptor active
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live resource management
                </span>
              </div>

              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Resource Inventory
              </h1>

              <p className="mt-1.5 text-sm text-slate-500">
                Monitor hospital capacity, adjust essential resources,
                and review every recorded change.
              </p>

              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <Activity className="h-3.5 w-3.5 text-emerald-600" />
                <span className="font-medium text-slate-700">
                  {hospital.name}
                </span>
                <span className="text-slate-300">/</span>
                <span>Hospital operations</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200">
                <RefreshCw className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">
                  Last resource sync
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {new Date(res.lastUpdated).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4 sm:px-7">
            <p className="text-xs font-medium text-slate-500">
              Resource categories
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {resourceCards.length}
              </span>
              <span className="text-xs text-slate-500">
                tracked categories
              </span>
            </div>
          </div>

          <div className="px-5 py-4 sm:px-7">
            <p className="text-xs font-medium text-slate-500">
              Total available units
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {totalResources.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500">
                across all categories
              </span>
            </div>
          </div>

          <div className="px-5 py-4 sm:px-7">
            <p className="text-xs font-medium text-slate-500">
              Overall availability
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-700">
                {totalAvailability}%
              </span>
              <span className="text-xs text-slate-500">
                of recorded capacity
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback */}
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${
            feedbackError
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedbackError ? (
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          )}

          <span>{feedback}</span>
        </div>
      )}

      {/* Inventory section */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Live resource availability
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Review current stock and use the quick actions to record adjustments.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-500">
            {hospital.name}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {resourceCards.map((item) => {
            const Icon = item.icon;
            const percentage = safePercentage(
              item.value,
              item.capacity
            );

            const isLow =
              item.capacity > 0 && percentage <= 20;

            return (
              <article
                key={item.type}
                className="group min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconBackground} ${item.iconColor}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-800">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-semibold ${
                      isLow
                        ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                        : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                    }`}
                  >
                    {isLow ? 'Low stock' : 'Tracked'}
                  </span>
                </div>

                <div className="mt-6 flex items-end justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-3xl font-bold tracking-tight ${
                          isLow ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {item.value.toLocaleString()}
                      </span>

                      <span className="text-xs text-slate-500">
                        available
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      Capacity: {item.capacity.toLocaleString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-lg font-bold ${
                        isLow ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {percentage}%
                    </p>
                    <p className="text-[10px] text-slate-500">
                      available
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isLow ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Quick adjustment
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Recorded in audit
                    </span>
                  </div>

                  <div
                    className={`grid gap-2 ${
                      item.quickActions.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-4'
                    }`}
                  >
                    {item.quickActions.map((action) => (
                      <button
                        key={`${item.type}-${action.label}`}
                        type="button"
                        onClick={() =>
                          handleQuickDelta(item.type, action.delta)
                        }
                        aria-label={`${action.delta > 0 ? 'Increase' : 'Decrease'} ${item.title} by ${Math.abs(action.delta)}`}
                        className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Formal mutation form */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-7">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Save className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-bold text-slate-900">
              Record resource adjustment
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Submit a formal change with an officer signature and an audit justification.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleUpdate}
          className="space-y-5 p-5 sm:p-7"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label
                htmlFor="resource-category"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Resource Category
              </label>

              <select
                id="resource-category"
                value={selectedResourceType}
                onChange={(e) =>
                  setSelectedResourceType(
                    e.target.value as ResourceType
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="General Beds">General Beds</option>
                <option value="ICU Beds">ICU Beds</option>
                <option value="Ventilators">Ventilators</option>
                <option value="Ambulances">Ambulances</option>
                <option value="Oxygen Cylinders">Oxygen Cylinders</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="resource-delta"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Delta (+ or −)
              </label>

              <input
                id="resource-delta"
                type="number"
                step="1"
                required
                value={deltaValue}
                onChange={(e) =>
                  setDeltaValue(
                    e.target.value === ''
                      ? 0
                      : Number(e.target.value)
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />

              <p className="mt-1.5 text-[11px] text-slate-400">
                Use a negative value to decrease stock.
              </p>
            </div>

            <div>
              <label
                htmlFor="resource-actor"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Actor / Officer Signature
              </label>

              <input
                id="resource-actor"
                type="text"
                required
                value={actorName}
                onChange={(e) => setActorName(e.target.value)}
                placeholder="Enter officer name"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label
                htmlFor="resource-reason"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Audit Justification Reason
              </label>

              <input
                id="resource-reason"
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain why the adjustment is needed"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Audit trail enabled
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  The adjustment is submitted through your existing resource update handler.
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
            >
              <Save className="h-4 w-4" />
              Commit to audit trail
            </button>
          </div>
        </form>
      </section>

      {/* Audit history */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <History className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                Resource audit history
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Recorded changes for {hospital.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:self-center">
            <History className="h-3.5 w-3.5" />
            {hospitalAudits.length} records
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Audit ID
                </th>
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Resource
                </th>
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Previous → New
                </th>
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Delta
                </th>
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Actor
                </th>
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Justification
                </th>
                <th className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Timestamp
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {hospitalAudits.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center"
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <History className="h-6 w-6" />
                    </div>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      No audit records yet
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Resource changes will appear here when recorded.
                    </p>
                  </td>
                </tr>
              ) : (
                hospitalAudits.map((aud) => (
                  <tr
                    key={aud.id}
                    className="transition-colors hover:bg-emerald-50/40"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-500">
                      {aud.id}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="font-semibold text-slate-800">
                        {aud.resourceType}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {aud.previousValue}
                      <span className="mx-2 text-slate-300">→</span>
                      <span className="font-bold text-slate-900">
                        {aud.newValue}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                          aud.delta > 0
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : aud.delta < 0
                            ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                            : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                        }`}
                      >
                        {aud.delta > 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : aud.delta < 0 ? (
                          <TrendingDown className="h-3 w-3" />
                        ) : null}

                        {aud.delta > 0 ? `+${aud.delta}` : aud.delta}
                      </span>
                    </td>

                    <td className="max-w-[180px] px-5 py-4 text-slate-700">
                      <span
                        className="block truncate"
                        title={aud.actor}
                      >
                        {aud.actor}
                      </span>
                    </td>

                    <td
                      className="max-w-[260px] px-5 py-4 text-slate-500"
                      title={aud.reason}
                    >
                      <span className="block truncate">
                        {aud.reason}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {new Date(aud.timestamp).toLocaleTimeString(
                          [],
                          {
                            hour: '2-digit',
                            minute: '2-digit',
                          }
                        )}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {hospitalAudits.length > 0 && (
          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-7">
            <span>
              Showing {hospitalAudits.length} recorded audit{' '}
              {hospitalAudits.length === 1 ? 'entry' : 'entries'}.
            </span>

            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Audit history
            </span>
          </div>
        )}
      </section>
    </div>
  );
};
import React from 'react';
import { useApp } from '../../context/AppContext';
import { InteractiveMap } from '../../components/InteractiveMap';

import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bed,
  Bot,
  Building2,
  CheckCircle2,
  Clock,
  HeartPulse,
  Hospital,
  MapPin,
  Navigation,
  Package,
  Radio,
  ShieldAlert,
  Siren,
  Stethoscope,
  Users,
  Wind,
  Zap,
} from 'lucide-react';

type AdminSection =
  | 'network'
  | 'resources'
  | 'patients'
  | 'emergencies'
  | 'ai';

interface AdminOperationsProps {
  section?: AdminSection;
}

export const AdminOperations: React.FC<AdminOperationsProps> = ({ section = 'network' }) => {
  const {
    hospitals,
    resources,
    predictions,
    activeEvent,
    emergencies,
    appointments,
    patientTriageSessions,
    navigate,
    setSelectedHospitalId,
  } = useApp();

  const triageList = patientTriageSessions || [];

  const totalBeds = Object.values(resources).reduce(
    (acc, r) => acc + r.totalGeneralBeds,
    0
  );

  const freeBeds = Object.values(resources).reduce(
    (acc, r) => acc + r.generalBeds,
    0
  );

  const totalICUs = Object.values(resources).reduce(
    (acc, r) => acc + r.totalIcuBeds,
    0
  );

  const freeICUs = Object.values(resources).reduce(
    (acc, r) => acc + r.icuBeds,
    0
  );

  const totalVents = Object.values(resources).reduce(
    (acc, r) => acc + r.totalVentilators,
    0
  );

  const freeVents = Object.values(resources).reduce(
    (acc, r) => acc + r.ventilators,
    0
  );

  const totalAmbulances = Object.values(resources).reduce(
    (acc, r) => acc + r.totalAmbulances,
    0
  );

  const freeAmbulances = Object.values(resources).reduce(
    (acc, r) => acc + r.ambulances,
    0
  );

  const activeEmergencies = emergencies.filter(
    (e) => e.status !== 'RESOLVED'
  );

  const activeAmbulances = emergencies.filter(
    (e) =>
      e.status === 'IN_TRANSIT' ||
      e.status === 'DISPATCHED'
  );

  const criticalTriage = triageList.filter(
    (s) => s.urgencyLevel === 'CRITICAL'
  ).length;

  const highTriage = triageList.filter(
    (s) => s.urgencyLevel === 'HIGH'
  ).length;

  const moderateTriage = triageList.filter(
    (s) => s.urgencyLevel === 'MODERATE'
  ).length;

  const mildTriage = triageList.filter(
    (s) => s.urgencyLevel === 'MILD'
  ).length;

  const categoryCounts = triageList.reduce(
    (acc, item) => {
      acc[item.symptomCategory] =
        (acc[item.symptomCategory] || 0) + 1;

      return acc;
    },
    {} as Record<string, number>
  );

  const sectionDetails: Record<
    AdminSection,
    {
      title: string;
      description: string;
      icon: React.ReactNode;
    }
  > = {
    network: {
      title: 'Healthcare Network',
      description:
        'Monitor hospitals, capacity and live regional healthcare infrastructure.',
      icon: <Building2 className="w-5 h-5" />,
    },
    resources: {
      title: 'Resource Intelligence',
      description:
        'Monitor beds, ICU units, ventilators and ambulance availability across the network.',
      icon: <Package className="w-5 h-5" />,
    },
    patients: {
      title: 'Patient Intelligence',
      description:
        'Monitor patient activity and AI-assisted triage signals across the network.',
      icon: <Users className="w-5 h-5" />,
    },
    emergencies: {
      title: 'Emergency Command Center',
      description:
        'Monitor active emergency requests and ambulance dispatch activity.',
      icon: <Siren className="w-5 h-5" />,
    },
    ai: {
      title: 'AI Healthcare Intelligence',
      description:
        'Review demand predictions, resource risk and patient intelligence.',
      icon: <Bot className="w-5 h-5" />,
    },
  };

  const details = sectionDetails[section];

  return (
    <div className="space-y-6 bg-slate-50 min-h-screen -mx-4 sm:-mx-6 -my-6 px-4 sm:px-6 py-6">

      {/* Header */}
      <div className="bg-white border border-emerald-100 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">

          <div className="flex items-start gap-4">
            <button
              onClick={() => navigate('admin/dashboard')}
              className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 flex items-center justify-center text-slate-500 hover:text-emerald-600 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 text-emerald-600 text-xs font-semibold mb-1">
                {details.icon}
                <span>AEGISHEALTH INTELLIGENCE</span>
              </div>

              <h1 className="text-2xl font-bold text-slate-900">
                {details.title}
              </h1>

              <p className="text-sm text-slate-500 mt-1">
                {details.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Network Connected
            </span>
          </div>
        </div>
      </div>

      {/* NETWORK */}
      {section === 'network' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

            <MetricCard
              icon={<Building2 />}
              title="Hospitals"
              value={hospitals.length}
              subtitle="Network facilities"
            />

            <MetricCard
              icon={<Bed />}
              title="Available Beds"
              value={freeBeds}
              subtitle={`of ${totalBeds} total beds`}
            />

            <MetricCard
              icon={<HeartPulse />}
              title="Available ICU"
              value={freeICUs}
              subtitle={`of ${totalICUs} ICU beds`}
            />

            <MetricCard
              icon={<Hospital />}
              title="Network Status"
              value="ONLINE"
              subtitle="All systems connected"
            />

          </div>

          <WhiteCard
            title="Hospital Network Map"
            subtitle="Live regional hospital locations and healthcare infrastructure"
            icon={<MapPin className="w-5 h-5 text-emerald-600" />}
          >
            <InteractiveMap
              hospitals={hospitals}
              patientCoords={{ lat: 13.0827, lng: 80.2707 }}
              activeEvent={activeEvent}
              emergencies={emergencies}
              predictions={predictions}
              onSelectHospital={(hospital) => {
                setSelectedHospitalId(hospital.id);
                navigate('hospital/analysis');
              }}
              heightClass="h-[430px]"
            />
          </WhiteCard>

          <WhiteCard
            title="Hospital Network Status"
            subtitle="Select a hospital to open its operational dashboard"
            icon={<Building2 className="w-5 h-5 text-emerald-600" />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

              {hospitals.map((hospital) => {
                const resource = resources[hospital.id];

                const prediction = predictions.find(
                  (p) => p.hospitalId === hospital.id
                );

                return (
                  <div
                    key={hospital.id}
                    className="border border-slate-200 rounded-xl p-4 hover:border-emerald-300 hover:shadow-md transition bg-white"
                  >
                    <div className="flex items-start justify-between gap-3">

                      <div>
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                          {hospital.hospitalCode}
                        </span>

                        <h3 className="font-bold text-slate-900 mt-2">
                          {hospital.name}
                        </h3>

                        <p className="text-xs text-slate-500 mt-1">
                          {hospital.tier}
                        </p>
                      </div>

                      <StatusBadge
                        status={
                          prediction?.riskLevel === 'EXTREME'
                            ? 'Critical'
                            : prediction?.riskLevel === 'HIGH'
                            ? 'Warning'
                            : 'Operational'
                        }
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-4">

                      <MiniStat
                        label="Beds"
                        value={resource ? `${resource.generalBeds}/${resource.totalGeneralBeds}` : '—'}
                      />

                      <MiniStat
                        label="ICU"
                        value={resource ? `${resource.icuBeds}/${resource.totalIcuBeds}` : '—'}
                      />

                      <MiniStat
                        label="Amb."
                        value={resource ? `${resource.ambulances}/${resource.totalAmbulances}` : '—'}
                      />

                    </div>

                    <div className="flex gap-2 mt-4">

                      <button
                        onClick={() => {
                          setSelectedHospitalId(hospital.id);
                          navigate('hospital/dashboard');
                        }}
                        className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                      >
                        Open Dashboard
                      </button>

                      <button
                        onClick={() => {
                          setSelectedHospitalId(hospital.id);
                          navigate('hospital/analysis');
                        }}
                        className="flex-1 py-2 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold transition"
                      >
                        Analysis
                      </button>

                    </div>
                  </div>
                );
              })}

            </div>
          </WhiteCard>
        </>
      )}

      {/* RESOURCES */}
      {section === 'resources' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

            <MetricCard
              icon={<Bed />}
              title="General Beds"
              value={freeBeds}
              subtitle={`${totalBeds} total capacity`}
            />

            <MetricCard
              icon={<HeartPulse />}
              title="ICU Beds"
              value={freeICUs}
              subtitle={`${totalICUs} total capacity`}
            />

            <MetricCard
              icon={<Activity />}
              title="Ventilators"
              value={freeVents}
              subtitle={`${totalVents} total units`}
            />

            <MetricCard
              icon={<Navigation />}
              title="Ambulances"
              value={freeAmbulances}
              subtitle={`${totalAmbulances} total fleet`}
            />

          </div>

          <WhiteCard
            title="Network Resource Distribution"
            subtitle="Current resource availability by hospital"
            icon={<Package className="w-5 h-5 text-emerald-600" />}
          >
            <div className="overflow-x-auto">

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left">
                    <th className="py-3 px-3 text-xs font-semibold text-slate-500">
                      Hospital
                    </th>
                    <th className="py-3 px-3 text-xs font-semibold text-slate-500">
                      Beds
                    </th>
                    <th className="py-3 px-3 text-xs font-semibold text-slate-500">
                      ICU
                    </th>
                    <th className="py-3 px-3 text-xs font-semibold text-slate-500">
                      Ventilators
                    </th>
                    <th className="py-3 px-3 text-xs font-semibold text-slate-500">
                      Ambulances
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {hospitals.map((hospital) => {
                    const resource = resources[hospital.id];

                    return (
                      <tr
                        key={hospital.id}
                        className="border-b border-slate-100 hover:bg-emerald-50/40"
                      >
                        <td className="py-4 px-3 font-semibold text-slate-800">
                          {hospital.name}
                        </td>

                        <td className="py-4 px-3">
                          {resource ? (
                            <ResourceValue
                              available={resource.generalBeds}
                              total={resource.totalGeneralBeds}
                            />
                          ) : '—'}
                        </td>

                        <td className="py-4 px-3">
                          {resource ? (
                            <ResourceValue
                              available={resource.icuBeds}
                              total={resource.totalIcuBeds}
                            />
                          ) : '—'}
                        </td>

                        <td className="py-4 px-3">
                          {resource ? (
                            <ResourceValue
                              available={resource.ventilators}
                              total={resource.totalVentilators}
                            />
                          ) : '—'}
                        </td>

                        <td className="py-4 px-3">
                          {resource ? (
                            <ResourceValue
                              available={resource.ambulances}
                              total={resource.totalAmbulances}
                            />
                          ) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

            </div>
          </WhiteCard>
        </>
      )}

      {/* PATIENTS */}
      {section === 'patients' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

            <MetricCard
              icon={<Users />}
              title="Triage Sessions"
              value={triageList.length}
              subtitle="AI assessments"
            />

            <MetricCard
              icon={<ShieldAlert />}
              title="Critical"
              value={criticalTriage}
              subtitle="Immediate attention"
              danger
            />

            <MetricCard
              icon={<AlertTriangle />}
              title="High Priority"
              value={highTriage}
              subtitle="Priority care"
              warning
            />

            <MetricCard
              icon={<CheckCircle2 />}
              title="Routine"
              value={mildTriage + moderateTriage}
              subtitle="Moderate + mild"
            />

          </div>

          <WhiteCard
            title="AI Patient Triage Intelligence"
            subtitle="Patient symptom categories and urgency levels"
            icon={<Bot className="w-5 h-5 text-emerald-600" />}
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">

              <TriageCard
                title="Critical"
                value={criticalTriage}
                description="Immediate attention"
                type="critical"
              />

              <TriageCard
                title="High"
                value={highTriage}
                description="Priority care"
                type="high"
              />

              <TriageCard
                title="Moderate"
                value={moderateTriage}
                description="OPD directed"
                type="moderate"
              />

              <TriageCard
                title="Mild"
                value={mildTriage}
                description="Routine / home care"
                type="mild"
              />

            </div>

            <div className="border-t border-slate-100 pt-5">

              <h3 className="text-sm font-semibold text-slate-800 mb-3">
                Symptom Category Classification
              </h3>

              <div className="flex flex-wrap gap-2">

                {[
                  'Respiratory',
                  'Infectious',
                  'Cardiac',
                  'Trauma',
                  'Gastrointestinal',
                  'General',
                ].map((category) => (
                  <div
                    key={category}
                    className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs font-medium"
                  >
                    {category}
                    <span className="ml-2 font-bold">
                      {categoryCounts[category] || 0}
                    </span>
                  </div>
                ))}

              </div>

            </div>
          </WhiteCard>

          <WhiteCard
            title="Recent Patient Triage"
            subtitle="Latest AI-assisted patient assessments"
            icon={<Clock className="w-5 h-5 text-emerald-600" />}
          >
            {triageList.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                No patient triage records available.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">

                {triageList.slice(0, 10).map((record) => (
                  <div
                    key={record.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {record.patientName}
                        </span>

                        <span className="text-[10px] text-slate-400 font-mono">
                          {record.patientId}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 mt-1">
                        {record.symptomCategory} •{' '}
                        {record.suggestedHospitalName}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">

                      <StatusBadge
                        status={record.urgencyLevel}
                      />

                      <span className="text-xs text-slate-400">
                        {new Date(record.timestamp).toLocaleTimeString(
                          [],
                          {
                            hour: '2-digit',
                            minute: '2-digit',
                          }
                        )}
                      </span>

                    </div>

                  </div>
                ))}

              </div>
            )}
          </WhiteCard>
        </>
      )}

      {/* EMERGENCIES */}
      {section === 'emergencies' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

            <MetricCard
              icon={<Siren />}
              title="Active Emergencies"
              value={activeEmergencies.length}
              subtitle="Currently active"
              danger
            />

            <MetricCard
              icon={<Navigation />}
              title="Ambulances"
              value={activeAmbulances.length}
              subtitle="Currently dispatched"
            />

            <MetricCard
              icon={<AlertCircle />}
              title="Critical Cases"
              value={
                activeEmergencies.filter(
                  (e) =>
                    String(e.severity).toUpperCase() ===
                    'CRITICAL'
                ).length
              }
              subtitle="Critical severity"
              danger
            />

            <MetricCard
              icon={<Radio />}
              title="Response Network"
              value="LIVE"
              subtitle="Emergency monitoring"
            />

          </div>

          <WhiteCard
            title="Live Emergency Requests"
            subtitle="Current emergency activity across the hospital network"
            icon={<Siren className="w-5 h-5 text-red-600" />}
          >
            {activeEmergencies.length === 0 ? (
              <div className="py-14 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                <p className="font-semibold text-slate-700">
                  No active emergencies
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Emergency network is currently stable.
                </p>
              </div>
            ) : (
              <div className="space-y-3">

                {activeEmergencies.map((emergency) => (
                  <div
                    key={emergency.id}
                    className="border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-red-200 transition"
                  >

                    <div className="flex items-start gap-3">

                      <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                        <Siren className="w-5 h-5" />
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">
                            Emergency #{emergency.id}
                          </span>

                          <StatusBadge
                            status={String(emergency.severity)}
                          />
                        </div>

                        <p className="text-xs text-slate-500 mt-1">
                          Status: {emergency.status}
                        </p>
                      </div>

                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Navigation className="w-4 h-4 text-emerald-600" />
                      Emergency response network active
                    </div>

                  </div>
                ))}

              </div>
            )}
          </WhiteCard>

          <WhiteCard
            title="Emergency Map"
            subtitle="Live emergency and hospital network locations"
            icon={<MapPin className="w-5 h-5 text-red-600" />}
          >
            <InteractiveMap
              hospitals={hospitals}
              patientCoords={{ lat: 13.0827, lng: 80.2707 }}
              activeEvent={activeEvent}
              emergencies={emergencies}
              predictions={predictions}
              onSelectHospital={(hospital) => {
                setSelectedHospitalId(hospital.id);
                navigate('hospital/analysis');
              }}
              heightClass="h-[430px]"
            />
          </WhiteCard>
        </>
      )}

      {/* AI ANALYTICS */}
      {section === 'ai' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            <MetricCard
              icon={<Bot />}
              title="AI Triage Sessions"
              value={triageList.length}
              subtitle="Patient assessments"
            />

            <MetricCard
              icon={<Zap />}
              title="Predicted Risks"
              value={predictions.length}
              subtitle="Hospital predictions"
            />

            <MetricCard
              icon={<Wind />}
              title="Event Intelligence"
              value={activeEvent ? 'ACTIVE' : 'NORMAL'}
              subtitle={
                activeEvent
                  ? activeEvent.title
                  : 'No active crisis event'
              }
            />

          </div>

          <WhiteCard
            title="Hospital AI Risk Predictions"
            subtitle="Current demand and resource risk signals"
            icon={<Bot className="w-5 h-5 text-emerald-600" />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

              {hospitals.map((hospital) => {
                const prediction = predictions.find(
                  (p) => p.hospitalId === hospital.id
                );

                return (
                  <div
                    key={hospital.id}
                    className="border border-slate-200 rounded-xl p-4 bg-white"
                  >

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {hospital.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {hospital.hospitalCode}
                        </p>
                      </div>

                      <StatusBadge
                        status={
                          prediction?.riskLevel ||
                          'NORMAL'
                        }
                      />
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">

                      <div className="bg-emerald-50 rounded-lg p-3">
                        <p className="text-[10px] text-emerald-700">
                          Demand Surge
                        </p>
                        <p className="text-xl font-bold text-emerald-800 mt-1">
                          {prediction?.demandSurgeFactor ?? '—'}
                          {prediction ? 'x' : ''}
                        </p>
                      </div>

                      <div className="bg-slate-50 rounded-lg p-3">
                        <p className="text-[10px] text-slate-500">
                          Risk Level
                        </p>
                        <p className="text-sm font-bold text-slate-800 mt-2">
                          {prediction?.riskLevel || 'No prediction'}
                        </p>
                      </div>

                    </div>

                  </div>
                );
              })}

            </div>
          </WhiteCard>

          {activeEvent && (
            <WhiteCard
              title="Active Event Intelligence"
              subtitle="Event-conditioned healthcare risk information"
              icon={<AlertTriangle className="w-5 h-5 text-amber-600" />}
            >
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-5">

                <div className="flex items-start gap-3">

                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5" />
                  </div>

                  <div>
                    <h3 className="font-bold text-amber-900">
                      {activeEvent.title}
                    </h3>

                    <p className="text-sm text-amber-800 mt-1">
                      {activeEvent.summary}
                    </p>

                    <div className="flex flex-wrap gap-3 mt-4 text-xs">
                      <span className="px-3 py-1.5 rounded-lg bg-white border border-amber-200">
                        Severity: {activeEvent.severity}
                      </span>

                      <span className="px-3 py-1.5 rounded-lg bg-white border border-amber-200">
                        Radius:{' '}
                        {activeEvent.blastRadiusKm ||
                          activeEvent.radiusKm ||
                          35}{' '}
                        km
                      </span>
                    </div>
                  </div>

                </div>

              </div>
            </WhiteCard>
          )}

          <WhiteCard
            title="AI Patient Signal Summary"
            subtitle="Signals generated from patient triage"
            icon={<Stethoscope className="w-5 h-5 text-emerald-600" />}
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">

              {[
                'Respiratory',
                'Infectious',
                'Cardiac',
                'Trauma',
                'Gastrointestinal',
                'General',
              ].map((category) => (
                <div
                  key={category}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <p className="text-xs text-slate-500">
                    {category}
                  </p>

                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {categoryCounts[category] || 0}
                  </p>

                  <p className="text-[10px] text-slate-400 mt-1">
                    triage signals
                  </p>
                </div>
              ))}

            </div>
          </WhiteCard>
        </>
      )}
    </div>
  );
};

/* =========================================================
   REUSABLE UI
========================================================= */

const MetricCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  value: string | number;
  subtitle: string;
  danger?: boolean;
  warning?: boolean;
}> = ({
  icon,
  title,
  value,
  subtitle,
  danger,
  warning,
}) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition">

    <div className="flex items-center justify-between">

      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
          danger
            ? 'bg-red-50 text-red-600'
            : warning
            ? 'bg-amber-50 text-amber-600'
            : 'bg-emerald-50 text-emerald-600'
        }`}
      >
        {icon}
      </div>

      <Activity
        className={`w-4 h-4 ${
          danger
            ? 'text-red-400'
            : warning
            ? 'text-amber-400'
            : 'text-emerald-400'
        }`}
      />

    </div>

    <p className="text-xs font-medium text-slate-500 mt-4">
      {title}
    </p>

    <p className="text-2xl font-bold text-slate-900 mt-1">
      {value}
    </p>

    <p className="text-[11px] text-slate-400 mt-1">
      {subtitle}
    </p>

  </div>
);

const WhiteCard: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}> = ({
  title,
  subtitle,
  icon,
  children,
}) => (
  <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm">

    <div className="flex items-start gap-3 mb-5">

      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
        {icon}
      </div>

      <div>
        <h2 className="font-bold text-slate-900">
          {title}
        </h2>

        <p className="text-xs text-slate-500 mt-1">
          {subtitle}
        </p>
      </div>

    </div>

    {children}

  </section>
);

const MiniStat: React.FC<{
  label: string;
  value: string;
}> = ({ label, value }) => (
  <div className="bg-slate-50 rounded-lg p-2.5">
    <p className="text-[10px] text-slate-400">
      {label}
    </p>

    <p className="text-xs font-bold text-slate-700 mt-1">
      {value}
    </p>
  </div>
);

const ResourceValue: React.FC<{
  available: number;
  total: number;
}> = ({ available, total }) => {

  const percentage =
    total > 0
      ? Math.round((available / total) * 100)
      : 0;

  return (
    <div className="min-w-[120px]">

      <div className="flex justify-between text-xs mb-1">
        <span className="font-semibold text-slate-700">
          {available}/{total}
        </span>

        <span className="text-slate-400">
          {percentage}%
        </span>
      </div>

      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${
            percentage <= 20
              ? 'bg-red-500'
              : percentage <= 40
              ? 'bg-amber-500'
              : 'bg-emerald-500'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

    </div>
  );
};

const StatusBadge: React.FC<{
  status: string;
}> = ({ status }) => {

  const normalized = status.toUpperCase();

  const isDanger =
    normalized.includes('CRITICAL') ||
    normalized.includes('EXTREME') ||
    normalized.includes('EMERGENCY');

  const isWarning =
    normalized.includes('HIGH') ||
    normalized.includes('WARNING');

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
        isDanger
          ? 'bg-red-50 text-red-700 border border-red-200'
          : isWarning
          ? 'bg-amber-50 text-amber-700 border border-amber-200'
          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
      }`}
    >
      {status}
    </span>
  );
};

const TriageCard: React.FC<{
  title: string;
  value: number;
  description: string;
  type: 'critical' | 'high' | 'moderate' | 'mild';
}> = ({
  title,
  value,
  description,
  type,
}) => {

  const styles = {
    critical: 'bg-red-50 border-red-100 text-red-700',
    high: 'bg-amber-50 border-amber-100 text-amber-700',
    moderate: 'bg-blue-50 border-blue-100 text-blue-700',
    mild: 'bg-emerald-50 border-emerald-100 text-emerald-700',
  };

  return (
    <div
      className={`border rounded-xl p-4 ${styles[type]}`}
    >
      <p className="text-xs font-semibold">
        {title}
      </p>

      <p className="text-3xl font-bold mt-2">
        {value}
      </p>

      <p className="text-[10px] mt-1 opacity-70">
        {description}
      </p>
    </div>
  );
};
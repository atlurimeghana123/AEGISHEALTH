import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Activity,
  AlertOctagon,
  Building2,
  Calendar,
  CheckCircle2,
  Cpu,
  Droplets,
  HeartPulse,
  Info,
  Layers,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  Sliders,
  TrendingUp,
  Users,
  Wind,
  Zap,
} from 'lucide-react';

export const HospitalAnalysis: React.FC = () => {
  const {
    hospitals,
    selectedHospitalId,
    setSelectedHospitalId,
    resources,
    predictions,
    activeEvent,
    doctors,
    snapshots,
  } = useApp();

  const hospital = hospitals.find((h) => h.id === selectedHospitalId) || hospitals[0];
  if (!hospital) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Hospital analytics are unavailable until the hospital list loads.</p>;
  }
  const res = resources[hospital.id];
  if (!res) {
    return <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Capacity data is unavailable for this hospital. No other hospital&apos;s resource data is used.</p>;
  }
  const pred = predictions.find((p) => p.hospitalId === hospital.id);
  const hospitalDoctors = doctors.filter((d) => d.hospitalId === hospital.id);

  // Dynamic simulation slider for stress testing
  const [surgeModifier, setSurgeModifier] = useState<number>(0); // e.g. -20% to +50%

  const effectiveSurge = Math.max(
    1.0,
    Math.round(((pred?.demandSurgeFactor || 1.5) * (1 + surgeModifier / 100)) * 100) / 100
  );

  // 1. 24-Hour Demand Forecast Data
  const forecastData = [
    { time: '00:00', baseline: 12, predictedDemand: Math.round(12 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: res.generalBeds },
    { time: '04:00', baseline: 14, predictedDemand: Math.round(18 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: Math.max(0, res.generalBeds - 4) },
    { time: '08:00', baseline: 25, predictedDemand: Math.round(36 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: Math.max(0, res.generalBeds - 10) },
    { time: '12:00', baseline: 30, predictedDemand: Math.round(48 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: Math.max(0, res.generalBeds - 18) },
    { time: '16:00', baseline: 38, predictedDemand: Math.round(62 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: Math.max(0, res.generalBeds - 25) },
    { time: '20:00', baseline: 42, predictedDemand: Math.round(75 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: Math.max(0, res.generalBeds - 32) },
    { time: '23:59', baseline: 35, predictedDemand: Math.round(58 * effectiveSurge), totalCapacity: res.totalGeneralBeds, availableBeds: Math.max(0, res.generalBeds - 28) },
  ];

  // 2. Doctor Roster Workload Data (10 Doctors)
  const doctorWorkloadData = hospitalDoctors.map((doc) => ({
    name: doc.name.replace('Dr. ', ''),
    specialty: doc.specialization.split(' ')[0],
    currentPatients: doc.currentPatientCount,
    maxCapacity: doc.maxPatientsPerShift,
  }));

  // 3. Resource Stress Radar Data
  const icuStrain = Math.min(100, Math.round(((res.totalIcuBeds - res.icuBeds) / res.totalIcuBeds) * 100 * (effectiveSurge / 1.5)));
  const ventStrain = Math.min(100, Math.round(((res.totalVentilators - res.ventilators) / res.totalVentilators) * 100 * (effectiveSurge / 1.4)));
  const genBedStrain = Math.min(100, Math.round(((res.totalGeneralBeds - res.generalBeds) / res.totalGeneralBeds) * 100));
  const o2Depletion = Math.min(100, Math.round(((res.totalOxygenCylinders - res.oxygenCylinders) / res.totalOxygenCylinders) * 100));
  const ambDispatched = Math.min(100, Math.round(((res.totalAmbulances - res.ambulances) / res.totalAmbulances) * 100));

  const radarData = [
    { subject: 'ICU Resuscitation', value: icuStrain, fullMark: 100 },
    { subject: 'Ventilators', value: ventStrain, fullMark: 100 },
    { subject: 'General Bed Strain', value: genBedStrain, fullMark: 100 },
    { subject: 'Oxygen Velocity', value: o2Depletion, fullMark: 100 },
    { subject: 'Ambulance Outflow', value: ambDispatched, fullMark: 100 },
    { subject: 'Doctor Load', value: 78, fullMark: 100 },
  ];

  // 4. Triage Stream Allocation Breakdown
  const triageData = [
    { name: 'Urgent Trauma Admissions', value: Math.round(28 * effectiveSurge), color: '#ef4444' },
    { name: 'Routine / Confirmed', value: 34, color: '#0ea5e9' },
    { name: 'Auto-Deferred (Crisis Protocol)', value: Math.round(22 * effectiveSurge), color: '#f59e0b' },
    { name: 'Diverted to Perimeter Care', value: Math.round(14 * effectiveSurge), color: '#8b5cf6' },
  ];

  // 5. Blood Bank Inventory Breakdown
  const bloodData = Object.entries(res.bloodUnits).map(([group, units]) => ({
    group,
    units,
    status: units < 10 ? 'LOW' : 'ADEQUATE',
  }));

  return (
    <div className="space-y-6 font-sans">
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="note">
        This analytics view uses frontend demo resource, doctor, and forecast data; it is not a live operational report.
      </p>
      {/* Top Analysis Header & Hospital Selector Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800">
              HOSPITAL ANALYTICS MODULE
            </span>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5" /> Random Forest Ensemble Active
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Hospital Surge & Resource Intelligence: {hospital.name}
          </h1>
          <p className="text-xs text-slate-400">
            Demo capacity forecasting and scenario stress testing. Live operational capacity is unknown.
          </p>
        </div>

        {/* Switcher Pill Bar for Quick Hospital Comparison */}
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 overflow-x-auto max-w-full">
          {hospitals
            .filter((h) => h.status === 'APPROVED')
            .map((hosp) => (
              <button
                key={hosp.id}
                onClick={() => setSelectedHospitalId(hosp.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  selectedHospitalId === hosp.id
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-850'
                }`}
              >
                {hosp.name.split(' ')[0]}
              </button>
            ))}
        </div>
      </div>

      {/* Real-time Crisis Impact & Stress-Testing Slider */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                Interactive Crisis Surge Stress-Tester
              </h2>
              <p className="text-xs text-slate-400">
                Simulate weather intensification or mass casualty wave to stress-test capacity limits
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-slate-400">
              AI Base Surge: <strong className="text-white">{pred?.demandSurgeFactor}x</strong>
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-sky-400 font-bold">
              Calibrated Surge: {effectiveSurge}x ({surgeModifier >= 0 ? `+${surgeModifier}%` : `${surgeModifier}%`})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 pt-1">
          <span className="text-xs font-mono text-slate-400 shrink-0">-20% (Lull)</span>
          <input
            type="range"
            min="-20"
            max="60"
            step="5"
            value={surgeModifier}
            onChange={(e) => setSurgeModifier(Number(e.target.value))}
            className="w-full accent-sky-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
          />
          <span className="text-xs font-mono text-rose-400 shrink-0">+60% (Category 5 Surge)</span>
        </div>
      </div>

      {/* Grid: 24-Hour Demand Forecast & Resource Stress Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Forecast Area Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                24-Hour Projected Surge Demand vs Free Bed Supply
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Threshold: {res.totalGeneralBeds} Max Beds
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="surgeDemandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="availBedsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" textAnchor="end" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="predictedDemand"
                  name="Event Surge Demand (Inflow)"
                  stroke="#ef4444"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#surgeDemandGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="availableBeds"
                  name="Remaining Free General Beds"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#availBedsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between border-t border-slate-800 pt-2">
            <span>Critical Deficit Point: 16:00 - 22:00</span>
            <span className="text-amber-400">Action: Auto-deferrals activate dynamically</span>
          </div>
        </div>

        {/* Resource Stress Radar (1 Col) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                Resource Stress Radar (%)
              </h2>
            </div>
          </div>

          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <PolarRadiusAxis stroke="#475569" angle={30} domain={[0, 100]} />
                <Radar
                  name="Stress Level"
                  dataKey="value"
                  stroke="#38bdf8"
                  fill="#0284c7"
                  fillOpacity={0.5}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Grid: Doctor Specialization Workload & Triage Stream Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Doctor Roster Workload (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                Doctor Roster Load Allocation ({hospitalDoctors.length} Specialists)
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">Current Patients vs Max Capacity</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={doctorWorkloadData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" interval={0} angle={-30} textAnchor="end" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 18]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '15px' }} />
                <Bar dataKey="currentPatients" name="Active Triage Patients" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="maxCapacity" name="Max Shift Ceiling" fill="#334155" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Triage Allocation Stream (1 Col) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
                Crisis Triage Stream Distribution
              </h2>
            </div>
          </div>

          <div className="h-52 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={triageData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {triageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 text-xs border-t border-slate-800 pt-2">
            {triageData.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-300 text-[11px]">{item.name}</span>
                </div>
                <span className="font-mono font-bold text-slate-200">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Blood Bank Reserves Matrix */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Blood Component Reserve (Units on Hand)
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">Cryoprecipitate & Packed RBC</span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {bloodData.map((item) => (
            <div
              key={item.group}
              className={`p-3 rounded-xl border text-center font-mono ${
                item.units < 8
                  ? 'bg-rose-950/40 border-rose-800 text-rose-300'
                  : 'bg-slate-800/40 border-slate-700/60 text-slate-200'
              }`}
            >
              <div className="text-xs text-slate-400 font-bold">{item.group}</div>
              <div className="text-lg font-bold mt-0.5">{item.units}</div>
              <div className="text-[9px] text-slate-500 uppercase font-sans mt-0.5">
                {item.units < 8 ? 'CRITICAL' : 'OK'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

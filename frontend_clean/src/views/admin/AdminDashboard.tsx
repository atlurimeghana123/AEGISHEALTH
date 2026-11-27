import React from 'react';
import { useApp } from '../../context/AppContext';
import { InteractiveMap } from '../../components/InteractiveMap';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Bed,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  Cpu,
  HeartPulse,
  LineChart,
  Navigation,
  Play,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Wind,
  Zap,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const {
    hospitals,
    resources,
    predictions,
    activeEvent,
    emergencies,
    appointments,
    patientTriageSessions,
    approveHospital,
    openPipelineModal,
    openNotificationDrawer,
    navigate,
    setSelectedHospitalId,
  } = useApp();

  const pendingHospitals = hospitals.filter((h) => h.status === 'PENDING');

  // AI Patient Triage Telemetry Aggregations
  const triageList = patientTriageSessions || [];
  const totalTriageCount = triageList.length;
  const criticalTriageCount = triageList.filter((s) => s.urgencyLevel === 'CRITICAL').length;
  const highTriageCount = triageList.filter((s) => s.urgencyLevel === 'HIGH').length;
  const moderateTriageCount = triageList.filter((s) => s.urgencyLevel === 'MODERATE').length;
  const mildTriageCount = triageList.filter((s) => s.urgencyLevel === 'MILD').length;

  const categoriesCount = triageList.reduce((acc, curr) => {
    acc[curr.symptomCategory] = (acc[curr.symptomCategory] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Aggregate Macro KPIs across entire network
  const totalBeds = Object.values(resources).reduce((acc, r) => acc + r.totalGeneralBeds, 0);
  const freeBeds = Object.values(resources).reduce((acc, r) => acc + r.generalBeds, 0);
  const totalICUs = Object.values(resources).reduce((acc, r) => acc + r.totalIcuBeds, 0);
  const freeICUs = Object.values(resources).reduce((acc, r) => acc + r.icuBeds, 0);
  const totalVents = Object.values(resources).reduce((acc, r) => acc + r.totalVentilators, 0);
  const freeVents = Object.values(resources).reduce((acc, r) => acc + r.ventilators, 0);
  const totalAmbs = Object.values(resources).reduce((acc, r) => acc + r.totalAmbulances, 0);
  const freeAmbs = Object.values(resources).reduce((acc, r) => acc + r.ambulances, 0);

  const activeAmbulances = emergencies.filter(
    (e) => e.status === 'IN_TRANSIT' || e.status === 'DISPATCHED'
  );
  const deferredAppointments = appointments.filter((a) => a.status === 'DEFERRED');

  return (
    <div className="space-y-6 font-sans">
      {/* SuperAdmin Top Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-gradient-to-l from-rose-500/10 via-amber-500/5 to-transparent pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
                LEVEL-1 CRISIS SUPERADMIN
              </span>
              <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 animate-pulse" /> National Grid Connected
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
              Crisis Emergency Management & Grid Command
            </h1>
            <p className="text-xs text-slate-400">
              Cross-hospital surge inference, automated policy deferrals, and real-time ambulance dispatch orchestration
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={openPipelineModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Execute Crisis Pipeline</span>
            </button>
            <button
              onClick={openNotificationDrawer}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-colors"
            >
              Notifications & Outbox
            </button>
          </div>
        </div>
      </div>

      {/* Pending Facility Onboarding - SuperAdmin Approval (IF SUPERADMIN CLICK OK THEN IT IS OK) */}
      {pendingHospitals.length > 0 && (
        <div className="bg-amber-950/40 border border-amber-800/80 rounded-2xl p-5 shadow-xl space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <ShieldCheck className="w-5 h-5 text-amber-400 animate-pulse" />
              <span>Pending Hospital Onboarding Authorization ({pendingHospitals.length} Action Needed)</span>
            </div>
            <span className="text-[11px] font-mono text-amber-300/80">SuperAdmin OK Required</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingHospitals.map((hosp) => (
              <div key={hosp.id} className="bg-slate-900 border border-amber-700/50 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <span className="text-white font-bold text-sm block">{hosp.name}</span>
                  <span className="text-xs text-slate-400 block">{hosp.hospitalCode} • {hosp.tier}</span>
                </div>
                <button
                  onClick={() => approveHospital(hosp.id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md transition-all flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve (OK)</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Crisis Weather Telemetry Ribbon */}
      {activeEvent && (
        <div className="bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-900 border border-rose-800/80 rounded-2xl p-5 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl shrink-0">
                <AlertOctagon className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white uppercase font-mono tracking-wide">
                    Active Incident: {activeEvent.title}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500 text-white">
                    {activeEvent.severity}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Blast Radius: {activeEvent.blastRadiusKm || activeEvent.radiusKm || 35} km
                  </span>
                </div>
                <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                  {activeEvent.summary}
                </p>
                {(activeEvent.weatherTelemetry || activeEvent.weatherContext) && (
                  <div className="flex flex-wrap gap-4 text-xs font-mono text-slate-400 pt-1">
                    <span>
                      Wind Velocity: <strong className="text-white">
                        {activeEvent.weatherTelemetry?.windSpeedKmph ?? activeEvent.weatherContext?.windSpeedKmh ?? 95} km/h
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Gusts: <strong className="text-rose-400">
                        {activeEvent.weatherTelemetry?.gustSpeedKmph ?? 120} km/h
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Precipitation: <strong className="text-sky-400">
                        {activeEvent.weatherTelemetry?.precipitationMm ?? activeEvent.weatherContext?.precipitationMm ?? 85} mm/h
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Central Pressure: <strong className="text-white">
                        {activeEvent.weatherTelemetry?.pressureHpa ?? 980} hPa
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => navigate('admin/events')}
              className="shrink-0 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium"
            >
              Modify Scenario / Inject Crisis
            </button>
          </div>
        </div>
      )}

      {/* Network Macro KPI Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Total Beds */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Free General Beds</span>
            <Bed className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{freeBeds}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">/ {totalBeds} network capacity</div>
        </div>

        {/* Free ICUs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Free ICU Beds</span>
            <HeartPulse className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{freeICUs}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">/ {totalICUs} critical units</div>
        </div>

        {/* Free Ventilators */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Free Ventilators</span>
            <Activity className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{freeVents}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">/ {totalVents} ready units</div>
        </div>

        {/* Ambulances Free */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Ambulance Fleet</span>
            <Navigation className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{freeAmbs}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">/ {totalAmbs} total ({activeAmbulances.length} dispatched)</div>
        </div>

        {/* Deferred Appointments */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Auto-Deferred</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">{deferredAppointments.length}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">Bed capacity preserved</div>
        </div>

        {/* Participating Nodes */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Hospital Nodes</span>
            <Building2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-slate-100 font-mono">{hospitals.length}</div>
          <div className="text-[10px] text-slate-400 font-mono mt-1">Across 3 regional tiers</div>
        </div>
      </div>

      {/* Interactive Map Visualizer */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Live Regional Incident Command Map & Resource Hotspots
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Real-time ambulance tracks & facility surge rings
          </span>
        </div>

        <InteractiveMap
          hospitals={hospitals}
          patientCoords={{ lat: 13.0827, lng: 80.2707 }}
          activeEvent={activeEvent}
          emergencies={emergencies}
          predictions={predictions}
          onSelectHospital={(h) => {
            setSelectedHospitalId(h.id);
            navigate('hospital/analysis');
          }}
          heightClass="h-96"
        />
      </div>

      {/* Live Patient AI Triage & Outbreak Signal Intelligence */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 text-white shadow-lg shadow-sky-600/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-100">
                  Patient AI Triage Telemetry & Outbreak Intelligence
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/10 text-sky-400 border border-sky-500/30 font-bold">
                  Direct Live Feed
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Aggregates conversational symptom inputs from the patient chatbot to identify syndromic disease clusters before ER surges occur
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-slate-400">Total Triage Sessions:</span>
            <span className="px-2.5 py-1 rounded bg-slate-800 text-white font-bold border border-slate-700">
              {totalTriageCount} Evaluated
            </span>
          </div>
        </div>

        {/* Outbreak Early-Warning Advisory Banner */}
        {((categoriesCount['Respiratory'] || 0) + (categoriesCount['Infectious'] || 0)) >= 2 && (
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800/80 text-xs text-amber-200 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-0.5">
              <strong className="text-amber-300">Early Outbreak Signal Detected: </strong>
              <span>
                Elevated cluster of {categoriesCount['Respiratory'] || 0} Respiratory and {categoriesCount['Infectious'] || 0} Infectious cases reported via patient AI triage interfaces. Anticipate secondary admissions for flood-borne pathogens across city trauma hubs within 8-12 hours.
              </span>
            </div>
          </div>
        )}

        {/* Urgency and Category Matrices */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-rose-900/40 space-y-1">
            <span className="text-[11px] font-mono text-rose-400 uppercase block font-bold">Critical Urgency</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">{criticalTriageCount}</span>
              <span className="text-[10px] text-rose-400/80 font-mono">1-Click SOS Triggered</span>
            </div>
          </div>
          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-amber-900/40 space-y-1">
            <span className="text-[11px] font-mono text-amber-400 uppercase block font-bold">High Priority</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">{highTriageCount}</span>
              <span className="text-[10px] text-amber-400/80 font-mono">ER Pre-Staged</span>
            </div>
          </div>
          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-sky-900/40 space-y-1">
            <span className="text-[11px] font-mono text-sky-400 uppercase block font-bold">Moderate Care</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">{moderateTriageCount}</span>
              <span className="text-[10px] text-sky-400/80 font-mono">OPD Directed</span>
            </div>
          </div>
          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-emerald-900/40 space-y-1">
            <span className="text-[11px] font-mono text-emerald-400 uppercase block font-bold">Mild / Routine</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-white">{mildTriageCount}</span>
              <span className="text-[10px] text-emerald-400/80 font-mono">Home Care / Telehealth</span>
            </div>
          </div>
        </div>

        {/* Category Breakdown Chips */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
            Symptom Category Classification:
          </span>
          <div className="flex flex-wrap gap-2 text-xs">
            {['Respiratory', 'Infectious', 'Cardiac', 'Trauma', 'Gastrointestinal', 'General'].map((cat) => {
              const count = categoriesCount[cat] || 0;
              return (
                <div
                  key={cat}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                >
                  <span className="font-medium">{cat}</span>
                  <span className="px-1.5 py-0.2 rounded font-mono font-bold text-[11px] bg-slate-800 text-sky-400">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Triage Stream Records */}
        <div className="space-y-2 pt-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
            Live Stream: Recent Patient Triage Assessments
          </span>
          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60 max-h-64 overflow-y-auto">
            {triageList.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 font-mono">
                No patient triage records recorded yet. Live inputs will stream here in real time.
              </div>
            ) : (
              triageList.map((rec) => (
                <div key={rec.id} className="p-3.5 hover:bg-slate-900/60 transition-colors space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200">{rec.patientName}</span>
                      <span className="text-[10px] font-mono text-slate-500">({rec.patientId})</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                        {rec.symptomCategory}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                          rec.urgencyLevel === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : rec.urgencyLevel === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {rec.urgencyLevel}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {new Date(rec.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <p className="text-slate-300 italic bg-slate-900/80 p-2 rounded border border-slate-800/80 text-[11px]">
                    &quot;{rec.symptomsText}&quot;
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
                    <div className="flex items-center gap-1.5">
                      <span>Assigned Node:</span>
                      <strong className="text-sky-300 font-sans">{rec.suggestedHospitalName}</strong>
                    </div>

                    {rec.vitalFlags && rec.vitalFlags.length > 0 && (
                      <div className="flex items-center gap-1">
                        {rec.vitalFlags.map((flag, idx) => (
                          <span key={idx} className="text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            ⚠️ {flag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Hospital Nodes Grid & Direct Drilldown */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
              Regional Hospital Nodes & Operational Telemetry
            </h2>
            <p className="text-xs text-slate-400">
              Select any hospital below to launch its tailored operational dashboard and deep visual analysis
            </p>
          </div>
          <button
            onClick={() => navigate('admin/hospitals')}
            className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1"
          >
            Manage Registry <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {hospitals.map((hosp) => {
            const res = resources[hosp.id];
            const pred = predictions.find((p) => p.hospitalId === hosp.id);
            const isExtreme = pred?.riskLevel === 'EXTREME';
            const isHigh = pred?.riskLevel === 'HIGH';

            return (
              <div
                key={hosp.id}
                className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/60 hover:border-sky-500/60 transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-sky-400">
                        {hosp.hospitalCode}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {hosp.tier}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-100 text-sm mt-1">{hosp.name}</h3>
                  </div>

                  {pred && (
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        isExtreme
                          ? 'bg-rose-500 text-white'
                          : isHigh
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {pred.demandSurgeFactor}x
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-slate-900/60 p-2 rounded-lg text-slate-300">
                  <div>
                    <span className="text-[10px] text-slate-500 block font-sans">Beds</span>
                    <span>{res ? `${res.generalBeds} / ${res.totalGeneralBeds}` : '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-sans">ICU</span>
                    <span className={res && res.icuBeds < 5 ? 'text-rose-400 font-bold' : ''}>
                      {res ? `${res.icuBeds} / ${res.totalIcuBeds}` : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-sans">Ambulance</span>
                    <span>{res ? `${res.ambulances} / ${res.totalAmbulances}` : '—'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-slate-700/60">
                  <button
                    onClick={() => {
                      setSelectedHospitalId(hosp.id);
                      navigate('hospital/dashboard');
                    }}
                    className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded transition-colors text-center"
                  >
                    Open Dashboard
                  </button>
                  <button
                    onClick={() => {
                      setSelectedHospitalId(hosp.id);
                      navigate('hospital/analysis');
                    }}
                    className="flex-1 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded shadow transition-colors text-center"
                  >
                    Deep Analysis
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

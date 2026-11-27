import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CrisisEvent, CrisisSeverity, WeatherTelemetry } from '../../types';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Flame,
  Gauge,
  Play,
  Radio,
  Sliders,
  Sparkles,
  Thermometer,
  Waves,
  Wind,
} from 'lucide-react';

export const AdminEvents: React.FC = () => {
  const {
    activeEvent,
    triggerCrisisEvent,
    runPipeline,
    openPipelineModal,
  } = useApp();

  const [feedback, setFeedback] = useState<string | null>(null);

  // Preset scenarios
  const presets: {
    id: string;
    title: string;
    type: CrisisEvent['type'];
    severity: CrisisSeverity;
    blastRadiusKm: number;
    summary: string;
    telemetry: WeatherTelemetry;
  }[] = [
    {
      id: 'event_cyclone_michaung',
      title: 'Cyclone Michaung (Category-4 Severe Storm Surge)',
      type: 'CYCLONE',
      severity: 'EXTREME',
      blastRadiusKm: 45,
      summary:
        'Cat-4 Severe Cyclonic Storm Michaung landfall with wind gusts up to 135 km/h, intense coastal storm surges, power grid failures, and high structural trauma risk.',
      telemetry: {
        windSpeedKmph: 110,
        gustSpeedKmph: 135,
        precipitationMm: 145,
        pressureHpa: 968,
        temperatureC: 24,
      },
    },
    {
      id: 'event_urban_flood',
      title: 'Chennai Monsoonal Urban Inundation & Flash Flooding',
      type: 'FLOOD',
      severity: 'HIGH',
      blastRadiusKm: 30,
      summary:
        'Unprecedented 24-hour torrential rainfall exceeding 220mm triggering stormwater drainage collapse, ambulance transit gridlocks, and waterborne disease surge.',
      telemetry: {
        windSpeedKmph: 45,
        gustSpeedKmph: 60,
        precipitationMm: 220,
        pressureHpa: 1002,
        temperatureC: 26,
      },
    },
    {
      id: 'event_dengue_surge',
      title: 'Post-Monsoon Dengue & Vector-Borne Epidemic Wave',
      type: 'EPIDEMIC',
      severity: 'HIGH',
      blastRadiusKm: 50,
      summary:
        'Widespread dengue hemorrhagic fever cluster driving pediatric and acute ICU bed shortages across coastal wards and district health nodes.',
      telemetry: {
        windSpeedKmph: 15,
        gustSpeedKmph: 22,
        precipitationMm: 18,
        pressureHpa: 1012,
        temperatureC: 31,
      },
    },
    {
      id: 'event_chemical_hazard',
      title: 'Manali Industrial Corridor Toxic Chemical Vapor Leak',
      type: 'MASS_CASUALTY',
      severity: 'EXTREME',
      blastRadiusKm: 18,
      summary:
        'Volatile petrochemical vapor plume release causing acute respiratory distress, toxic bronchospasms, and urgent ventilator intake surge.',
      telemetry: {
        windSpeedKmph: 28,
        gustSpeedKmph: 35,
        precipitationMm: 0,
        pressureHpa: 1014,
        temperatureC: 33,
      },
    },
  ];

  const handleApplyPreset = (preset: typeof presets[0]) => {
    const updated = triggerCrisisEvent({
      id: preset.id,
      title: preset.title,
      type: preset.type,
      severity: preset.severity,
      blastRadiusKm: preset.blastRadiusKm,
      location: { lat: 13.0827, lng: 80.2707 },
      summary: preset.summary,
      weatherTelemetry: preset.telemetry,
      status: 'ACTIVE',
      startTime: new Date().toISOString(),
    });

    setFeedback(`Active crisis updated to "${preset.title}". Recalibrating AI Surge Multipliers...`);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleDeactivate = () => {
    triggerCrisisEvent(null as any);
    setFeedback('All crisis states cleared. Restored baseline standard hospital operations.');
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800">
              CRISIS SCENARIO INJECTOR
            </span>
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 animate-pulse" /> Telemetry Feed Live
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Event Simulator & External Crisis Controller
          </h1>
          <p className="text-xs text-slate-400">
            Inject cyclone, flood, epidemic, or chemical hazards to evaluate dynamic surge inference and automated bed preservation
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={openPipelineModal}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-rose-600/30 transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Launch End-to-End Pipeline</span>
          </button>
          {activeEvent && (
            <button
              onClick={handleDeactivate}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 transition-colors"
            >
              Clear Crisis / Baseline
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-sky-950/40 border border-sky-800 text-sky-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Active Incident Summary */}
      {activeEvent ? (
        <div className="bg-slate-900 border-2 border-rose-600/80 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-rose-500/20 text-rose-400 rounded-2xl shrink-0">
                <AlertOctagon className="w-7 h-7 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-rose-500 text-white">
                    CURRENT LIVE SCENARIO
                  </span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    Blast Radius: {activeEvent.blastRadiusKm || activeEvent.radiusKm || 35} km
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight">{activeEvent.title}</h2>
                <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                  {activeEvent.summary}
                </p>
              </div>
            </div>

            <div className="text-right font-mono shrink-0 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400">Severity Protocol</div>
              <div className="text-xl font-bold text-rose-400 mt-0.5">{activeEvent.severity}</div>
              <div className="text-[11px] text-emerald-400 mt-1">Surge Inferences Active</div>
            </div>
          </div>

          {(activeEvent.weatherTelemetry || activeEvent.weatherContext) && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-800 text-xs font-mono">
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 text-[10px] block font-sans">Wind Speed</span>
                <span className="text-slate-200 font-bold">
                  {activeEvent.weatherTelemetry?.windSpeedKmph ?? activeEvent.weatherContext?.windSpeedKmh ?? 95} km/h
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 text-[10px] block font-sans">Peak Gusts</span>
                <span className="text-rose-400 font-bold">
                  {activeEvent.weatherTelemetry?.gustSpeedKmph ?? 125} km/h
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 text-[10px] block font-sans">Precipitation</span>
                <span className="text-sky-400 font-bold">
                  {activeEvent.weatherTelemetry?.precipitationMm ?? activeEvent.weatherContext?.precipitationMm ?? 75} mm/h
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 text-[10px] block font-sans">Pressure</span>
                <span className="text-slate-200 font-bold">
                  {activeEvent.weatherTelemetry?.pressureHpa ?? 980} hPa
                </span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-500 text-[10px] block font-sans">Temperature</span>
                <span className="text-amber-400 font-bold">
                  {activeEvent.weatherTelemetry?.temperatureC ?? activeEvent.weatherContext?.temperatureC ?? 26} °C
                </span>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">
          No external crisis active. Standard baseline hospital conditions are active. Select a scenario below to test surge automation.
        </div>
      )}

      {/* Preset Crisis Scenarios Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wide">
          Standard Simulated Crisis Scenarios
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {presets.map((preset) => {
            const isCurrentlyActive = activeEvent?.id === preset.id;

            return (
              <div
                key={preset.id}
                className={`bg-slate-900 border rounded-2xl p-5 shadow-xl space-y-3 transition-all ${
                  isCurrentlyActive
                    ? 'border-sky-500 ring-1 ring-sky-500/30'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {preset.type === 'CYCLONE' && <Wind className="w-5 h-5 text-rose-400" />}
                    {preset.type === 'FLOOD' && <CloudRain className="w-5 h-5 text-sky-400" />}
                    {preset.type === 'EPIDEMIC' && <Thermometer className="w-5 h-5 text-amber-400" />}
                    {preset.type === 'MASS_CASUALTY' && <Flame className="w-5 h-5 text-purple-400" />}
                    <h3 className="font-bold text-slate-100 text-sm">{preset.title}</h3>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      preset.severity === 'EXTREME'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {preset.severity}
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{preset.summary}</p>

                <div className="flex flex-wrap gap-3 text-[11px] font-mono text-slate-400 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800">
                  <span>Radius: {preset.blastRadiusKm} km</span>
                  <span>•</span>
                  <span>Wind: {preset.telemetry.windSpeedKmph} km/h</span>
                  <span>•</span>
                  <span>Rain: {preset.telemetry.precipitationMm} mm/h</span>
                  <span>•</span>
                  <span>Pressure: {preset.telemetry.pressureHpa} hPa</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                  <span className="text-[11px] font-mono text-slate-500">
                    {isCurrentlyActive ? 'Active in System' : 'Ready to inject'}
                  </span>
                  <button
                    onClick={() => handleApplyPreset(preset)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isCurrentlyActive
                        ? 'bg-slate-800 text-slate-300 border border-slate-700'
                        : 'bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-600/30'
                    }`}
                  >
                    {isCurrentlyActive ? 'Re-Inject Telemetry' : 'Deploy Scenario'}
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

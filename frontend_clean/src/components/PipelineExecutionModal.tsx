import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Play, CheckCircle2, AlertOctagon, CloudRain, Cpu, ShieldCheck, Database, Send, Radio, X } from 'lucide-react';

interface PipelineExecutionModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const PipelineExecutionModal: React.FC<PipelineExecutionModalProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const {
    runPipeline,
    activeEvent,
    isPipelineRunning,
    executions,
    isPipelineModalOpen,
    closePipelineModal,
  } = useApp();

  const isOpen = propIsOpen !== undefined ? propIsOpen : isPipelineModalOpen;
  const onClose = propOnClose || closePipelineModal;

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [executionResult, setExecutionResult] = useState<any>(null);

  if (!isOpen) return null;

  const handleStartRun = async () => {
    setCurrentStep(1);
    const result = await runPipeline('MANUAL_SUPERADMIN', activeEvent?.id);
    setExecutionResult(result);
    setCurrentStep(5);
  };

  const steps = [
    { title: 'Open-Meteo Weather & Flood Ingest', desc: 'Fetching radar storm vectors & precipitation metrics', icon: CloudRain },
    { title: 'Hospital Baseline Capacity Query', desc: 'Surveying ICU, beds, ventilators, and blood bank units', icon: Database },
    { title: 'Python Flask AI Service (Random Forest)', desc: 'Executing surge multiplier inference across impact radius', icon: Cpu },
    { title: 'Event-Conditioned Policy Enforcement', desc: 'Automating appointment triage & non-critical diversions', icon: ShieldCheck },
    { title: 'Idempotent Telephony & Audit Commitment', desc: 'Dispatching SMS/Voice notices & persisting database snapshots', icon: Send },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">Event-Conditioned Crisis Pipeline Engine</h3>
              <p className="text-xs text-slate-400">
                Trigger automated predictive surge inference, triage policies & telephony dispatch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Active Event Banner */}
          {activeEvent ? (
            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-800/40 flex items-start gap-3">
              <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                    Active Crisis Trigger: {activeEvent.eventCode}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-rose-500 text-white rounded font-bold">
                    {activeEvent.severity}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-slate-100 mt-0.5">{activeEvent.title}</h4>
                <p className="text-xs text-slate-300 mt-1">{activeEvent.summary}</p>
                {activeEvent.weatherContext && (
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-mono text-rose-300/90">
                    <span>Wind: {activeEvent.weatherContext.windSpeedKmh} km/h</span>
                    <span>•</span>
                    <span>Rainfall: {activeEvent.weatherContext.precipitationMm} mm</span>
                    <span>•</span>
                    <span>Flood Risk: {activeEvent.weatherContext.floodRiskIndex}/100</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700 text-xs text-slate-300">
              No active critical crisis event. Pipeline will run against baseline monitoring parameters.
            </div>
          )}

          {/* Stepper Visualization */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Execution Pipeline Architecture</h4>
            <div className="space-y-2">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const isPassed = currentStep > idx || executionResult;
                const isCurrent = currentStep === idx + 1 && isPipelineRunning;

                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-xs transition-all ${
                      isPassed
                        ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                        : isCurrent
                        ? 'bg-indigo-950/30 border-indigo-500/50 text-indigo-200 ring-1 ring-indigo-500'
                        : 'bg-slate-800/30 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        isPassed
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : isCurrent
                          ? 'bg-indigo-500/20 text-indigo-400 animate-spin'
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-slate-200">{step.title}</div>
                      <div className="text-[11px] text-slate-400">{step.desc}</div>
                    </div>
                    {isPassed && <span className="text-[10px] font-mono text-emerald-400 font-bold">COMPLETED</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Execution Result Log Preview */}
          {executionResult && (
            <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300 max-h-40 overflow-y-auto space-y-1">
              <div className="text-emerald-400 font-bold mb-1">
                ✓ Pipeline Execution Finished ({executionResult.status}) - {executionResult.affectedHospitalsCount} Hospitals Calibrated, {executionResult.autoTriageActionsCount} Auto-Triage Actions
              </div>
              {executionResult.logs.map((log: string, lIdx: number) => (
                <div key={lIdx} className="text-slate-400">{log}</div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            {executions.length} total historic runs recorded in immutable audit log
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleStartRun}
              disabled={isPipelineRunning}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-white shadow-lg transition-all ${
                isPipelineRunning
                  ? 'bg-indigo-600 opacity-60 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              {isPipelineRunning ? 'Running AI Engine...' : 'Execute Event Pipeline Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

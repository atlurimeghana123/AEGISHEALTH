import React from 'react';
import {
  Brain,
  CloudRain,
  LineChart,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

export const AdminAIAnalytics: React.FC = () => {
  const {
    predictions,
    patientTriageSessions,
    activeEvent,
  } = useApp();

  const triage = patientTriageSessions || [];

  const critical = triage.filter(
    (s) => s.urgencyLevel === 'CRITICAL'
  ).length;

  const high = triage.filter(
    (s) => s.urgencyLevel === 'HIGH'
  ).length;

  return (
    <div className="space-y-6 bg-slate-50 -m-6 p-6 min-h-full">

      <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm">

        <div className="flex items-center gap-3">

          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <Brain className="w-5 h-5" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              AI Healthcare Intelligence
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Predictions, patient triage and event-conditioned resource intelligence.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <TrendingUp className="w-5 h-5 text-emerald-600" />

          <div className="font-bold text-slate-900 mt-4">
            Demand Prediction
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Hospital-level demand surge predictions.
          </p>

          <div className="text-3xl font-bold text-emerald-600 mt-4">
            {predictions.length}
          </div>

          <div className="text-xs text-slate-400">
            Prediction records
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-red-100 p-5 shadow-sm">
          <Sparkles className="w-5 h-5 text-red-500" />

          <div className="font-bold text-slate-900 mt-4">
            Critical Triage
          </div>

          <p className="text-xs text-slate-500 mt-1">
            High-priority AI triage signals.
          </p>

          <div className="text-3xl font-bold text-red-500 mt-4">
            {critical}
          </div>

          <div className="text-xs text-slate-400">
            Critical sessions
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
          <LineChart className="w-5 h-5 text-amber-500" />

          <div className="font-bold text-slate-900 mt-4">
            High Priority
          </div>

          <p className="text-xs text-slate-500 mt-1">
            Patients requiring elevated attention.
          </p>

          <div className="text-3xl font-bold text-amber-500 mt-4">
            {high}
          </div>

          <div className="text-xs text-slate-400">
            High-priority sessions
          </div>
        </div>
      </div>

      {activeEvent && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">

          <div className="flex items-start gap-3">

            <CloudRain className="w-5 h-5 text-amber-600 mt-0.5" />

            <div>
              <div className="font-bold text-amber-900">
                Active Event Influence
              </div>

              <p className="text-sm text-amber-800 mt-1">
                {activeEvent.title}
              </p>

              <p className="text-xs text-amber-700 mt-1">
                AI predictions can be interpreted together with the current
                event-conditioned healthcare scenario.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">

        <div className="p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">
            Hospital AI Predictions
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Current prediction results available to the SuperAdmin.
          </p>
        </div>

        <div className="divide-y divide-slate-100">

          {predictions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No prediction records available.
            </div>
          ) : (
            predictions.map((prediction) => (
              <div
                key={prediction.hospitalId}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    Hospital {prediction.hospitalId}
                  </div>

                  <div className="text-xs text-slate-500 mt-1">
                    Demand surge factor
                  </div>
                </div>

                <div className="text-2xl font-bold text-emerald-600">
                  {prediction.demandSurgeFactor}x
                </div>

                <span
                  className={`
                    px-3 py-1 rounded-full
                    text-[10px] font-bold
                    ${
                      prediction.riskLevel === 'EXTREME'
                        ? 'bg-red-50 text-red-600'
                        : prediction.riskLevel === 'HIGH'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-emerald-50 text-emerald-600'
                    }
                  `}
                >
                  {prediction.riskLevel}
                </span>
              </div>
            ))
          )}

        </div>
      </div>
    </div>
  );
};
import React from 'react';
import {
  AlertTriangle,
  Bot,
  HeartPulse,
  Users,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

export const AdminPatients: React.FC = () => {
  const { patientTriageSessions } = useApp();

  const sessions = patientTriageSessions || [];

  const critical = sessions.filter(
    (s) => s.urgencyLevel === 'CRITICAL'
  ).length;

  const high = sessions.filter(
    (s) => s.urgencyLevel === 'HIGH'
  ).length;

  const moderate = sessions.filter(
    (s) => s.urgencyLevel === 'MODERATE'
  ).length;

  const mild = sessions.filter(
    (s) => s.urgencyLevel === 'MILD'
  ).length;

  return (
    <div className="space-y-6 bg-slate-50 -m-6 p-6 min-h-full">

      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Patient Intelligence
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          Patient activity and AI-assisted triage overview.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <Users className="w-5 h-5 text-emerald-600" />
          <div className="text-2xl font-bold text-slate-900 mt-4">
            {sessions.length}
          </div>
          <div className="text-xs text-slate-500">
            Triage Sessions
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-red-100 p-5 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <div className="text-2xl font-bold text-slate-900 mt-4">
            {critical}
          </div>
          <div className="text-xs text-slate-500">
            Critical
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
          <HeartPulse className="w-5 h-5 text-amber-500" />
          <div className="text-2xl font-bold text-slate-900 mt-4">
            {high}
          </div>
          <div className="text-xs text-slate-500">
            High Priority
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 p-5 shadow-sm">
          <ActivityIcon />
          <div className="text-2xl font-bold text-slate-900 mt-4">
            {moderate}
          </div>
          <div className="text-xs text-slate-500">
            Moderate
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
          <Bot className="w-5 h-5 text-emerald-600" />
          <div className="text-2xl font-bold text-slate-900 mt-4">
            {mild}
          </div>
          <div className="text-xs text-slate-500">
            Mild / Routine
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

        <div className="p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">
            Recent AI Triage Sessions
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Patient chatbot assessments received by the system.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="p-12 text-center">
            <Bot className="w-8 h-8 text-slate-300 mx-auto" />

            <p className="text-sm text-slate-500 mt-3">
              No patient triage sessions available yet.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="p-5 hover:bg-emerald-50/30"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">

                  <div>
                    <div className="font-semibold text-slate-900">
                      {session.patientName}
                    </div>

                    <div className="text-xs text-slate-400 mt-1">
                      {session.patientId}
                    </div>
                  </div>

                  <span
                    className={`
                      px-3 py-1 rounded-full text-[10px]
                      font-bold uppercase
                      ${
                        session.urgencyLevel === 'CRITICAL'
                          ? 'bg-red-50 text-red-600'
                          : session.urgencyLevel === 'HIGH'
                          ? 'bg-amber-50 text-amber-600'
                          : session.urgencyLevel === 'MODERATE'
                          ? 'bg-sky-50 text-sky-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }
                    `}
                  >
                    {session.urgencyLevel}
                  </span>

                  <div className="text-xs text-slate-500">
                    {session.symptomCategory}
                  </div>

                  <div className="text-xs text-slate-500">
                    {session.suggestedHospitalName}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ActivityIcon = () => (
  <div className="w-5 h-5 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center text-[10px]">
    M
  </div>
);
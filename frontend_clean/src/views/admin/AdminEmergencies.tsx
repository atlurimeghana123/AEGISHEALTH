import React from 'react';
import {
  Ambulance,
  MapPin,
  Siren,
  ShieldAlert,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

export const AdminEmergencies: React.FC = () => {
  const { emergencies } = useApp();

  const active = emergencies.filter(
    (e) => e.status !== 'RESOLVED'
  );

  const critical = active.filter(
    (e) => e.severity === 'CRITICAL'
  );

  const dispatched = active.filter(
    (e) =>
      e.status === 'DISPATCHED' ||
      e.status === 'IN_TRANSIT'
  );

  return (
    <div className="space-y-6 bg-slate-50 -m-6 p-6 min-h-full">

      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Emergency Command Center
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          Monitor active emergency requests and ambulance activity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-white rounded-2xl border border-red-100 p-5 shadow-sm">
          <Siren className="w-5 h-5 text-red-500" />

          <div className="text-2xl font-bold text-slate-900 mt-4">
            {active.length}
          </div>

          <div className="text-xs text-slate-500">
            Active Emergencies
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
          <ShieldAlert className="w-5 h-5 text-amber-500" />

          <div className="text-2xl font-bold text-slate-900 mt-4">
            {critical.length}
          </div>

          <div className="text-xs text-slate-500">
            Critical Cases
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-sm">
          <Ambulance className="w-5 h-5 text-emerald-600" />

          <div className="text-2xl font-bold text-slate-900 mt-4">
            {dispatched.length}
          </div>

          <div className="text-xs text-slate-500">
            Ambulances Dispatched
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

        <div className="p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">
            Live Emergency Requests
          </h2>
        </div>

        {active.length === 0 ? (
          <div className="p-12 text-center">
            <Siren className="w-8 h-8 text-emerald-300 mx-auto" />

            <p className="text-sm text-slate-500 mt-3">
              No active emergencies.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">

            {active.map((emergency) => (
              <div
                key={emergency.id}
                className="p-5 hover:bg-slate-50"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

                  <div>
                    <div className="font-bold text-slate-900">
                      Emergency #{emergency.id}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      Emergency request
                    </div>
                  </div>

                  <span
                    className={`
                      px-3 py-1 rounded-full
                      text-[10px] font-bold uppercase
                      ${
                        emergency.severity === 'CRITICAL'
                          ? 'bg-red-50 text-red-600'
                          : emergency.severity === 'HIGH'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }
                    `}
                  >
                    {emergency.severity}
                  </span>

                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                    {emergency.status}
                  </span>
                </div>
              </div>
            ))}

          </div>
        )}
      </div>
    </div>
  );
};
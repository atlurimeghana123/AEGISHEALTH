import React from 'react';
import {
  Activity,
  Ambulance,
  Bed,
  Building2,
  HeartPulse,
  Wind,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminResources: React.FC = () => {
  const { hospitals, resources } = useApp();

  const total = {
    beds: Object.values(resources).reduce(
      (sum, r) => sum + r.totalGeneralBeds,
      0
    ),
    freeBeds: Object.values(resources).reduce(
      (sum, r) => sum + r.generalBeds,
      0
    ),
    icu: Object.values(resources).reduce(
      (sum, r) => sum + r.totalIcuBeds,
      0
    ),
    freeICU: Object.values(resources).reduce(
      (sum, r) => sum + r.icuBeds,
      0
    ),
    vents: Object.values(resources).reduce(
      (sum, r) => sum + r.totalVentilators,
      0
    ),
    freeVents: Object.values(resources).reduce(
      (sum, r) => sum + r.ventilators,
      0
    ),
    ambulances: Object.values(resources).reduce(
      (sum, r) => sum + r.totalAmbulances,
      0
    ),
    freeAmbulances: Object.values(resources).reduce(
      (sum, r) => sum + r.ambulances,
      0
    ),
  };

  const Card = ({
    title,
    value,
    subtitle,
    icon: Icon,
  }: {
    title: string;
    value: number;
    subtitle: string;
    icon: React.ElementType;
  }) => (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>

      <div className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </div>

      <div className="text-sm font-semibold text-slate-700">
        {title}
      </div>

      <div className="text-xs text-slate-500 mt-1">
        {subtitle}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 bg-slate-50 -m-6 p-6 min-h-full">

      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Resource Management
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          Monitor healthcare resources across the complete hospital network.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card
          title="General Beds"
          value={total.freeBeds}
          subtitle={`Free of ${total.beds}`}
          icon={Bed}
        />

        <Card
          title="ICU Beds"
          value={total.freeICU}
          subtitle={`Free of ${total.icu}`}
          icon={HeartPulse}
        />

        <Card
          title="Ventilators"
          value={total.freeVents}
          subtitle={`Available of ${total.vents}`}
          icon={Wind}
        />

        <Card
          title="Ambulances"
          value={total.freeAmbulances}
          subtitle={`Available of ${total.ambulances}`}
          icon={Ambulance}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">
            Hospital Resource Distribution
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Current availability by hospital.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="text-left px-5 py-4">Hospital</th>
                <th className="text-left px-5 py-4">Beds</th>
                <th className="text-left px-5 py-4">ICU</th>
                <th className="text-left px-5 py-4">Ventilators</th>
                <th className="text-left px-5 py-4">Ambulances</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {hospitals.map((hospital) => {
                const r = resources[hospital.id];

                return (
                  <tr
                    key={hospital.id}
                    className="hover:bg-emerald-50/40"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                          <Building2 className="w-4 h-4" />
                        </div>

                        <div>
                          <div className="font-semibold text-slate-900">
                            {hospital.name}
                          </div>

                          <div className="text-xs text-slate-400">
                            {hospital.hospitalCode}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {r ? `${r.generalBeds}/${r.totalGeneralBeds}` : '—'}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {r ? `${r.icuBeds}/${r.totalIcuBeds}` : '—'}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {r ? `${r.ventilators}/${r.totalVentilators}` : '—'}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {r ? `${r.ambulances}/${r.totalAmbulances}` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 flex items-start gap-3">
        <Activity className="w-5 h-5 text-emerald-600 mt-0.5" />

        <div>
          <div className="font-semibold text-emerald-900">
            Resource intelligence
          </div>

          <p className="text-sm text-emerald-700 mt-1">
            Resource availability is aggregated from the hospital network
            and can be monitored before emergency or event-driven allocation.
          </p>
        </div>
      </div>
    </div>
  );
};
import React from 'react';
import {
  Activity,
  Bed,
  Building2,
  HeartPulse,
  Navigation,
  Users,
  Wind,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';
import { InteractiveMap } from '../../components/InteractiveMap';

export const AdminNetwork: React.FC = () => {
  const {
    hospitals,
    resources,
    predictions,
    activeEvent,
    emergencies,
    setSelectedHospitalId,
    navigate,
  } = useApp();

  const totalBeds = Object.values(resources).reduce(
    (sum, r) => sum + r.totalGeneralBeds,
    0
  );

  const freeBeds = Object.values(resources).reduce(
    (sum, r) => sum + r.generalBeds,
    0
  );

  const totalICU = Object.values(resources).reduce(
    (sum, r) => sum + r.totalIcuBeds,
    0
  );

  const freeICU = Object.values(resources).reduce(
    (sum, r) => sum + r.icuBeds,
    0
  );

  const totalVentilators = Object.values(resources).reduce(
    (sum, r) => sum + r.totalVentilators,
    0
  );

  const freeVentilators = Object.values(resources).reduce(
    (sum, r) => sum + r.ventilators,
    0
  );

  const activeEmergencies = emergencies.filter(
    (e) => e.status !== 'RESOLVED'
  ).length;

  const occupancy =
    totalBeds > 0
      ? Math.round(((totalBeds - freeBeds) / totalBeds) * 100)
      : 0;

  return (
    <div className="space-y-6 bg-slate-50 -m-6 p-6 min-h-full">

      {/* Header */}
      <div className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
                Live Network
              </span>

              <span className="flex items-center gap-1.5 text-xs text-emerald-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Connected
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Healthcare Network
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Real-time overview of hospitals, resources and emergency activity.
            </p>
          </div>

          <button
            onClick={() => navigate('admin/hospitals')}
            className="
              inline-flex items-center justify-center gap-2
              px-4 py-2.5 rounded-xl
              bg-emerald-600 hover:bg-emerald-700
              text-white text-sm font-semibold
              shadow-lg shadow-emerald-600/20
            "
          >
            <Building2 className="w-4 h-4" />
            Manage Hospitals
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>

          <div className="mt-4 text-2xl font-bold text-slate-900">
            {hospitals.length}
          </div>

          <div className="text-xs text-slate-500">
            Hospitals
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
            <Bed className="w-5 h-5" />
          </div>

          <div className="mt-4 text-2xl font-bold text-slate-900">
            {freeBeds}
          </div>

          <div className="text-xs text-slate-500">
            Free Beds / {totalBeds}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <HeartPulse className="w-5 h-5" />
          </div>

          <div className="mt-4 text-2xl font-bold text-slate-900">
            {freeICU}
          </div>

          <div className="text-xs text-slate-500">
            Free ICU / {totalICU}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Wind className="w-5 h-5" />
          </div>

          <div className="mt-4 text-2xl font-bold text-slate-900">
            {freeVentilators}
          </div>

          <div className="text-xs text-slate-500">
            Free Ventilators / {totalVentilators}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>

          <div className="mt-4 text-2xl font-bold text-slate-900">
            {activeEmergencies}
          </div>

          <div className="text-xs text-slate-500">
            Active Emergencies
          </div>
        </div>
      </div>

      {/* Map + utilization */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-900">
                Hospital Network Map
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Live hospital locations and network activity
              </p>
            </div>

            <Navigation className="w-5 h-5 text-emerald-600" />
          </div>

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
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">
            Network Utilization
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Current overall resource utilization
          </p>

          <div className="flex justify-center py-8">
            <div className="relative w-40 h-40 rounded-full bg-emerald-50 flex items-center justify-center">
              <div className="absolute inset-4 rounded-full bg-white flex flex-col items-center justify-center shadow-sm">
                <span className="text-3xl font-extrabold text-emerald-600">
                  {occupancy}%
                </span>

                <span className="text-[10px] text-slate-500 uppercase tracking-wide">
                  Occupancy
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  General Beds
                </span>

                <span className="font-semibold text-slate-800">
                  {totalBeds - freeBeds}/{totalBeds}
                </span>
              </div>

              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{
                    width: `${occupancy}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  ICU
                </span>

                <span className="font-semibold text-slate-800">
                  {totalICU - freeICU}/{totalICU}
                </span>
              </div>

              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{
                    width: `${
                      totalICU
                        ? ((totalICU - freeICU) / totalICU) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600">
                  Ventilators
                </span>

                <span className="font-semibold text-slate-800">
                  {totalVentilators - freeVentilators}/{totalVentilators}
                </span>
              </div>

              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full"
                  style={{
                    width: `${
                      totalVentilators
                        ? ((totalVentilators - freeVentilators) /
                            totalVentilators) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Hospital list */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              Hospital Network Status
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Select a hospital to open its operational dashboard.
            </p>
          </div>

          <Users className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="divide-y divide-slate-100">

          {hospitals.map((hospital) => {
            const resource = resources[hospital.id];

            const prediction = predictions.find(
              (p) => p.hospitalId === hospital.id
            );

            return (
              <div
                key={hospital.id}
                className="p-5 hover:bg-emerald-50/40 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Building2 className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="font-bold text-slate-900">
                        {hospital.name}
                      </div>

                      <div className="text-xs text-slate-500">
                        {hospital.hospitalCode} • {hospital.tier}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 text-xs">

                    <div>
                      <div className="text-slate-400">
                        Beds
                      </div>

                      <div className="font-semibold text-slate-800">
                        {resource
                          ? `${resource.generalBeds}/${resource.totalGeneralBeds}`
                          : '—'}
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400">
                        ICU
                      </div>

                      <div className="font-semibold text-slate-800">
                        {resource
                          ? `${resource.icuBeds}/${resource.totalIcuBeds}`
                          : '—'}
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400">
                        Prediction
                      </div>

                      <div className="font-semibold text-emerald-600">
                        {prediction
                          ? `${prediction.demandSurgeFactor}x`
                          : 'Unknown'}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedHospitalId(hospital.id);
                        navigate('hospital/analysis');
                      }}
                      className="
                        px-4 py-2
                        rounded-lg
                        bg-emerald-600
                        hover:bg-emerald-700
                        text-white
                        font-semibold
                        transition-colors
                      "
                    >
                      View Analysis
                    </button>

                  </div>
                </div>
              </div>
            );
          })}

        </div>
      </div>
    </div>
  );
};
import React, { useState } from 'react';
import { Hospital, Coordinates, CrisisEvent, Emergency, SurgePrediction } from '../types';
import { calculateHaversineDistance } from '../utils/engine';
import { ShieldAlert, Navigation, Building2, MapPin, AlertTriangle, Radio } from 'lucide-react';

interface InteractiveMapProps {
  hospitals: Hospital[];
  patientCoords?: Coordinates;
  activeEvent?: CrisisEvent | null;
  emergencies?: Emergency[];
  predictions?: SurgePrediction[];
  onSelectHospital?: (hospital: Hospital) => void;
  selectedHospitalId?: string;
  heightClass?: string;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  hospitals,
  patientCoords,
  activeEvent,
  emergencies = [],
  predictions = [],
  onSelectHospital,
  selectedHospitalId,
  heightClass = 'h-96',
}) => {
  const [hoveredHospital, setHoveredHospital] = useState<Hospital | null>(null);

  // Map coordinate bounds projection (Center ~ 13.06, 80.24)
  const minLat = 12.96;
  const maxLat = 13.14;
  const minLng = 80.14;
  const maxLng = 80.30;

  const projectCoords = (coord: Coordinates) => {
    const x = ((coord.lng - minLng) / (maxLng - minLng)) * 100;
    const y = 100 - ((coord.lat - minLat) / (maxLat - minLat)) * 100; // Invert latitude for SVG
    return {
      x: Math.max(5, Math.min(95, x)),
      y: Math.max(5, Math.min(95, y)),
    };
  };

  return (
    <div className={`relative w-full ${heightClass} bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-inner select-none font-sans`}>
      {/* Background Grid Pattern & Radar Sweeps */}
      <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#38bdf8" strokeWidth="0.5" strokeDasharray="2,2" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Coastal Bay Water Representation */}
      <div className="absolute right-0 top-0 bottom-0 w-1/4 bg-blue-950/20 border-l border-blue-900/30 flex items-center justify-center pointer-events-none">
        <span className="text-[10px] uppercase font-mono tracking-widest text-blue-500/40 rotate-90">
          Bay Maritime Sector (Tidal Surge Zone)
        </span>
      </div>

      {/* SVG Canvas for overlays, radius & routes */}
      <svg className="absolute inset-0 w-full h-full">
        {/* Crisis Event Blast Radius Circle */}
        {activeEvent && (
          <>
            {(() => {
              const center = projectCoords(activeEvent.location);
              return (
                <g>
                  {/* Outer pulsating wave */}
                  <circle
                    cx={`${center.x}%`}
                    cy={`${center.y}%`}
                    r="24%"
                    className="fill-rose-500/10 stroke-rose-500/40 animate-pulse"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                  />
                  {/* Core impact zone */}
                  <circle
                    cx={`${center.x}%`}
                    cy={`${center.y}%`}
                    r="12%"
                    className="fill-rose-600/20 stroke-rose-400/70"
                    strokeWidth="2"
                  />
                  {/* Center epicenter marker */}
                  <circle cx={`${center.x}%`} cy={`${center.y}%`} r="6" className="fill-rose-500" />
                  <text
                    x={`${center.x}%`}
                    y={`${center.y - 14}%`}
                    textAnchor="middle"
                    className="fill-rose-300 text-[10px] font-mono font-bold tracking-wider"
                  >
                    EPICENTER: {activeEvent.title.toUpperCase()}
                  </text>
                </g>
              );
            })()}
          </>
        )}

        {/* Emergency Routes */}
        {emergencies
          .filter((e) => e.status === 'IN_TRANSIT' || e.status === 'DISPATCHED')
          .map((emg) => {
            const hosp = hospitals.find((h) => h.id === emg.hospitalId);
            if (!hosp) return null;
            const start = projectCoords(emg.coordinates);
            const end = projectCoords(hosp.coordinates);
            return (
              <g key={emg.id}>
                <line
                  x1={`${start.x}%`}
                  y1={`${start.y}%`}
                  x2={`${end.x}%`}
                  y2={`${end.y}%`}
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeDasharray="6,4"
                  className="animate-pulse"
                />
                <circle cx={`${(start.x + end.x) / 2}%`} cy={`${(start.y + end.y) / 2}%`} r="3" fill="#f87171" />
              </g>
            );
          })}
      </svg>

      {/* Hospital Nodes */}
      {hospitals.map((hosp) => {
        const { x, y } = projectCoords(hosp.coordinates);
        const pred = predictions.find((p) => p.hospitalId === hosp.id);
        const isSelected = selectedHospitalId === hosp.id;
        const isExtreme = pred?.riskLevel === 'EXTREME';
        const isHigh = pred?.riskLevel === 'HIGH';

        return (
          <div
            key={hosp.id}
            style={{ left: `${x}%`, top: `${y}%` }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group z-20"
            onClick={() => onSelectHospital && onSelectHospital(hosp)}
            onMouseEnter={() => setHoveredHospital(hosp)}
            onMouseLeave={() => setHoveredHospital(null)}
          >
            {/* Pulsing ring if selected or extreme */}
            <div
              className={`absolute -inset-2 rounded-full ${
                isSelected
                  ? 'bg-sky-500/30 ring-2 ring-sky-400 animate-ping'
                  : isExtreme
                  ? 'bg-rose-500/20 ring-1 ring-rose-500/50 animate-pulse'
                  : ''
              }`}
            />

            {/* Hospital Pin Icon */}
            <div
              className={`relative p-2 rounded-lg border text-white shadow-lg transition-all duration-200 ${
                isSelected
                  ? 'bg-sky-600 border-sky-300 scale-110'
                  : isExtreme
                  ? 'bg-rose-900/90 border-rose-500 hover:bg-rose-800'
                  : isHigh
                  ? 'bg-amber-900/90 border-amber-500 hover:bg-amber-800'
                  : 'bg-slate-900/90 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-4 h-4 text-white" />
            </div>

            {/* Label below pin */}
            <div className="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900/90 border border-slate-800 px-2 py-0.5 rounded text-[10px] text-slate-200 font-medium tracking-tight shadow-md pointer-events-none">
              {hosp.name.split(' ')[0]}
              {pred && (
                <span
                  className={`ml-1 px-1 rounded text-[9px] font-bold ${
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
          </div>
        );
      })}

      {/* Patient Location Pin (if provided) */}
      {patientCoords && (
        (() => {
          const { x, y } = projectCoords(patientCoords);
          return (
            <div
              style={{ left: `${x}%`, top: `${y}%` }}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
            >
              <div className="relative flex items-center justify-center">
                <span className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-emerald-400 opacity-75" />
                <div className="relative p-1.5 bg-emerald-500 text-white rounded-full shadow-lg border-2 border-emerald-200">
                  <MapPin className="w-4 h-4 fill-white" />
                </div>
                <div className="absolute top-7 whitespace-nowrap bg-emerald-950/90 border border-emerald-600/50 text-emerald-200 text-[10px] px-2 py-0.5 rounded shadow">
                  You (GPS Location)
                </div>
              </div>
            </div>
          );
        })()
      )}

      {/* Inbound Emergencies Tracking Pins */}
      {emergencies
        .filter((e) => e.status === 'IN_TRANSIT' || e.status === 'DISPATCHED')
        .map((emg) => {
          const { x, y } = projectCoords(emg.coordinates);
          return (
            <div
              key={emg.id}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 z-25 pointer-events-none"
            >
              <div className="flex items-center gap-1 bg-rose-600 text-white text-[9px] font-mono px-1.5 py-0.5 rounded-full shadow-lg border border-rose-300 animate-bounce">
                <Navigation className="w-2.5 h-2.5" />
                <span>{emg.id} ({emg.etaMinutes}m)</span>
              </div>
            </div>
          );
        })}

      {/* Active Hover / Info Card Overlay */}
      {hoveredHospital && (
        <div className="absolute bottom-3 left-3 bg-slate-900/95 border border-slate-700/80 p-3 rounded-lg shadow-2xl max-w-xs z-40 text-xs backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className="font-semibold text-slate-100">{hoveredHospital.name}</h4>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
              {hoveredHospital.hospitalCode}
            </span>
          </div>
          <p className="text-slate-400 text-[11px] mb-2">{hoveredHospital.address}</p>
          {patientCoords && (
            <div className="flex items-center justify-between text-slate-300 border-t border-slate-800 pt-1.5 text-[11px]">
              <span>Haversine Distance:</span>
              <span className="font-mono text-sky-400">
                {calculateHaversineDistance(patientCoords, hoveredHospital.coordinates)} km
              </span>
            </div>
          )}
        </div>
      )}

      {/* Top Map Status Bar */}
      <div className="absolute top-3 left-3 flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg shadow text-[11px] text-slate-300 z-10">
        <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
        <span className="font-mono font-medium">OSRM Dynamic Matrix: Active</span>
        <span className="text-slate-500">|</span>
        <span className="text-slate-400">Hospitals: {hospitals.length} Connected</span>
      </div>

      {/* Legend Bottom Right */}
      <div className="absolute bottom-3 right-3 hidden sm:flex items-center gap-3 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg shadow text-[10px] text-slate-300 z-10 font-mono">
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-rose-500" /> Extreme Surge
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> High Surge
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Normal Buffer
        </div>
      </div>
    </div>
  );
};

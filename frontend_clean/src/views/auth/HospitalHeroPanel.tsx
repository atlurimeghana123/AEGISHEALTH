import React from 'react';
import { Activity, Building2, Stethoscope } from 'lucide-react';

/**
 * Left-hand visual panel shared by the Login and Signup pages.
 *
 * Built as an inline SVG illustration rather than a hotlinked stock
 * photo - a previous version of this app's doctor avatars used guessed
 * Unsplash photo IDs that resolved to broken images in production.
 * An inline illustration has no external dependency and can never 404.
 */
export const HospitalHeroPanel: React.FC = () => {
  return (
    <div className="relative hidden lg:flex lg:w-[46%] flex-col justify-between overflow-hidden bg-slate-950">
      {/* Ambient gradient wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 30% 20%, rgba(13,148,136,0.35), transparent 55%), radial-gradient(circle at 80% 85%, rgba(5,150,105,0.25), transparent 50%), #020617',
        }}
      />

      {/* City skyline + pulse line illustration */}
      <svg
        viewBox="0 0 600 800"
        className="absolute inset-0 w-full h-full opacity-90"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="bldg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {/* Skyline */}
        <rect x="20" y="520" width="70" height="280" fill="url(#bldg)" />
        <rect x="100" y="460" width="55" height="340" fill="url(#bldg)" />
        <rect x="165" y="560" width="60" height="240" fill="url(#bldg)" />
        {/* Central hospital tower */}
        <rect x="235" y="340" width="130" height="460" fill="url(#bldg)" />
        <rect x="375" y="500" width="60" height="300" fill="url(#bldg)" />
        <rect x="445" y="440" width="55" height="360" fill="url(#bldg)" />
        <rect x="510" y="570" width="70" height="230" fill="url(#bldg)" />

        {/* Window grid on the central tower */}
        {Array.from({ length: 8 }).map((_, row) =>
          Array.from({ length: 4 }).map((_, col) => (
            <rect
              key={`${row}-${col}`}
              x={250 + col * 28}
              y={365 + row * 50}
              width="14"
              height="20"
              fill="#2dd4bf"
              opacity={0.15 + ((row + col) % 3) * 0.1}
            />
          ))
        )}

        {/* Glowing cross on the hospital tower */}
        <rect x="288" y="300" width="24" height="70" fill="url(#glow)" rx="3" />
        <rect x="265" y="323" width="70" height="24" fill="url(#glow)" rx="3" />

        {/* ECG pulse line across the base */}
        <polyline
          points="0,740 140,740 170,690 200,780 230,710 260,740 600,740"
          fill="none"
          stroke="#5eead4"
          strokeWidth="3"
          opacity="0.8"
        />
      </svg>

      {/* Foreground content */}
      <div className="relative z-10 p-10 flex flex-col h-full justify-between">
        <div className="flex items-center gap-2 text-teal-300">
          <Activity size={22} />
          <span className="font-bold tracking-tight text-lg text-white">
            AegisHealth
          </span>
        </div>

        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-white leading-snug max-w-sm">
            One network. Every hospital your city depends on.
          </h2>
          <p className="text-slate-400 max-w-sm text-sm leading-relaxed">
            Real-time beds, resources, and appointments across a connected
            hospital network - built so care never waits on paperwork.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
              <Building2 size={16} className="text-teal-300" />
              <span className="text-xs text-slate-300">
                8 Partner Hospitals
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
              <Stethoscope size={16} className="text-teal-300" />
              <span className="text-xs text-slate-300">
                50+ Specialist Doctors
              </span>
            </div>
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
              <Activity size={16} className="text-teal-300" />
              <span className="text-xs text-slate-300">
                24/7 Emergency Response
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600">
          AegisHealth Resource Orchestration Platform
        </p>
      </div>
    </div>
  );
};

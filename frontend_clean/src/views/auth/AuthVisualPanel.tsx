import React from 'react';
import {
  Activity,
  ArrowRight,
  BedDouble,
  BrainCircuit,
  CheckCircle2,
  HeartPulse,
  Hospital,
  Network,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';

interface AuthVisualPanelProps {
  mode?: 'login' | 'signup';
}

export const AuthVisualPanel: React.FC<AuthVisualPanelProps> = ({
  mode = 'login',
}) => {
  return (
    <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden bg-[#f4faf7] text-slate-900">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="absolute -bottom-40 right-0 w-[500px] h-[500px] rounded-full bg-green-100/80 blur-3xl" />
      </div>

      {/* Decorative grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(#15803d 1px, transparent 1px), linear-gradient(90deg, #15803d 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 flex flex-col justify-between w-full p-10 xl:p-14">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <HeartPulse
                size={23}
                className="text-white"
              />
            </div>

            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900">
                AegisHealth
              </h1>

              <p className="text-[11px] font-medium text-emerald-700">
                Healthcare Intelligence Platform
              </p>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1.5 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>

            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Event-aware healthcare network
            </span>
          </div>

          <h2 className="mt-6 text-4xl xl:text-5xl font-black leading-[1.08] tracking-tight text-slate-900">
            Smarter healthcare.
            <span className="block text-emerald-600">
              Connected when it matters.
            </span>
          </h2>

          <p className="mt-5 max-w-lg text-sm xl:text-base leading-7 text-slate-600">
            AegisHealth connects patients, hospitals, resources and
            event-driven intelligence into one coordinated healthcare
            management system.
          </p>

          {/* Network diagram */}
          <div className="relative mt-9 h-[275px] rounded-3xl border border-emerald-100 bg-white/85 p-6 shadow-xl shadow-emerald-900/5 backdrop-blur-sm">
            {/* Connecting lines */}
            <div className="absolute left-1/2 top-[91px] h-[100px] w-px bg-emerald-200" />
            <div className="absolute left-[25%] top-[141px] w-[50%] h-px bg-emerald-200" />

            <div className="absolute left-[25%] top-[141px] w-px h-[42px] bg-emerald-200" />
            <div className="absolute left-[50%] top-[141px] w-px h-[42px] bg-emerald-200" />
            <div className="absolute left-[75%] top-[141px] w-px h-[42px] bg-emerald-200" />

            {/* Event */}
            <div className="absolute left-1/2 -translate-x-1/2 top-5">
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
                  <Activity
                    size={18}
                    className="text-white"
                  />
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-600">
                    Event detected
                  </p>

                  <p className="text-xs font-bold text-slate-800">
                    Healthcare condition
                  </p>
                </div>
              </div>
            </div>

            {/* Intelligence */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[88px]">
              <div className="w-16 h-16 rounded-2xl border-4 border-white bg-emerald-600 shadow-lg shadow-emerald-600/20 flex items-center justify-center">
                <BrainCircuit
                  size={28}
                  className="text-white"
                />
              </div>
            </div>

            {/* Hospitals */}
            <NetworkNode
              position="left"
              icon={<Hospital size={20} />}
              title="Hospital Network"
              subtitle="Connected"
            />

            <NetworkNode
              position="center"
              icon={<BedDouble size={20} />}
              title="Resources"
              subtitle="Available"
            />

            <NetworkNode
              position="right"
              icon={<Stethoscope size={20} />}
              title="Care"
              subtitle="Coordinated"
            />

            {/* Bottom status */}
            <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  size={14}
                  className="text-emerald-600"
                />

                <span className="text-[10px] font-semibold text-slate-500">
                  Real-time resource coordination
                </span>
              </div>

              <ArrowRight
                size={15}
                className="text-emerald-500"
              />
            </div>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-3 gap-3 mt-5">
            <Feature
              icon={<Hospital size={16} />}
              text="Hospital Network"
            />

            <Feature
              icon={<Activity size={16} />}
              text="Event Intelligence"
            />

            <Feature
              icon={<ShieldCheck size={16} />}
              text="Secure Access"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-8">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck
              size={14}
              className="text-emerald-600"
            />
            Secure healthcare infrastructure
          </div>

          <div className="text-[11px] font-medium text-slate-400">
            {mode === 'signup'
              ? 'Create your healthcare identity'
              : 'Welcome back to AegisHealth'}
          </div>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   NETWORK NODE
   ========================================================= */

interface NetworkNodeProps {
  position: 'left' | 'center' | 'right';
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}

const NetworkNode: React.FC<NetworkNodeProps> = ({
  position,
  icon,
  title,
  subtitle,
}) => {
  const positionClass =
    position === 'left'
      ? 'left-[25%] -translate-x-1/2'
      : position === 'center'
        ? 'left-[50%] -translate-x-1/2'
        : 'left-[75%] -translate-x-1/2';

  return (
    <div
      className={`absolute ${positionClass} top-[178px] w-[105px] text-center`}
    >
      <div className="mx-auto w-11 h-11 rounded-xl border border-emerald-100 bg-white shadow-md flex items-center justify-center text-emerald-600">
        {icon}
      </div>

      <p className="mt-2 text-[10px] font-bold text-slate-700">
        {title}
      </p>

      <p className="text-[9px] text-emerald-600 font-medium">
        {subtitle}
      </p>
    </div>
  );
};

/* =========================================================
   FEATURE
   ========================================================= */

interface FeatureProps {
  icon: React.ReactNode;
  text: string;
}

const Feature: React.FC<FeatureProps> = ({
  icon,
  text,
}) => {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/75 px-3 py-2.5 shadow-sm">
      <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
        {icon}
      </div>

      <span className="text-[10px] font-semibold text-slate-600">
        {text}
      </span>
    </div>
  );
};

export default AuthVisualPanel;
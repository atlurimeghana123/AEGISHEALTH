import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  ClipboardList,
  Compass,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LineChart,
  LogOut,
  Navigation,
  Play,
  Radio,
  Shield,
  Sparkles,
  Stethoscope,
  Users,
  Bell,
  ChevronDown,
} from 'lucide-react';

interface NavbarProps {
  onOpenPipelineModal?: () => void;
  onOpenNotifications?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenPipelineModal: propOpenPipeline,
  onOpenNotifications: propOpenNotifs,
}) => {
  const {
    currentUser,
    activeView,
    navigate,
    logout,
    hospitals,
    selectedHospitalId,
    setSelectedHospitalId,
    activeEvent,
    isPipelineRunning,
    openPipelineModal,
    openNotificationDrawer,
  } = useApp();

  const handleOpenPipeline = propOpenPipeline || openPipelineModal;
  const handleOpenNotifications = propOpenNotifs || openNotificationDrawer;

  const [isHospitalMenuOpen, setIsHospitalMenuOpen] = useState(false);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);

  const currentHosp = hospitals.find((h) => h.id === selectedHospitalId) || hospitals[0];

  return (
    <header className="sticky top-0 z-40 w-full bg-slate-950/95 border-b border-slate-800 backdrop-blur-md font-sans">
      {/* Top Global Alert Banner if Crisis Active */}
      {activeEvent && (
        <div className="bg-gradient-to-r from-rose-950 via-rose-900/80 to-slate-950 border-b border-rose-800/40 px-4 py-1.5 flex items-center justify-between text-xs text-rose-200">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
            <span className="font-mono font-bold tracking-wider uppercase text-rose-300">
              Active Crisis Incident:
            </span>
            <span className="font-medium truncate text-white">{activeEvent.title}</span>
            <span className="hidden md:inline px-1.5 py-0.5 rounded bg-rose-500/30 border border-rose-400/40 font-mono text-[10px] text-rose-200 uppercase font-bold">
              {activeEvent.severity} Surge Mode
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleOpenPipeline}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium text-[11px] shadow transition-colors"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>Run Policy Pipeline</span>
            </button>
          </div>
        </div>
      )}

      {/* Main App Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div
              onClick={() => {
                if (currentUser.role === 'PATIENT') navigate('patient/dashboard');
                else if (currentUser.role === 'HOSPITAL') navigate('hospital/dashboard');
                else navigate('admin/intelligence');
              }}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-600 text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
                <HeartPulse className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-100 tracking-tight text-base">AegisHealth</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-700/50 text-indigo-300 font-semibold uppercase">
                    AI Crisis Engine
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 hidden sm:block">Event-Conditioned Healthcare Orchestrator</p>
              </div>
            </div>
          </div>

          {/* Center Hospital Switcher (Crucial for the user request: Each Hospital has its own dashboard & analysis!) */}
          {(currentUser.role === 'HOSPITAL' || currentUser.role === 'SUPERADMIN') && (
            <div className="relative">
              <button
                onClick={() => setIsHospitalMenuOpen(!isHospitalMenuOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs hover:border-slate-600 hover:bg-slate-850 transition-colors shadow-sm"
              >
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                <span className="font-medium text-slate-300">Hospital Node:</span>
                <span className="font-semibold text-white truncate max-w-[140px] sm:max-w-[200px]">
                  {currentHosp.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
              </button>

              {isHospitalMenuOpen && (
                <div className="absolute left-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-2 z-50">
                  <div className="px-3 py-1.5 text-[10px] uppercase font-mono tracking-wider text-slate-400 border-b border-slate-800">
                    Switch Hospital Dashboard & Analysis
                  </div>
                  {hospitals
                    .filter((h) => h.status === 'APPROVED' && (currentUser.role === 'SUPERADMIN' || h.id === currentUser.associatedHospitalId))
                    .map((hosp) => (
                      <button
                        key={hosp.id}
                        onClick={() => {
                          setSelectedHospitalId(hosp.id);
                          setIsHospitalMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-800 transition-colors ${
                          selectedHospitalId === hosp.id ? 'bg-sky-950/60 text-sky-300 font-semibold' : 'text-slate-300'
                        }`}
                      >
                        <div>
                          <div>{hosp.name}</div>
                          <div className="text-[10px] text-slate-400">{hosp.tier} • {hosp.hospitalCode}</div>
                        </div>
                        {selectedHospitalId === hosp.id && (
                          <span className="w-2 h-2 rounded-full bg-sky-400" />
                        )}
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* Right Action Tools: Role Switcher, Notifications, Pipeline, User Profile */}
          <div className="flex items-center gap-2.5">
            {/* Authenticated identity menu. Role changes require a new sign-in. */}
            <div className="relative">
              <button
                onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                title="Authenticated role"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline font-medium">Role:</span>
                <span className="font-semibold text-emerald-300">{currentUser.role}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isRoleMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl py-2 z-50">
                  <div className="px-3 py-1.5 text-[10px] uppercase font-mono tracking-wider text-slate-400 border-b border-slate-800">
                    Authenticated Identity
                  </div>
                  <div className="px-3 py-2 text-xs text-slate-300">
                    <div className="font-semibold">{currentUser.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {currentUser.role}{currentUser.associatedHospitalId ? ` (${currentUser.associatedHospitalId})` : ''}
                    </div>
                  </div>
                  <div className="border-t border-slate-800 mt-1 pt-1 px-2 space-y-1">
                    <button
                      onClick={() => {
                        navigate('landing');
                        setIsRoleMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs text-sky-400 hover:bg-sky-950/40 rounded flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Project Purpose & Overview
                    </button>
                    <button
                      onClick={() => {
                        logout();
                        setIsRoleMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-950/40 rounded flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out to Landing Page
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Notification Drawer Trigger */}
            <button
              onClick={handleOpenNotifications}
              className="relative p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-850 transition-colors"
              title="View appointment notifications and preferences"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* Pipeline Trigger Button */}
            <button
              onClick={handleOpenPipeline}
              disabled={isPipelineRunning}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-md shadow-indigo-600/20 transition-all"
              title="Execute Event-Conditioned Automated Policy Engine"
            >
              <Radio className={`w-3.5 h-3.5 ${isPipelineRunning ? 'animate-spin' : ''}`} />
              <span>{isPipelineRunning ? 'Running AI Engine...' : 'Run Pipeline'}</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Ribbon Depending on Role */}
        <div className="flex items-center gap-1 py-2 overflow-x-auto border-t border-slate-850 text-xs scrollbar-none">
          {currentUser.role === 'PATIENT' && (
            <>
              <button
                onClick={() => navigate('patient/dashboard')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'patient/dashboard'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> Overview
              </button>
              <button
                onClick={() => navigate('patient/hospitals')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'patient/hospitals'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" /> Hospital Explorer & Capacity
              </button>
              <button
                onClick={() => navigate('patient/appointments')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'patient/appointments'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" /> Book Appointments & Event Audit
              </button>
              <button
                onClick={() => navigate('patient/prescriptions')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'patient/prescriptions'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Prescriptions
              </button>
              <button
                onClick={() => navigate('patient/emergency')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                  activeView === 'patient/emergency'
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : 'text-rose-400 hover:text-rose-300 hover:bg-rose-950/40'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> 1-Click SOS Emergency Dispatch
              </button>
            </>
          )}

          {currentUser.role === 'HOSPITAL' && (
            <>
              <button
                onClick={() => navigate('hospital/dashboard')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'hospital/dashboard'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> Operational Center
              </button>
              <button
                onClick={() => navigate('hospital/analysis')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                  activeView === 'hospital/analysis'
                    ? 'bg-sky-950 text-sky-300 border border-sky-800'
                    : 'text-sky-400 hover:text-sky-200 hover:bg-sky-950/40'
                }`}
              >
                <LineChart className="w-3.5 h-3.5" /> Hospital Surge & Deep Analysis
              </button>
              <button
                onClick={() => navigate('hospital/resources')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'hospital/resources'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> Live Resource Editor & Audits
              </button>
              <button
                onClick={() => navigate('hospital/doctors')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'hospital/doctors'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Doctor Roster (10 Doctors)
              </button>
              <button
                onClick={() => navigate('hospital/appointments')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'hospital/appointments'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" /> Appointment Triage
              </button>
              <button
                onClick={() => navigate('hospital/emergencies')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'hospital/emergencies'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" /> Inbound Ambulance Triage
              </button>
            </>
          )}

          {currentUser.role === 'SUPERADMIN' && (
            <>
              <button
                onClick={() => navigate('admin/intelligence')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'admin/intelligence'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> 12-Section Intelligence Center
              </button>
              <button
                onClick={() => navigate('hospital/analysis')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'hospital/analysis'
                    ? 'bg-sky-950 text-sky-300 border border-sky-800'
                    : 'text-sky-400 hover:text-sky-200 hover:bg-sky-950/40'
                }`}
              >
                <LineChart className="w-3.5 h-3.5" /> Hospital Deep Analysis View
              </button>
              <button
                onClick={() => navigate('admin/hospitals')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'admin/hospitals'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" /> Hospital Approvals & Verification
              </button>
              <button
                onClick={() => navigate('admin/events')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'admin/events'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Crisis Events & Pipeline Runner
              </button>
              <button
                onClick={() => navigate('admin/audit')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  activeView === 'admin/audit'
                    ? 'bg-slate-800 text-white border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" /> Mutation Audit Logs & Snapshots
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

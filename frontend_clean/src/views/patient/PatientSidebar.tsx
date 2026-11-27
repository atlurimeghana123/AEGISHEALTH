import React from 'react';
import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Hospital,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Siren,
  History,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

interface PatientSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export const PatientSidebar: React.FC<PatientSidebarProps> = ({
  collapsed = false,
  onToggle,
}) => {
  const { currentRoute, navigate, logout, currentUser } = useApp();

  const items = [
    {
      label: 'Dashboard',
      route: 'patient/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Find Hospitals',
      route: 'patient/hospitals',
      icon: Hospital,
    },
    {
      label: 'Appointments',
      route: 'patient/appointments',
      icon: CalendarDays,
    },
    {
      label: 'Consultation History',
      route: 'patient/consultation-history',
      icon: History,
    },
    {
      label: 'Prescriptions',
      route: 'patient/prescriptions',
      icon: FileText,
    },
    {
      label: 'Emergency',
      route: 'patient/emergency',
      icon: Siren,
    },
  ];

  const isActive = (route: string) => {
    return currentRoute === route;
  };

  return (
    <aside
      className={`
        sticky top-0 h-screen shrink-0
        flex flex-col
        overflow-hidden
        bg-[#087f70]
        border-r border-emerald-700/30
        shadow-[6px_0_24px_rgba(6,95,70,0.16)]
        transition-all duration-300
        ${collapsed ? 'w-[76px]' : 'w-[250px]'}
      `}
    >
      {/* =====================================================
          HEADER / LOGO
      ====================================================== */}
      <div
        className={`
          h-20 shrink-0
          flex items-center
          border-b border-white/10
          ${collapsed ? 'justify-center' : 'px-5'}
        `}
      >
        <button
          onClick={() => navigate('patient/dashboard')}
          className="flex items-center gap-3"
          title="Patient Dashboard"
        >
          <div
            className="
              flex h-10 w-10 shrink-0 items-center justify-center
              rounded-xl
              bg-white
              text-emerald-700
              shadow-lg shadow-black/10
            "
          >
            <Activity className="h-5 w-5" />
          </div>

          {!collapsed && (
            <div className="text-left">
              <div className="font-extrabold tracking-tight text-white">
                AegisHealth
              </div>

              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100">
                Patient Portal
              </div>
            </div>
          )}
        </button>
      </div>

      {/* =====================================================
          NAVIGATION
      ====================================================== */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {!collapsed && (
          <div className="px-3 pb-3 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100/70">
            Patient Care
          </div>
        )}

        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.route);

          return (
            <button
              key={item.route}
              onClick={() => navigate(item.route)}
              title={collapsed ? item.label : undefined}
              className={`
                group
                w-full
                flex items-center gap-3
                rounded-xl
                px-3 py-3
                text-sm font-medium
                transition-all duration-200
                ${
                  active
                    ? `
                      bg-white
                      text-emerald-800
                      shadow-md shadow-black/10
                    `
                    : `
                      text-white/90
                      hover:bg-white/10
                      hover:text-white
                    `
                }
                ${collapsed ? 'justify-center' : ''}
              `}
            >
              <Icon
                className={`
                  h-[18px] w-[18px] shrink-0
                  ${
                    active
                      ? 'text-emerald-700'
                      : 'text-emerald-100 group-hover:text-white'
                  }
                `}
              />

              {!collapsed && (
                <span className="truncate">
                  {item.label}
                </span>
              )}

              {!collapsed && active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-600" />
              )}
            </button>
          );
        })}

        {/* =================================================
            AI HEALTH ASSISTANT
        ================================================== */}
        <button
          onClick={() => navigate('patient/dashboard')}
          title={collapsed ? 'AI Health Assistant' : undefined}
          className={`
            group
            mt-2
            w-full
            flex items-center gap-3
            rounded-xl
            px-3 py-3
            text-sm font-medium
            text-white/90
            transition-all duration-200
            hover:bg-white/10
            hover:text-white
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <MessageCircle
            className="
              h-[18px] w-[18px] shrink-0
              text-emerald-100
              group-hover:text-white
            "
          />

          {!collapsed && (
            <span className="truncate">
              AI Health Assistant
            </span>
          )}
        </button>
      </nav>

      {/* =====================================================
          BOTTOM AREA
      ====================================================== */}
      <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
        {!collapsed && currentUser && (
          <div
            className="
              rounded-xl
              border border-white/10
              bg-white/10
              px-3 py-3
              backdrop-blur-sm
            "
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-100/70">
              Logged in as
            </div>

            <div className="mt-1 truncate text-xs font-semibold text-white">
              {currentUser.name || 'Patient'}
            </div>
          </div>
        )}

        {/* =================================================
            LOGOUT
        ================================================== */}
        <button
          onClick={logout}
          title={collapsed ? 'Logout' : undefined}
          className={`
            group
            w-full
            flex items-center gap-3
            rounded-xl
            px-3 py-3
            text-sm font-medium
            text-red-100
            transition-all duration-200
            hover:bg-red-500/15
            hover:text-white
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <LogOut
            className="
              h-[18px] w-[18px]
              shrink-0
              text-red-200
              group-hover:text-red-100
            "
          />

          {!collapsed && <span>Logout</span>}
        </button>

        {/* =================================================
            COLLAPSE / EXPAND
        ================================================== */}
        <button
          onClick={onToggle}
          className="
            flex w-full items-center justify-center
            rounded-xl
            border border-white/15
            bg-white/5
            py-2
            text-emerald-100
            transition-all duration-200
            hover:border-white/25
            hover:bg-white/10
            hover:text-white
          "
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
};

export default PatientSidebar;
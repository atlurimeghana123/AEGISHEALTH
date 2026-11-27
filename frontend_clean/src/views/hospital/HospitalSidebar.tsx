import React from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Siren,
  Stethoscope,
  Users,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

interface HospitalSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export const HospitalSidebar: React.FC<HospitalSidebarProps> = ({
  collapsed = false,
  onToggle,
}) => {
  const { currentRoute, navigate, logout, currentUser } = useApp();

  const items = [
    {
      label: 'Dashboard',
      route: 'hospital/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Analysis',
      route: 'hospital/analysis',
      icon: BarChart3,
    },
    {
      label: 'Resources',
      route: 'hospital/resources',
      icon: Package,
    },
    {
      label: 'Doctors',
      route: 'hospital/doctors',
      icon: Stethoscope,
    },
    {
      label: 'Appointments',
      route: 'hospital/appointments',
      icon: CalendarDays,
    },
    {
      label: 'Emergencies',
      route: 'hospital/emergencies',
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
        bg-white border-r border-emerald-100
        shadow-[4px_0_20px_rgba(16,185,129,0.04)]
        transition-all duration-300
        flex flex-col
        ${collapsed ? 'w-[76px]' : 'w-[250px]'}
      `}
    >
      {/* HEADER */}
      <div
        className={`
          h-20 border-b border-emerald-100
          flex items-center
          ${collapsed ? 'justify-center' : 'px-5'}
        `}
      >
        <button
          onClick={() => navigate('hospital/dashboard')}
          className="flex items-center gap-3"
          title="Hospital Dashboard"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20">
            <Activity className="w-5 h-5" />
          </div>

          {!collapsed && (
            <div className="text-left min-w-0">
              <div className="font-extrabold text-slate-900 tracking-tight">
                AegisHealth
              </div>

              <div className="text-[10px] uppercase tracking-widest text-emerald-600 font-bold">
                Hospital Portal
              </div>
            </div>
          )}
        </button>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {!collapsed && (
          <div className="px-3 pt-2 pb-3 text-[10px] uppercase tracking-widest font-bold text-slate-400">
            Hospital Command Center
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
                w-full flex items-center gap-3
                rounded-xl px-3 py-2.5
                text-sm font-medium
                transition-all
                ${
                  active
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                }
                ${collapsed ? 'justify-center' : ''}
              `}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />

              {!collapsed && <span>{item.label}</span>}

              {!collapsed && active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* BOTTOM SECTION */}
      <div className="p-3 border-t border-emerald-100 space-y-2">
        {/* CURRENT HOSPITAL */}
        {!collapsed && currentUser && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white text-emerald-600 flex items-center justify-center border border-emerald-100">
                <Building2 className="w-4 h-4" />
              </div>

              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-emerald-600 font-bold">
                  Logged in as
                </div>

                <div className="text-xs font-semibold text-slate-700 truncate">
                  {currentUser.name || 'Hospital'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* AUDITS */}
        <button
          onClick={() => navigate('hospital/dashboard')}
          className={`
            w-full flex items-center gap-3
            rounded-xl px-3 py-2.5
            text-sm text-slate-500
            hover:bg-slate-50 hover:text-slate-800
            transition-colors
            ${collapsed ? 'justify-center' : ''}
          `}
          title={collapsed ? 'Hospital Overview' : undefined}
        >
          <ClipboardList className="w-[18px] h-[18px]" />

          {!collapsed && <span>Hospital Overview</span>}
        </button>

        {/* LOGOUT */}
        <button
          onClick={logout}
          title={collapsed ? 'Logout' : undefined}
          className={`
            w-full flex items-center gap-3
            rounded-xl px-3 py-2.5
            text-sm font-medium
            text-red-500
            hover:bg-red-50 hover:text-red-600
            transition-colors
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <LogOut className="w-[18px] h-[18px]" />

          {!collapsed && <span>Logout</span>}
        </button>

        {/* COLLAPSE */}
        <button
          onClick={onToggle}
          className="
            w-full flex items-center justify-center
            rounded-xl py-2
            border border-slate-200
            text-slate-400
            hover:text-emerald-600
            hover:border-emerald-200
            transition-colors
          "
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
};
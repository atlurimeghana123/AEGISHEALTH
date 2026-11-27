import React from 'react';

import {
  Activity,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Bot,
  LayoutDashboard,
  LogOut,
  Map,
  Package,
  Siren,
  Users,
  Zap,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export const AdminSidebar: React.FC<
  AdminSidebarProps
> = ({
  collapsed = false,
  onToggle,
}) => {
  const {
    currentRoute,
    navigate,
    logout,
  } = useApp();

  /* =======================================================
     ADMIN NAVIGATION ITEMS
     ======================================================= */

  const items = [
    {
      label: 'Dashboard',
      route: 'admin/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'Network',
      route: 'admin/network',
      icon: Map,
    },
    {
      label: 'Hospitals',
      route: 'admin/hospitals',
      icon: Building2,
    },
    {
      label: 'Resources',
      route: 'admin/resources',
      icon: Package,
    },
    {
      label: 'Patients',
      route: 'admin/patients',
      icon: Users,
    },
    {
      label: 'Emergencies',
      route: 'admin/emergencies',
      icon: Siren,
    },
    {
      label: 'AI Analytics',
      route: 'admin/ai',
      icon: Bot,
    },
    {
      label: 'Events',
      route: 'admin/events',
      icon: Zap,
    },
    {
      label: 'Audits',
      route: 'admin/audits',
      icon: ClipboardList,
    },
  ];

  /* =======================================================
     ACTIVE ROUTE
     ======================================================= */

  const isActive = (
    route: string
  ) => {
    if (
      route ===
      'admin/dashboard'
    ) {
      return (
        currentRoute ===
          'admin/dashboard' ||
        currentRoute ===
          'admin/intelligence'
      );
    }

    return currentRoute === route;
  };

  /* =======================================================
     LOGOUT
     ======================================================= */

  const handleLogout = () => {
    /*
     * Use the existing authentication logic
     * from AppContext.
     *
     * AppContext.logout() already:
     * - removes aegis_token
     * - removes aegis_user
     * - removes aegis_auth
     * - removes aegis_view
     * - sets authentication to false
     * - returns the application to landing
     */
    logout();
  };

  /* =======================================================
     SIDEBAR
     ======================================================= */

  return (
    <aside
      className={`
        sticky top-0 h-screen shrink-0
        bg-white border-r border-emerald-100
        shadow-[4px_0_20px_rgba(16,185,129,0.04)]
        transition-all duration-300
        flex flex-col
        ${collapsed
          ? 'w-[76px]'
          : 'w-[240px]'}
      `}
    >

      {/* =================================================
          BRAND
          ================================================= */}

      <div
        className={`
          h-20 border-b border-emerald-100
          flex items-center
          ${
            collapsed
              ? 'justify-center'
              : 'px-5'
          }
        `}
      >
        <button
          onClick={() =>
            navigate(
              'admin/dashboard'
            )
          }
          className="flex items-center gap-3"
        >

          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20">

            <Activity className="w-5 h-5" />

          </div>

          {!collapsed && (
            <div className="text-left">

              <div className="font-extrabold text-slate-900 tracking-tight">
                AegisHealth
              </div>

              <div className="text-[10px] uppercase tracking-widest text-emerald-600 font-bold">
                Intelligence
              </div>

            </div>
          )}

        </button>
      </div>

      {/* =================================================
          NAVIGATION
          ================================================= */}

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">

        {!collapsed && (
          <div className="px-3 pt-2 pb-3 text-[10px] uppercase tracking-widest font-bold text-slate-400">
            Command Center
          </div>
        )}

        {items.map(
          (item) => {
            const Icon =
              item.icon;

            const active =
              isActive(
                item.route
              );

            return (
              <button
                key={
                  item.route
                }
                onClick={() =>
                  navigate(
                    item.route
                  )
                }
                title={
                  collapsed
                    ? item.label
                    : undefined
                }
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
                  ${
                    collapsed
                      ? 'justify-center'
                      : ''
                  }
                `}
              >

                <Icon className="w-[18px] h-[18px] shrink-0" />

                {!collapsed && (
                  <span>
                    {item.label}
                  </span>
                )}

                {!collapsed &&
                  active && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
                  )}

              </button>
            );
          }
        )}

      </nav>

      {/* =================================================
          BOTTOM ACTIONS
          ================================================= */}

      <div className="p-3 border-t border-emerald-100 space-y-2">

        {/* -----------------------------------------------
            SETTINGS & AUDITS
            ----------------------------------------------- */}

        <button
          onClick={() =>
            navigate(
              'admin/audits'
            )
          }
          className={`
            w-full flex items-center gap-3
            rounded-xl px-3 py-2.5
            text-sm text-slate-500
            hover:bg-slate-50
            hover:text-slate-800
            transition-colors
            ${
              collapsed
                ? 'justify-center'
                : ''
            }
          `}
          title={
            collapsed
              ? 'Settings & Audits'
              : undefined
          }
        >

          <ClipboardList className="w-[18px] h-[18px]" />

          {!collapsed && (
            <span>
              Settings & Audits
            </span>
          )}

        </button>

        {/* -----------------------------------------------
            LOGOUT
            ----------------------------------------------- */}

        <button
          onClick={
            handleLogout
          }
          className={`
            w-full flex items-center gap-3
            rounded-xl px-3 py-2.5
            text-sm
            text-red-500
            hover:bg-red-50
            hover:text-red-600
            transition-all
            ${
              collapsed
                ? 'justify-center'
                : ''
            }
          `}
          title={
            collapsed
              ? 'Logout'
              : undefined
          }
        >

          <LogOut className="w-[18px] h-[18px] shrink-0" />

          {!collapsed && (
            <span>
              Logout
            </span>
          )}

        </button>

        {/* -----------------------------------------------
            COLLAPSE
            ----------------------------------------------- */}

        <button
          onClick={
            onToggle
          }
          className="
            w-full flex items-center justify-center
            rounded-xl py-2
            border border-slate-200
            text-slate-400
            hover:text-emerald-600
            hover:border-emerald-200
            transition-colors
          "
          title={
            collapsed
              ? 'Expand sidebar'
              : 'Collapse sidebar'
          }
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


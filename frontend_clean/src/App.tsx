import React, { useEffect, useState } from 'react';

import {
  AppProvider,
  useApp,
} from './context/AppContext';

import { Navbar } from './components/Navbar';

import {
  PipelineExecutionModal,
} from './components/PipelineExecutionModal';

import {
  NotificationDrawer,
} from './components/NotificationDrawer';

/* =========================================================
   HOSPITAL VIEWS
   ========================================================= */

import {
  HospitalDashboard,
} from './views/hospital/HospitalDashboard';

import {
  HospitalAnalysis,
} from './views/hospital/HospitalAnalysis';

import {
  HospitalResources,
} from './views/hospital/HospitalResources';

import {
  HospitalDoctors,
} from './views/hospital/HospitalDoctors';

import {
  HospitalAppointments,
} from './views/hospital/HospitalAppointments';

import {
  HospitalEmergencies,
} from './views/hospital/HospitalEmergencies';

/* =========================================================
   HOSPITAL SIDEBAR
   ========================================================= */

import {
  HospitalSidebar,
} from './views/hospital/HospitalSidebar';

/* =========================================================
   PATIENT VIEWS
   ========================================================= */

import {
  PatientDashboard,
} from './views/patient/PatientDashboard';

import {
  PatientHospitals,
} from './views/patient/PatientHospitals';

import {
  PatientAppointments,
} from './views/patient/PatientAppointments';

/*
 * NEW:
 * Separate Consultation History page.
 */
import ConsultationHistory from './views/patient/ConsultationHistory';

import {
  PatientEmergency,
} from './views/patient/PatientEmergency';

import {
  PatientPrescriptions,
} from './views/patient/PatientPrescriptions';

/* =========================================================
   PATIENT SIDEBAR
   ========================================================= */

import {
  PatientSidebar,
} from './views/patient/PatientSidebar';

/* =========================================================
   SUPERADMIN VIEWS
   ========================================================= */

import {
  AdminDashboard,
} from './views/admin/AdminDashboard';

import {
  AdminNetwork,
} from './views/admin/AdminNetwork';

import {
  AdminHospitals,
} from './views/admin/AdminHospitals';

import {
  AdminResources,
} from './views/admin/AdminResources';

import {
  AdminPatients,
} from './views/admin/AdminPatients';

import {
  AdminEmergencies,
} from './views/admin/AdminEmergencies';

import {
  AdminAIAnalytics,
} from './views/admin/AdminAIAnalytics';

import {
  AdminEvents,
} from './views/admin/AdminEvents';

import {
  AdminOperations,
} from './views/admin/AdminOperations';

import {
  AdminAudits,
} from './views/admin/AdminAudits';

import {
  AdminSidebar,
} from './views/admin/AdminSidebar';

/* =========================================================
   PUBLIC / AUTH VIEWS
   ========================================================= */

import {
  LandingPage,
} from './views/LandingPage';

import {
  LoginPage,
} from './views/auth/LoginPage';

import {
  SignupPage,
} from './views/auth/SignupPage';

import {
  PatientAIChatbot,
} from './components/PatientAIChatbot';

/* =========================================================
   TYPES
   ========================================================= */

type AppRole =
  | 'PATIENT'
  | 'HOSPITAL'
  | 'SUPERADMIN';

/* =========================================================
   PUBLIC ROUTES
   ========================================================= */

const PUBLIC_ROUTES = [
  'landing',
  'login',
  'signup',
];

/* =========================================================
   ROUTE AUTHORIZATION
   ========================================================= */

const isRouteAllowed = (
  route: string,
  role: AppRole
) => {

  /*
   * Public routes are available
   * without authentication.
   */

  if (
    PUBLIC_ROUTES.includes(route)
  ) {
    return true;
  }

  /*
   * SUPERADMIN can access:
   *
   * admin/*
   * hospital/*
   *
   * This preserves the existing behavior
   * of your application.
   */

  if (
    role === 'SUPERADMIN'
  ) {
    return (
      route.startsWith('admin/') ||
      route.startsWith('hospital/')
    );
  }

  /*
   * PATIENT can access patient/*
   * HOSPITAL can access hospital/*
   */

  return route.startsWith(
    `${role.toLowerCase()}/`
  );
};

/* =========================================================
   HOME ROUTE BY ROLE
   ========================================================= */

const homeRouteFor = (
  role: AppRole
) => {

  if (
    role === 'PATIENT'
  ) {
    return 'patient/dashboard';
  }

  if (
    role === 'HOSPITAL'
  ) {
    return 'hospital/dashboard';
  }

  return 'admin/dashboard';
};

/* =========================================================
   ADMIN LAYOUT
   ========================================================= */

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<
  AdminLayoutProps
> = ({
  children,
}) => {

  const [
    collapsed,
    setCollapsed,
  ] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">

      {/* =================================================
          ADMIN SIDEBAR
          ================================================= */}

      <AdminSidebar
        collapsed={collapsed}
        onToggle={() =>
          setCollapsed(
            (value) => !value
          )
        }
      />

      {/* =================================================
          ADMIN CONTENT
          ================================================= */}

      <div className="flex-1 min-w-0 flex flex-col">

        <main className="flex-1 min-w-0">
          {children}
        </main>

      </div>
    </div>
  );
};

/* =========================================================
   HOSPITAL LAYOUT
   ========================================================= */

interface HospitalLayoutProps {
  children: React.ReactNode;
}

const HospitalLayout: React.FC<
  HospitalLayoutProps
> = ({
  children,
}) => {

  const [
    collapsed,
    setCollapsed,
  ] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">

      {/* =================================================
          HOSPITAL SIDEBAR
          ================================================= */}

      <HospitalSidebar
        collapsed={collapsed}
        onToggle={() =>
          setCollapsed(
            (value) => !value
          )
        }
      />

      {/* =================================================
          HOSPITAL CONTENT
          ================================================= */}

      <div className="flex-1 min-w-0 flex flex-col">

        {/* =================================================
            MAIN HOSPITAL CONTENT
            ================================================= */}

        <main className="flex-1 min-w-0">
          {children}
        </main>

        {/* =================================================
            PIPELINE MODAL
            ================================================= */}

        <PipelineExecutionModal />

        {/* =================================================
            NOTIFICATIONS
            ================================================= */}

        <NotificationDrawer />

        {/* =================================================
            FOOTER
            ================================================= */}

        <footer className="border-t border-emerald-100 bg-white py-3 px-6 text-xs text-slate-500">

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">

            <div className="flex items-center gap-3">

              <span className="flex items-center gap-1.5 text-emerald-600">

                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />

                Hospital Portal Online

              </span>

              <span>•</span>

              <span>
                AegisHealth Hospital Command Center
              </span>

            </div>

            <div className="text-[11px]">
              Event-Conditioned AI-Driven Healthcare Intelligence
            </div>

          </div>

        </footer>

      </div>
    </div>
  );
};

/* =========================================================
   PATIENT LAYOUT
   ========================================================= */

interface PatientLayoutProps {
  children: React.ReactNode;
}

const PatientLayout: React.FC<
  PatientLayoutProps
> = ({
  children,
}) => {

  const [
    collapsed,
    setCollapsed,
  ] = useState(() => window.matchMedia('(max-width: 767px)').matches);

  useEffect(() => {
    const mobileViewport = window.matchMedia('(max-width: 767px)');
    const updateSidebarForViewport = () => {
      setCollapsed(mobileViewport.matches);
    };

    mobileViewport.addEventListener('change', updateSidebarForViewport);
    return () => {
      mobileViewport.removeEventListener('change', updateSidebarForViewport);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">

      {/* =================================================
          PATIENT SIDEBAR
          ================================================= */}

      <PatientSidebar
        collapsed={collapsed}
        onToggle={() =>
          setCollapsed(
            (value) => !value
          )
        }
      />

      {/* =================================================
          PATIENT CONTENT
          ================================================= */}

      <div className="flex-1 min-w-0 flex flex-col">

        {/* =================================================
            MAIN PATIENT CONTENT
            ================================================= */}

        <main className="flex-1 min-w-0">
          {children}
        </main>

        {/* =================================================
            NOTIFICATIONS
            ================================================= */}

        <NotificationDrawer />

        {/* =================================================
            PATIENT AI CHATBOT
            ================================================= */}

        <PatientAIChatbot />

        {/* =================================================
            FOOTER
            ================================================= */}

        <footer className="border-t border-emerald-100 bg-white py-3 px-6 text-xs text-slate-500">

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">

            <div className="flex items-center gap-3">

              <span className="flex items-center gap-1.5 text-emerald-600">

                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />

                Patient Portal Online

              </span>

              <span>•</span>

              <span>
                AegisHealth Patient Care Portal
              </span>

            </div>

            <div className="text-[11px]">
              AI-Powered Healthcare Resource Management
            </div>

          </div>

        </footer>

      </div>
    </div>
  );
};

/* =========================================================
   APP CONTENT
   ========================================================= */

const AppContent: React.FC = () => {

  const {
    currentRoute,
    activeEvent,
    resources,
    isAuthenticated,
    currentUser,
    navigate,
  } = useApp();

  /* =======================================================
     NETWORK RESOURCE TOTALS
     ======================================================= */

  const totalBeds =
    Object.values(
      resources
    ).reduce(
      (acc, r) =>
        acc +
        r.totalGeneralBeds,
      0
    );

  const freeBeds =
    Object.values(
      resources
    ).reduce(
      (acc, r) =>
        acc +
        r.generalBeds,
      0
    );

  /* =======================================================
     PUBLIC LANDING PAGE
     ======================================================= */

  if (
    currentRoute ===
    'landing'
  ) {
    return (
      <LandingPage />
    );
  }

  /* =======================================================
     SIGNUP
     ======================================================= */

  if (
    currentRoute ===
    'signup'
  ) {

    /*
     * If the user is already authenticated,
     * redirect them to their own portal.
     */

    if (
      isAuthenticated
    ) {
      return (
        <AuthenticatedRedirect
          navigate={navigate}
          route={homeRouteFor(
            currentUser.role
          )}
        />
      );
    }

    return (
      <SignupPage />
    );
  }

  /* =======================================================
     LOGIN
     ======================================================= */

  if (
    currentRoute ===
    'login'
  ) {

    /*
     * Authenticated users should not stay
     * on the login page.
     */

    if (
      isAuthenticated
    ) {
      return (
        <AuthenticatedRedirect
          navigate={navigate}
          route={homeRouteFor(
            currentUser.role
          )}
        />
      );
    }

    return (
      <LoginPage />
    );
  }

  /* =======================================================
     UNAUTHENTICATED FALLBACK
     ======================================================= */

  if (
    !isAuthenticated
  ) {
    return (
      <LoginPage />
    );
  }

  /* =======================================================
     ROLE SECURITY
     ======================================================= */

  if (
    !isRouteAllowed(
      currentRoute,
      currentUser.role
    )
  ) {
    return (
      <AuthenticatedRedirect
        navigate={navigate}
        route={homeRouteFor(
          currentUser.role
        )}
      />
    );
  }

  /* =======================================================
     CURRENT VIEW
     ======================================================= */

  const renderCurrentView =
    () => {

      switch (
        currentRoute
      ) {

        /* ================================================
           PUBLIC
           ================================================ */

        case 'landing':
          return (
            <LandingPage />
          );

        case 'login':
          return (
            <LoginPage />
          );

        case 'signup':
          return (
            <SignupPage />
          );

        /* ================================================
           HOSPITAL
           ================================================ */

        case 'hospital/dashboard':
          return (
            <HospitalDashboard />
          );

        case 'hospital/analysis':
          return (
            <HospitalAnalysis />
          );

        case 'hospital/resources':
          return (
            <HospitalResources />
          );

        case 'hospital/doctors':
          return (
            <HospitalDoctors />
          );

        case 'hospital/appointments':
          return (
            <HospitalAppointments />
          );

        case 'hospital/emergencies':
          return (
            <HospitalEmergencies />
          );

        /* ================================================
           PATIENT
           ================================================ */

        case 'patient/dashboard':
          return (
            <PatientDashboard />
          );

        case 'patient/hospitals':
          return (
            <PatientHospitals />
          );

        case 'patient/appointments':
          return (
            <PatientAppointments />
          );

        /*
         * ==================================================
         * CONSULTATION HISTORY
         * ==================================================
         *
         * This is intentionally a separate page from
         * PatientAppointments.
         *
         * Sidebar:
         *
         * Consultation History
         *          ↓
         * patient/consultation-history
         *          ↓
         * ConsultationHistory
         *
         * It uses the shared appointments state from
         * AppContext, so newly created appointments can
         * appear here automatically.
         */

        case 'patient/consultation-history':
          return (
            <ConsultationHistory />
          );

        case 'patient/emergency':
          return (
            <PatientEmergency />
          );

        case 'patient/prescriptions':
          return (
            <PatientPrescriptions />
          );

        /* ================================================
           SUPERADMIN
           ================================================ */

        case 'admin/dashboard':
          return (
            <AdminDashboard />
          );

        /*
         * Backward compatibility:
         * Your previous application used
         * admin/intelligence for the admin dashboard.
         */

        case 'admin/intelligence':
          return (
            <AdminDashboard />
          );

        /* -----------------------------------------------
           Network
           ----------------------------------------------- */

        case 'admin/network':
          return (
            <AdminNetwork />
          );

        /* -----------------------------------------------
           Hospitals
           ----------------------------------------------- */

        case 'admin/hospitals':
          return (
            <AdminHospitals />
          );

        /* -----------------------------------------------
           Resources
           ----------------------------------------------- */

        case 'admin/resources':
          return (
            <AdminResources />
          );

        /* -----------------------------------------------
           Patients
           ----------------------------------------------- */

        case 'admin/patients':
          return (
            <AdminPatients />
          );

        /* -----------------------------------------------
           Emergencies
           ----------------------------------------------- */

        case 'admin/emergencies':
          return (
            <AdminEmergencies />
          );

        /* -----------------------------------------------
           AI Analytics
           ----------------------------------------------- */

        case 'admin/ai':
          return (
            <AdminAIAnalytics />
          );

        case 'admin/ai-analytics':
          return (
            <AdminAIAnalytics />
          );

        /* -----------------------------------------------
           Events
           ----------------------------------------------- */

        case 'admin/events':
          return (
            <AdminEvents />
          );

        /* -----------------------------------------------
           Operations
           ----------------------------------------------- */

        case 'admin/operations':
          return (
            <AdminOperations section="network" />
          );

        /* -----------------------------------------------
           Audits
           ----------------------------------------------- */

        case 'admin/audits':
          return (
            <AdminAudits />
          );

        /*
         * Backward compatibility:
         * Existing route from the previous version.
         */

        case 'admin/audit':
          return (
            <AdminAudits />
          );

        /* ================================================
           UNKNOWN
           ================================================ */

        default:
          return (
            <NotFoundRedirect
              navigate={navigate}
              role={currentUser.role}
            />
          );
      }
    };

  /* =======================================================
     SUPERADMIN APPLICATION SHELL
     ======================================================= */

  if (
    currentRoute.startsWith(
      'admin/'
    )
  ) {

    return (
      <AdminLayout>

        {renderCurrentView()}

        <PipelineExecutionModal />

        <NotificationDrawer />

        <PatientAIChatbot />

      </AdminLayout>
    );
  }

  /* =======================================================
     HOSPITAL APPLICATION SHELL
     ======================================================= */

  if (
    currentRoute.startsWith(
      'hospital/'
    )
  ) {

    return (
      <HospitalLayout>

        {renderCurrentView()}

      </HospitalLayout>
    );
  }

  /* =======================================================
     PATIENT APPLICATION SHELL
     ======================================================= */

  if (
    currentRoute.startsWith(
      'patient/'
    )
  ) {

    return (
      <PatientLayout>

        {renderCurrentView()}

      </PatientLayout>
    );
  }

  /* =======================================================
     FALLBACK APPLICATION SHELL
     ======================================================= */

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-sky-500 selection:text-white">

      {/* =================================================
          TOP NAVBAR
          ================================================= */}

      <Navbar />

      {/* =================================================
          MAIN CONTENT
          ================================================= */}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">

        {renderCurrentView()}

      </main>

      {/* =================================================
          PIPELINE MODAL
          ================================================= */}

      <PipelineExecutionModal />

      {/* =================================================
          NOTIFICATIONS
          ================================================= */}

      <NotificationDrawer />

      {/* =================================================
          PATIENT AI CHATBOT
          ================================================= */}

      <PatientAIChatbot />

      {/* =================================================
          FOOTER
          ================================================= */}

      <footer className="border-t border-slate-900 bg-slate-950/80 backdrop-blur py-4 px-6 text-xs text-slate-500 font-mono">

        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">

          <div className="flex items-center gap-3">

            <span className="flex items-center gap-1.5 text-emerald-400">

              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />

              Platform Online

            </span>

            <span>•</span>

            <span>
              Network Bed Supply:{' '}

              <strong className="text-slate-300">

                {freeBeds} / {totalBeds}

              </strong>

            </span>

            <span>•</span>

            <span>
              Crisis State:{' '}

              <strong
                className={
                  activeEvent
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }
              >

                {activeEvent
                  ? activeEvent.title
                  : 'Baseline Normal'}

              </strong>

            </span>

          </div>

          <div className="text-[11px] text-slate-500">

            Event-Conditioned AI-Driven Healthcare Intelligence
            {' • '}
            Production Node v2.4

          </div>

        </div>

      </footer>

    </div>
  );
};

/* =========================================================
   REDIRECT COMPONENT
   ========================================================= */

const AuthenticatedRedirect: React.FC<{
  navigate: (
    route: string
  ) => void;

  route: string;
}> = ({
  navigate,
  route,
}) => {

  useEffect(() => {

    navigate(route);

  }, [
    navigate,
    route,
  ]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">

      Redirecting...

    </div>
  );
};

/* =========================================================
   NOT FOUND REDIRECT
   ========================================================= */

const NotFoundRedirect: React.FC<{
  navigate: (
    route: string
  ) => void;

  role: AppRole;
}> = ({
  navigate,
  role,
}) => {

  const route =
    homeRouteFor(role);

  useEffect(() => {

    navigate(route);

  }, [
    navigate,
    route,
  ]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">

      Redirecting to your portal...

    </div>
  );
};

/* =========================================================
   APP ROOT
   ========================================================= */

export default function App() {

  return (
    <AppProvider>

      <AppContent />

    </AppProvider>
  );
}
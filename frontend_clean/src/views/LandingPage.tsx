import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { HospitalRegistrationModal } from './auth/HospitalRegistrationModal';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  BedDouble,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Cpu,
  HeartPulse,
  Lock,
  MapPin,
  Menu,
  Network,
  PlusCircle,
  Shield,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';

type LandingTab =
  | 'OVERVIEW'
  | 'PURPOSE'
  | 'FEATURES'
  | 'ROLES'
  | 'HOSPITALS'
  | 'ARCHITECTURE';

const hospitalImages = [
  'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
];

const heroSlides = [
  {
    image:
      'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=1600&q=90',
    title: 'Connected Hospitals',
    subtitle: 'Better Outcomes',
  },
  {
    image:
      'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1600&q=90',
    title: 'Smarter Healthcare',
    subtitle: 'Stronger Communities',
  },
  {
    image:
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1600&q=90',
    title: 'Coordinated Patient Care',
    subtitle: 'Connected Through Technology',
  },
];

export const LandingPage: React.FC = () => {
  const {
    activeEvent,
    hospitals,
    resources,
    audits,
    isAuthenticated,
    currentUser,
    navigate,
    goToLogin,
  } = useApp();

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<LandingTab>('OVERVIEW');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const totalBeds = Object.values(resources).reduce(
    (total, resource) => total + resource.totalGeneralBeds,
    0
  );

  const freeBeds = Object.values(resources).reduce(
    (total, resource) => total + resource.generalBeds,
    0
  );

  const totalICU = Object.values(resources).reduce(
    (total, resource) => total + resource.totalIcuBeds,
    0
  );

  const freeICU = Object.values(resources).reduce(
    (total, resource) => total + resource.icuBeds,
    0
  );

  const approvedHospitals = hospitals.filter(
    (hospital) => hospital.status === 'APPROVED'
  );

  const pendingHospitals = hospitals.filter(
    (hospital) => hospital.status === 'PENDING'
  );

  const openSection = (section: LandingTab) => {
    setActiveTab(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToDashboard = () => {
    if (!currentUser) return;

    if (currentUser.role === 'PATIENT') {
      navigate('patient/dashboard');
    } else if (currentUser.role === 'HOSPITAL') {
      navigate('hospital/dashboard');
    } else {
      navigate('admin/dashboard');
    }
  };

  const navigationItems: { label: string; value: LandingTab }[] = [
    { label: 'Home', value: 'OVERVIEW' },
    { label: 'Purpose', value: 'PURPOSE' },
    { label: 'Core Features', value: 'FEATURES' },
    { label: 'Hospitals', value: 'HOSPITALS' },
    { label: 'Architecture', value: 'ARCHITECTURE' },
  ];

  const features = [
    {
      icon: Cpu,
      title: 'AI-Powered Predictions',
      description:
        'Analyze available event and resource information to help anticipate changing hospital demand.',
    },
    {
      icon: BarChart3,
      title: 'Real-Time Resource Tracking',
      description:
        'Review available general beds, ICU capacity, and other configured hospital resources.',
    },
    {
      icon: Zap,
      title: 'Automated Policy Execution',
      description:
        'Coordinate configured response workflows and resource management policies.',
    },
    {
      icon: ShieldCheck,
      title: 'Secure & Controlled Access',
      description:
        'Provide role-based access to the platform’s patient, hospital, and administration workspaces.',
    },
    {
      icon: Network,
      title: 'Connected Hospital Network',
      description:
        'Bring hospital information and resource monitoring together in one interface.',
    },
    {
      icon: Stethoscope,
      title: 'Patient Care Services',
      description:
        'Access hospital discovery, appointments, prescriptions, and available patient services.',
    },
  ];

  const portalCards = [
    {
      title: 'SuperAdmin Portal',
      subtitle: 'Regional Coordination',
      description:
        'Review hospital registrations, monitor regional resources, manage incident scenarios, and inspect audit records.',
      icon: Shield,
      tone: 'amber',
      action: () => goToLogin('SUPERADMIN'),
      buttonText: 'SuperAdmin Login',
    },
    {
      title: 'Hospital Operations',
      subtitle: 'Hospital Administrators',
      description:
        'Manage facility resources, doctor availability, appointments, and hospital operations.',
      icon: Building2,
      tone: 'blue',
      action: () => goToLogin('HOSPITAL'),
      buttonText: 'Hospital Login',
    },
    {
      title: 'Patient Care Portal',
      subtitle: 'Patients & Citizens',
      description:
        'Explore hospitals, manage appointments, access prescriptions, and find patient services.',
      icon: UserCheck,
      tone: 'green',
      action: () => goToLogin('PATIENT'),
      buttonText: 'Patient Login',
    },
  ];

  const portalTones: Record<
    string,
    { icon: string; border: string; arrow: string }
  > = {
    amber: {
      icon: 'bg-amber-100 text-amber-600 ring-amber-200',
      border: 'border-amber-200 hover:border-amber-400',
      arrow: 'bg-amber-500 text-white',
    },
    blue: {
      icon: 'bg-sky-100 text-sky-600 ring-sky-200',
      border: 'border-sky-200 hover:border-sky-400',
      arrow: 'bg-sky-600 text-white',
    },
    green: {
      icon: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
      border: 'border-emerald-200 hover:border-emerald-400',
      arrow: 'bg-emerald-700 text-white',
    },
  };

  const renderHospitalGrid = () => (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {hospitals.map((hospital, index) => {
        const resource = resources[hospital.id];
        const approved = hospital.status === 'APPROVED';

        return (
          <article
            key={hospital.id}
            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
          >
            <div className="relative h-40 overflow-hidden bg-emerald-50">
              <img
                src={hospitalImages[index % hospitalImages.length]}
                alt={`Hospital facility representing ${hospital.name}`}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span
                className={`absolute right-3 top-3 rounded-lg px-3 py-1.5 text-[10px] font-extrabold tracking-wide shadow-sm ${
                  approved
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {hospital.status}
              </span>
            </div>

            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
                {hospital.hospitalCode}
              </p>

              <h3 className="mt-1 min-h-12 text-sm font-extrabold leading-5 text-slate-900">
                {hospital.name}
              </h3>

              <p className="mt-1 text-xs text-slate-500">{hospital.tier}</p>

              <div className="mt-3 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                <MapPin
                  size={14}
                  className="mt-0.5 shrink-0 text-emerald-700"
                />
                <span className="line-clamp-2">
                  {hospital.address || 'Location details unavailable'}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#f3f8f4] p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                    <BedDouble size={13} />
                    General beds
                  </div>
                  <p className="mt-1 text-lg font-extrabold text-emerald-900">
                    {resource?.generalBeds ?? 0}
                    <span className="text-xs font-medium text-slate-400">
                      {' '}/ {resource?.totalGeneralBeds ?? 0}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl bg-[#f3f8f4] p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                    <HeartPulse size={13} />
                    ICU beds
                  </div>
                  <p className="mt-1 text-lg font-extrabold text-emerald-900">
                    {resource?.icuBeds ?? 0}
                    <span className="text-xs font-medium text-slate-400">
                      {' '}/ {resource?.totalIcuBeds ?? 0}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => goToLogin('HOSPITAL')}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 px-3 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-700 hover:text-white"
              >
                Hospital Login
                <ArrowRight size={14} />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderSectionContent = () => {
    switch (activeTab) {
      case 'PURPOSE':
        return (
          <section className="space-y-8">
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                Why AegisHealth?
              </p>
              <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                Smarter decisions.
                <span className="text-emerald-700"> Better coordination.</span>
              </h1>
              <p className="mt-4 leading-8 text-slate-600">
                During disasters, disease outbreaks, and other emergencies,
                hospitals may experience sudden changes in demand. AegisHealth
                brings resource information, incident monitoring, and patient
                services together to support better operational coordination.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <article className="rounded-2xl border border-rose-100 bg-white p-7 shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                  <Activity size={23} />
                </div>
                <h2 className="mt-5 text-xl font-extrabold text-slate-900">
                  The challenge
                </h2>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                  <li>• Sudden increases in emergency admissions.</li>
                  <li>• Limited visibility into available hospital resources.</li>
                  <li>• Difficulty coordinating across multiple facilities.</li>
                  <li>• Need for traceable operational decisions.</li>
                </ul>
              </article>

              <article className="rounded-2xl border border-emerald-100 bg-white p-7 shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Sparkles size={23} />
                </div>
                <h2 className="mt-5 text-xl font-extrabold text-slate-900">
                  The AegisHealth approach
                </h2>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                  <li>• Monitor configured event and resource information.</li>
                  <li>• Display hospital bed and ICU availability.</li>
                  <li>• Support coordinated operational workflows.</li>
                  <li>• Maintain records of relevant system activities.</li>
                </ul>
              </article>
            </div>

            <div className="rounded-2xl bg-emerald-900 p-7 text-white">
              <h2 className="text-xl font-extrabold">Our objective</h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-emerald-50">
                Provide a connected operational platform for administrators,
                hospital teams, and patients, with clearer resource visibility
                and coordinated access to services.
              </p>
            </div>
          </section>
        );

      case 'FEATURES':
        return (
          <section>
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                Platform capabilities
              </p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Core features built around connected care.
              </h1>
              <p className="mt-4 leading-7 text-slate-600">
                Explore the main capabilities available across the AegisHealth
                platform.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                      <Icon size={23} />
                    </div>
                    <h2 className="mt-5 font-extrabold text-slate-900">
                      {feature.title}
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm leading-6 text-emerald-950">
              <strong>Clinical note:</strong> AI predictions are decision-support
              information and should not replace qualified clinical judgment.
              Actual functionality depends on the configured services and
              available data.
            </div>
          </section>
        );

      case 'ROLES':
        return (
          <section>
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                Secure access
              </p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Choose your AegisHealth portal.
              </h1>
              <p className="mt-4 leading-7 text-slate-600">
                Select the workspace that matches your role. Your existing
                login handling and role-based navigation remain in place.
              </p>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              {portalCards.map((portal) => {
                const Icon = portal.icon;
                const tone = portalTones[portal.tone];

                return (
                  <article
                    key={portal.title}
                    className={`flex flex-col rounded-2xl border bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg ${tone.border}`}
                  >
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ${tone.icon}`}
                    >
                      <Icon size={27} />
                    </div>
                    <p className="mt-5 text-xs font-bold uppercase tracking-wide text-emerald-700">
                      {portal.subtitle}
                    </p>
                    <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                      {portal.title}
                    </h2>
                    <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">
                      {portal.description}
                    </p>
                    <button
                      type="button"
                      onClick={portal.action}
                      className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
                    >
                      {portal.buttonText}
                      <ArrowRight size={16} />
                    </button>
                  </article>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-extrabold text-slate-900">
                  Register a hospital facility
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Submit a facility through the existing hospital registration
                  workflow.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterModalOpen(true)}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                <PlusCircle size={17} />
                Register Hospital
              </button>
            </div>
          </section>
        );

      case 'HOSPITALS':
        return (
          <section>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                  Connected facilities
                </p>
                <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  Featured Hospitals
                </h1>
                <p className="mt-3 max-w-2xl leading-7 text-slate-600">
                  Explore the hospital records currently available in your
                  application, including approval status and resource counts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsRegisterModalOpen(true)}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                <PlusCircle size={17} />
                Register Hospital
              </button>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-sm text-slate-500">Total facilities</p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  {hospitals.length}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <p className="text-sm text-emerald-800">Approved</p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-900">
                  {approvedHospitals.length}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <p className="text-sm text-amber-800">Pending review</p>
                <p className="mt-2 text-3xl font-extrabold text-amber-900">
                  {pendingHospitals.length}
                </p>
              </div>
            </div>

            <div className="mt-7">
              {hospitals.length > 0 ? (
                renderHospitalGrid()
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <Building2
                    className="mx-auto text-emerald-700"
                    size={36}
                  />
                  <h2 className="mt-4 font-extrabold text-slate-900">
                    No hospitals available
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Hospital records will appear here when available.
                  </p>
                </div>
              )}
            </div>
          </section>
        );

      case 'ARCHITECTURE': {
        const steps = [
          {
            number: '01',
            title: 'Event & Resource Inputs',
            description:
              'Receive configured incident information and hospital resource data.',
            icon: Activity,
          },
          {
            number: '02',
            title: 'Inference & Analysis',
            description:
              'Evaluate available inputs using configured prediction and rules engines.',
            icon: Cpu,
          },
          {
            number: '03',
            title: 'Operational Workflows',
            description:
              'Coordinate configured resource management and response policies.',
            icon: Zap,
          },
          {
            number: '04',
            title: 'Services & Audit',
            description:
              'Present patient and hospital services and record supported system activities.',
            icon: ShieldCheck,
          },
        ];

        return (
          <section>
            <div className="max-w-3xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                System architecture
              </p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                From event information to coordinated action.
              </h1>
              <p className="mt-4 leading-7 text-slate-600">
                A high-level view of how the platform's operational
                components fit together.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <article
                    key={step.number}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold tracking-widest text-emerald-700">
                        STEP {step.number}
                      </span>
                      <Icon size={22} className="text-emerald-700" />
                    </div>
                    <h2 className="mt-5 font-extrabold text-slate-900">
                      {step.title}
                    </h2>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {step.description}
                    </p>
                  </article>
                );
              })}
            </div>

            <div className="mt-7 rounded-2xl border border-emerald-100 bg-white p-6">
              <h2 className="font-extrabold text-slate-900">
                Current network snapshot
              </h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-sm text-slate-500">General beds available</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-800">
                    {freeBeds} / {totalBeds}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">ICU beds available</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-800">
                    {freeICU} / {totalICU}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Audit entries</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">
                    {audits.length}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Incident status</p>
                  <p className="mt-1 text-lg font-extrabold text-slate-900">
                    {activeEvent ? activeEvent.title : 'Normal baseline'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'OVERVIEW':
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f7faf8] font-sans text-slate-800">
      {/* TOP NAVIGATION — preserves the reference design */}
      <header className="sticky top-0 z-50 border-b border-emerald-100/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => openSection('OVERVIEW')}
            className="flex shrink-0 items-center gap-2.5 text-left"
            aria-label="AegisHealth home"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-white sm:h-11 sm:w-11">
              <HeartPulse size={25} strokeWidth={2.5} />
            </div>
            <div>
              <span className="block text-lg font-extrabold leading-5 tracking-tight text-emerald-950 sm:text-xl">
                AegisHealth
              </span>
              <span className="hidden text-[10px] leading-4 text-slate-500 sm:block">
                Event-Conditioned AI Healthcare Resource Management
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1 xl:flex">
            {navigationItems.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => openSection(item.value)}
                className={`relative whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition ${
                  activeTab === item.value
                    ? 'text-emerald-800 after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:rounded-full after:bg-emerald-700'
                    : 'text-slate-600 hover:text-emerald-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleReturnToDashboard}
                className="flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
              >
                <Activity size={15} />
                Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => goToLogin('HOSPITAL')}
                  className="flex items-center gap-2 rounded-full border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50"
                >
                  <Building2 size={14} />
                  Hospital Login
                </button>
                <button
                  type="button"
                  onClick={() => goToLogin('PATIENT')}
                  className="flex items-center gap-2 rounded-full border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50"
                >
                  <UserCheck size={14} />
                  Patient Login
                </button>
                <button
                  type="button"
                  onClick={() => openSection('ROLES')}
                  className="flex items-center gap-2 rounded-full bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-900"
                >
                  <Lock size={13} />
                  Access Portals
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-full border border-emerald-100 p-2.5 text-emerald-900 xl:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-emerald-100 bg-white px-4 py-4 xl:hidden">
            <nav className="mx-auto grid max-w-7xl grid-cols-2 gap-2 sm:grid-cols-3">
              {navigationItems.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => openSection(item.value)}
                  className={`rounded-xl px-3 py-3 text-left text-sm font-semibold ${
                    activeTab === item.value
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleReturnToDashboard}
                  className="rounded-xl bg-emerald-700 px-3 py-3 text-left text-sm font-bold text-white"
                >
                  Return to Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => goToLogin('HOSPITAL')}
                    className="rounded-xl bg-slate-50 px-3 py-3 text-left text-sm font-semibold text-slate-700"
                  >
                    Hospital Login
                  </button>
                  <button
                    type="button"
                    onClick={() => goToLogin('PATIENT')}
                    className="rounded-xl bg-slate-50 px-3 py-3 text-left text-sm font-semibold text-slate-700"
                  >
                    Patient Login
                  </button>
                  <button
                    type="button"
                    onClick={() => openSection('ROLES')}
                    className="rounded-xl bg-emerald-700 px-3 py-3 text-left text-sm font-bold text-white"
                  >
                    Access Portals
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* ACTIVE INCIDENT NOTICE */}
      {activeEvent && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-3">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-rose-100 p-2 text-rose-700">
                <Activity size={18} />
              </div>
              <div>
                <p className="text-sm font-extrabold text-rose-900">
                  Active incident: {activeEvent.title}
                </p>
                <p className="mt-1 text-xs text-rose-800">
                  Severity: {activeEvent.severity} · Regional facilities:{' '}
                  {hospitals.length}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => goToLogin('SUPERADMIN')}
              className="flex items-center gap-2 self-start rounded-full bg-rose-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-800 sm:self-auto"
            >
              Incident Command
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      <main>
        {activeTab === 'OVERVIEW' ? (
          <>
            {/* HERO — image-led split layout from your reference */}
            <section className="relative isolate overflow-hidden border-b border-emerald-100 bg-[#f2f8f3]">
              <div className="pointer-events-none absolute -left-36 bottom-0 h-96 w-96 rounded-full bg-emerald-200/35 blur-2xl" />

              <div className="relative mx-auto grid max-w-[1440px] lg:min-h-[420px] lg:grid-cols-[0.9fr_1.1fr]">
                {/* Hero copy */}
                <div className="relative z-10 flex flex-col justify-center px-5 py-12 sm:px-8 sm:py-16 lg:px-10 lg:py-16 xl:pl-12">
                  <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-white/85 px-3.5 py-2 text-[11px] font-bold text-emerald-900 shadow-sm">
                    <Sparkles size={14} className="text-emerald-700" />
                    AI-Powered
                    <span className="text-emerald-300">•</span>
                    Real-Time
                    <span className="text-emerald-300">•</span>
                    Connected Healthcare
                  </div>

                  <h1 className="max-w-2xl text-[2.45rem] font-extrabold leading-[1.08] tracking-[-0.045em] text-[#102a32] sm:text-5xl xl:text-[3.6rem]">
                    Event-Conditioned AI-Driven
                    <span className="block text-emerald-800">
                      Healthcare Resource
                    </span>
                    Management System
                  </h1>

                  <p className="mt-5 max-w-xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                    Predict changing healthcare demand, coordinate configured
                    patient and hospital workflows, and monitor critical
                    resources across your connected hospital network.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => openSection('ROLES')}
                      className="flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:bg-emerald-900"
                    >
                      Explore Login Portals
                      <ArrowRight size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => openSection('PURPOSE')}
                      className="flex items-center gap-2 rounded-full border border-emerald-300 bg-white/80 px-5 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50"
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100">
                        <ChevronRight size={13} />
                      </span>
                      Learn More
                    </button>
                  </div>
                </div>

                {/* Hero hospital photo */}
                <div className="relative min-h-[320px] overflow-hidden sm:min-h-[400px] lg:min-h-[480px]">
                  <img
                    src="https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=1800&q=90"
                    alt="Modern hospital campus"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />

                  <div className="absolute inset-0 bg-gradient-to-r from-[#f2f8f3] via-[#f2f8f3]/45 to-transparent lg:from-[#f2f8f3] lg:via-[#f2f8f3]/10 lg:to-transparent" />

                  <div className="absolute bottom-4 left-4 right-4 grid grid-cols-3 gap-2 sm:bottom-6 sm:left-6 sm:right-6 lg:bottom-5 lg:left-4 lg:right-8">
                    <div className="rounded-xl border border-white/80 bg-white/95 p-3 shadow-lg backdrop-blur-md sm:p-4">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <Building2 size={18} />
                        <span className="hidden text-[10px] font-bold sm:inline">
                          Network
                        </span>
                      </div>
                      <p className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
                        {hospitals.length}
                      </p>
                      <p className="text-[9px] leading-4 text-slate-500 sm:text-[10px]">
                        Regional Hospitals
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/80 bg-white/95 p-3 shadow-lg backdrop-blur-md sm:p-4">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <Users size={18} />
                        <span className="hidden text-[10px] font-bold sm:inline">
                          Capacity
                        </span>
                      </div>
                      <p className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
                        {freeBeds + freeICU}
                      </p>
                      <p className="text-[9px] leading-4 text-slate-500 sm:text-[10px]">
                        Available Beds
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/80 bg-white/95 p-3 shadow-lg backdrop-blur-md sm:p-4">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <ShieldCheck size={18} />
                        <span className="hidden text-[10px] font-bold sm:inline">
                          Status
                        </span>
                      </div>
                      <p className="mt-2 text-xl font-extrabold text-slate-900 sm:text-2xl">
                        {approvedHospitals.length}
                      </p>
                      <p className="text-[9px] leading-4 text-slate-500 sm:text-[10px]">
                        Approved Facilities
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* WHY AEGISHEALTH — compact icon row */}
            <section className="bg-white px-4 py-7 sm:px-6 lg:px-10">
              <div className="mx-auto max-w-[1440px]">
                <div className="text-center">
                  <h2 className="text-xl font-extrabold tracking-tight text-[#102a32] sm:text-2xl">
                    Why AegisHealth?
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
                    Smarter decisions. Better resource allocation. Healthier communities.
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-y-5 md:grid-cols-3 xl:grid-cols-5">
                  {[
                    {
                      icon: Cpu,
                      label: 'AI-Powered',
                      second: 'Predictions',
                    },
                    {
                      icon: BarChart3,
                      label: 'Real-Time',
                      second: 'Resource Tracking',
                    },
                    {
                      icon: Zap,
                      label: 'Automated Policy',
                      second: 'Execution',
                    },
                    {
                      icon: ShieldCheck,
                      label: 'Secure &',
                      second: 'Controlled Access',
                    },
                    {
                      icon: Network,
                      label: 'Connected',
                      second: 'Hospital Network',
                    },
                  ].map((item, index) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className={`flex items-center justify-center gap-3 px-3 ${
                          index > 0 ? 'xl:border-l xl:border-emerald-100' : ''
                        }`}
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e0f5eb] text-emerald-800">
                          <Icon size={22} strokeWidth={2.4} />
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-5 text-slate-700">
                            {item.label}
                          </p>
                          <p className="text-xs leading-5 text-slate-600">
                            {item.second}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* ACCESS PORTALS + IMAGE PANEL */}
            <section className="px-4 pb-5 sm:px-6 lg:px-10">
              <div className="mx-auto max-w-[1440px] rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
                <div className="grid gap-6 xl:grid-cols-[1.8fr_0.9fr] xl:items-center">
                  <div>
                    <div className="mb-4">
                      <h2 className="text-2xl font-extrabold tracking-tight text-[#102a32] sm:text-3xl">
                        Access Portals
                      </h2>
                      <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                        Choose your role to launch the AegisHealth platform.
                      </p>
                    </div>

                    <div className="grid gap-3 md:grid-cols-3">
                      {portalCards.map((portal) => {
                        const Icon = portal.icon;
                        const tone = portalTones[portal.tone];

                        return (
                          <button
                            key={portal.title}
                            type="button"
                            onClick={portal.action}
                            className={`group flex min-h-[155px] flex-col rounded-2xl border bg-white p-4 text-left transition hover:-translate-y-1 hover:shadow-md ${tone.border}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div
                                className={`flex h-11 w-11 items-center justify-center rounded-full ring-1 ${tone.icon}`}
                              >
                                <Icon size={23} />
                              </div>
                              <span
                                className={`flex h-7 w-7 items-center justify-center rounded-full transition group-hover:translate-x-0.5 ${tone.arrow}`}
                              >
                                <ArrowRight size={15} />
                              </span>
                            </div>

                            <h3 className="mt-4 text-sm font-extrabold text-[#123c3a]">
                              {portal.title}
                            </h3>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {portal.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Compact image carousel */}
                  <div className="relative">
                    <div className="group relative h-[210px] overflow-hidden rounded-2xl bg-emerald-50 sm:h-[240px]">
                      {heroSlides.map((slide, index) => (
                        <img
                          key={slide.image}
                          src={slide.image}
                          alt={slide.title}
                          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                            activeSlide === index
                              ? 'opacity-100'
                              : 'pointer-events-none opacity-0'
                          }`}
                        />
                      ))}

                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/10 to-transparent" />

                      <div className="absolute bottom-4 left-4 right-14 text-white">
                        <p className="text-sm font-extrabold sm:text-base">
                          {heroSlides[activeSlide].title}
                        </p>
                        <p className="text-sm font-semibold">
                          {heroSlides[activeSlide].subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-label="Next hospital image"
                        onClick={() =>
                          setActiveSlide(
                            (current) => (current + 1) % heroSlides.length
                          )
                        }
                        className="absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white text-emerald-900 shadow-md transition hover:scale-105"
                      >
                        <ArrowRight size={17} />
                      </button>
                    </div>

                    <div className="mt-3 flex justify-center gap-2">
                      {heroSlides.map((slide, index) => (
                        <button
                          key={slide.image}
                          type="button"
                          aria-label={`Show image ${index + 1}`}
                          onClick={() => setActiveSlide(index)}
                          className={`h-2 rounded-full transition-all ${
                            activeSlide === index
                              ? 'w-5 bg-emerald-800'
                              : 'w-2 bg-slate-300 hover:bg-emerald-400'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* FEATURED HOSPITALS */}
            <section className="px-4 pb-10 sm:px-6 lg:px-10">
              <div className="mx-auto max-w-[1440px] rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                      <Building2 size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-extrabold tracking-tight text-[#102a32] sm:text-2xl">
                        Featured Hospitals
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        {hospitals.length} facilities. One connected network.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSection('HOSPITALS')}
                    className="flex items-center gap-2 self-start rounded-full border border-emerald-300 px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50 sm:self-auto"
                  >
                    View All Hospitals
                    <ArrowRight size={15} />
                  </button>
                </div>

                {hospitals.length > 0 ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {hospitals.slice(0, 4).map((hospital, index) => (
                      <button
                        key={hospital.id}
                        type="button"
                        onClick={() => openSection('HOSPITALS')}
                        className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md"
                      >
                        <div className="relative h-32 overflow-hidden bg-emerald-50">
                          <img
                            src={hospitalImages[index % hospitalImages.length]}
                            alt={`Hospital facility representing ${hospital.name}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <span
                            className={`absolute right-2 top-2 rounded-md px-2 py-1 text-[9px] font-extrabold ${
                              hospital.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {hospital.status}
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-extrabold leading-5 text-slate-900">
                            {hospital.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {hospital.tier}
                          </p>
                          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                            View facility
                            <ChevronRight size={14} />
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center">
                    <Building2
                      className="mx-auto text-emerald-700"
                      size={30}
                    />
                    <p className="mt-3 text-sm font-bold text-slate-800">
                      No hospital records are currently available.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* LIVE NETWORK SNAPSHOT */}
            <section className="px-4 pb-12 sm:px-6 lg:px-10">
              <div className="mx-auto max-w-[1440px] rounded-2xl bg-[#eaf5ed] p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
                      Network snapshot
                    </p>
                    <h2 className="mt-2 text-xl font-extrabold text-[#102a32] sm:text-2xl">
                      Resource availability
                    </h2>
                  </div>
                  <p className="text-xs text-slate-600">
                    Based on the resource data currently available in the app.
                  </p>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: 'General beds available',
                      value: freeBeds,
                      total: totalBeds,
                      icon: BedDouble,
                    },
                    {
                      label: 'ICU beds available',
                      value: freeICU,
                      total: totalICU,
                      icon: HeartPulse,
                    },
                    {
                      label: 'Approved hospitals',
                      value: approvedHospitals.length,
                      total: hospitals.length,
                      icon: Building2,
                    },
                    {
                      label: 'Audit entries',
                      value: audits.length,
                      total: null as number | null,
                      icon: ShieldCheck,
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <article
                        key={stat.label}
                        className="rounded-xl border border-white bg-white p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-500">
                            {stat.label}
                          </p>
                          <Icon
                            size={19}
                            className="shrink-0 text-emerald-700"
                          />
                        </div>
                        <p className="mt-3 text-2xl font-extrabold text-emerald-900">
                          {stat.value}
                          {stat.total !== null && (
                            <span className="text-sm font-semibold text-slate-400">
                              {' '}/ {stat.total}
                            </span>
                          )}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* FINAL CALL TO ACTION */}
            <section className="bg-emerald-900 px-4 py-12 text-white sm:px-6 sm:py-16">
              <div className="mx-auto max-w-4xl text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <HeartPulse size={26} />
                </div>
                <h2 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-4xl">
                  Better Care. Together.
                </h2>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-emerald-100">
                  Explore the AegisHealth platform and access the services
                  available for your role.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openSection('ROLES')}
                    className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-emerald-900 transition hover:bg-emerald-50"
                  >
                    Explore Portals
                    <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRegisterModalOpen(true)}
                    className="flex items-center gap-2 rounded-full border border-emerald-300/70 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    <PlusCircle size={16} />
                    Register Hospital
                  </button>
                </div>
              </div>
            </section>
          </>
        ) : (
          <div className="mx-auto min-h-[65vh] max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
            <div className="mb-8 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => openSection('OVERVIEW')}
                className="font-semibold hover:text-emerald-800"
              >
                Home
              </button>
              <ChevronRight size={14} />
              <span className="font-bold text-emerald-800">
                {navigationItems.find((item) => item.value === activeTab)?.label ||
                  (activeTab === 'ROLES' ? 'Access Portals' : '')}
              </span>
            </div>

            {renderSectionContent()}

            <div className="mt-12 border-t border-slate-200 pt-6">
              <button
                type="button"
                onClick={() => openSection('OVERVIEW')}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-900"
              >
                <ArrowRight className="rotate-180" size={16} />
                Back to Home
              </button>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-emerald-100 bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <button
              type="button"
              onClick={() => openSection('OVERVIEW')}
              className="flex items-start gap-3 self-start text-left"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-800 text-white">
                <HeartPulse size={22} />
              </div>
              <div>
                <p className="font-extrabold text-emerald-950">AegisHealth</p>
                <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                  Event-Conditioned AI-Driven Healthcare Resource Management
                  System.
                </p>
              </div>
            </button>

            <div>
              <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Explore
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-3">
                {navigationItems.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => openSection(item.value)}
                    className="text-xs font-medium text-slate-500 transition hover:text-emerald-800"
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => openSection('ROLES')}
                  className="text-xs font-medium text-slate-500 transition hover:text-emerald-800"
                >
                  Access Portals
                </button>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col justify-between gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-500 sm:flex-row">
            <p>
              © {new Date().getFullYear()} AegisHealth. All rights reserved.
            </p>
            <p className="flex items-center gap-1.5">
              <Clock3 size={13} />
              Connected Healthcare Resource Management
            </p>
          </div>
        </div>
      </footer>

      {/* EXISTING HOSPITAL REGISTRATION WORKFLOW */}
      <HospitalRegistrationModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onRegisteredSuccess={() => {
          setIsRegisterModalOpen(false);
          goToLogin('SUPERADMIN');
        }}
      />
    </div>
  );
};
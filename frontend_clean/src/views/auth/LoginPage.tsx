import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Hospital,
  
  HeartPulse,
  LockKeyhole,
  LogIn,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';
import { OtpVerifyPanel } from './OtpVerifyPanel';
import { AuthVisualPanel } from './AuthVisualPanel';
import { HospitalRegistrationModal } from './HospitalRegistrationModal';

type LoginRole =
  | 'PATIENT'
  | 'HOSPITAL'
  | 'SUPERADMIN';

export const LoginPage: React.FC = () => {
  const {
    loginWithCredentials,
    loginTargetRole,
    setLoginTargetRole,
    navigate,
    goToSignup,
  } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showHospitalRegistration, setShowHospitalRegistration] =
    useState(false);
  const [unverifiedEmail, setUnverifiedEmail] =
    useState<string | null>(null);

  const handleRoleChange = (role: LoginRole) => {
    setLoginTargetRole(role);
    setEmail('');
    setPassword('');
    setErrorMsg('');
    setUnverifiedEmail(null);
  };

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setErrorMsg('');
    setUnverifiedEmail(null);

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setErrorMsg(
        'Please enter your email and password.'
      );
      return;
    }

    setLoading(true);

    try {
      const result =
        await loginWithCredentials(
          normalizedEmail,
          password
        );

      if (!result.success) {
        if (
          result.code ===
          'EMAIL_NOT_VERIFIED'
        ) {
          setUnverifiedEmail(
            normalizedEmail
          );
          return;
        }

        setErrorMsg(
          result.message ||
            'Unable to sign in. Please check your credentials.'
        );

        return;
      }

      if (
        result.user &&
        result.user.role !==
          loginTargetRole
      ) {
        console.info(
          'Authenticated role:',
          result.user.role
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-white text-slate-900">
        <div className="min-h-screen flex">
          {/* LEFT VISUAL PANEL */}
          <AuthVisualPanel mode="login" />

          {/* RIGHT AUTH PANEL */}
          <main className="flex-1 min-h-screen flex items-center justify-center bg-white px-5 py-8 sm:px-8">
            <div className="w-full max-w-[470px]">
              {/* Back */}
              <button
                type="button"
                onClick={() =>
                  navigate('landing')
                }
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-emerald-700 transition mb-8"
              >
                <ArrowLeft size={17} />
                Back to overview
              </button>

              {/* Mobile logo */}
              <div className="lg:hidden flex items-center gap-3 mb-8">
                <div className="w-11 h-11 rounded-2xl bg-emerald-600 flex items-center justify-center">
                  <HeartPulse
                    size={23}
                    className="text-white"
                  />
                </div>

                <div>
                  <h1 className="font-black text-lg">
                    AegisHealth
                  </h1>

                  <p className="text-[11px] text-emerald-600 font-medium">
                    Healthcare Intelligence
                  </p>
                </div>
              </div>

              {/* Header */}
              <div className="mb-7">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 mb-5">
                  <LockKeyhole
                    size={22}
                    className="text-emerald-600"
                  />
                </div>

                <h2 className="text-3xl font-black tracking-tight text-slate-900">
                  Welcome back
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Sign in to access your AegisHealth
                  healthcare portal.
                </p>
              </div>

              {/* Main card */}
              <div className="rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 overflow-hidden">
                {/* Role selector */}
                <div className="p-5 border-b border-slate-100">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Sign in as
                  </p>

                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-50 border border-slate-100">
                    {[
                      {
                        role: 'PATIENT' as const,
                        label: 'Patient',
                        icon: User,
                      },
                      {
                        role: 'HOSPITAL' as const,
                        label: 'Hospital',
                        icon: Hospital,
                      },
                      {
                        role: 'SUPERADMIN' as const,
                        label: 'Admin',
                        icon: ShieldCheck,
                      },
                    ].map(
                      ({
                        role,
                        label,
                        icon: Icon,
                      }) => {
                        const active =
                          loginTargetRole ===
                          role;

                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() =>
                              handleRoleChange(
                                role
                              )
                            }
                            className={`h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                              active
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                                : 'text-slate-500 hover:text-emerald-700 hover:bg-white'
                            }`}
                          >
                            <Icon size={14} />
                            {label}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <form
                  onSubmit={handleSubmit}
                  className="p-6 sm:p-7 space-y-5"
                >
                  {/* OTP */}
                  {unverifiedEmail && (
                    <OtpVerifyPanel
                      email={unverifiedEmail}
                      onVerified={() => {
                        setUnverifiedEmail(null);
                        setErrorMsg('');
                      }}
                      onCancel={() =>
                        setUnverifiedEmail(null)
                      }
                    />
                  )}

                  {!unverifiedEmail && (
                    <>
                      {/* Error */}
                      {errorMsg && (
                        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                          {errorMsg}
                        </div>
                      )}

                      {/* Email */}
                      <FormInput
                        label="Email address"
                        icon={<Mail size={17} />}
                        type="email"
                        value={email}
                        onChange={setEmail}
                        placeholder="you@example.com"
                        autoComplete="email"
                      />

                      {/* Password */}
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-2">
                          Password
                        </label>

                        <div className="relative">
                          <LockKeyhole
                            size={17}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                          />

                          <input
                            type={
                              showPassword
                                ? 'text'
                                : 'password'
                            }
                            value={password}
                            onChange={(e) =>
                              setPassword(
                                e.target.value
                              )
                            }
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setShowPassword(
                                (value) =>
                                  !value
                              )
                            }
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition"
                          >
                            {showPassword ? (
                              <EyeOff size={17} />
                            ) : (
                              <Eye size={17} />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-600/20"
                      >
                        {loading ? (
                          <>
                            <Activity
                              size={18}
                              className="animate-spin"
                            />
                            Authenticating...
                          </>
                        ) : (
                          <>
                            <LogIn size={18} />
                            Sign In
                          </>
                        )}
                      </button>

                      {/* Patient signup */}
                      <div className="relative flex items-center gap-3 py-1">
                        <div className="h-px flex-1 bg-slate-100" />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          New here?
                        </span>
                        <div className="h-px flex-1 bg-slate-100" />
                      </div>

                      <button
                        type="button"
                        onClick={goToSignup}
                        className="w-full h-12 rounded-xl border border-emerald-200 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 font-bold text-sm flex items-center justify-center gap-2 transition"
                      >
                        <UserPlus size={17} />
                        Create Patient Account
                      </button>

                      {/* Hospital */}
                      <button
                        type="button"
                        onClick={() =>
                          setShowHospitalRegistration(
                            true
                          )
                        }
                        className="w-full h-11 rounded-xl border border-slate-200 text-slate-500 hover:text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50/30 text-sm font-semibold flex items-center justify-center gap-2 transition"
                      >
                        <Building2 size={16} />
                        Register a Hospital
                      </button>

                      {/* Security */}
                      <div className="flex items-center justify-center gap-2 pt-1 text-[10px] text-slate-400">
                        <ShieldCheck
                          size={13}
                          className="text-emerald-500"
                        />
                        Secure authentication with JWT
                        & role-based access
                      </div>
                    </>
                  )}
                </form>
              </div>

              <p className="text-center text-[11px] text-slate-400 mt-6">
                AegisHealth • Connected healthcare
                intelligence
              </p>
            </div>
          </main>
        </div>
      </div>

      {/* Hospital registration */}
      {showHospitalRegistration && (
        <HospitalRegistrationModal
          isOpen
          onClose={() =>
            setShowHospitalRegistration(
              false
            )
          }
        />
      )}
    </>
  );
};

/* =========================================================
   FORM INPUT
   ========================================================= */

interface FormInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  icon: React.ReactNode;
  autoComplete?: string;
}

const FormInput: React.FC<FormInputProps> = ({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  icon,
  autoComplete,
}) => {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-slate-600 mb-2">
        {label}
      </span>

      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          {icon}
        </div>

        <input
          type={type}
          value={value}
          onChange={(e) =>
            onChange(e.target.value)
          }
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition"
        />
      </div>
    </label>
  );
};

export default LoginPage;
import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';

import { useApp } from '../../context/AppContext';
import { apiUrl } from '../../utils/api';
import { OtpVerifyPanel } from './OtpVerifyPanel';
import { AuthVisualPanel } from './AuthVisualPanel';

export const SignupPage: React.FC = () => {
  const {
    navigate,
    goToLogin,
    loginWithCredentials,
  } = useApp();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    age: '',
    gender: '',
    bloodGroup: '',
    address: '',
    emergencyContact: '',
  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [errorMsg, setErrorMsg] =
    useState('');

  const [successMsg, setSuccessMsg] =
    useState('');

  const [pendingVerificationEmail, setPendingVerificationEmail] =
    useState<string | null>(null);

  const [pendingVerificationPassword, setPendingVerificationPassword] =
    useState<string | null>(null);

  const updateField = (
    field: keyof typeof form,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setErrorMsg('');
    setSuccessMsg('');

    const name = form.name.trim();
    const email =
      form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const address = form.address.trim();
    const emergencyContact =
      form.emergencyContact.trim();

    const age = Number(form.age);

    if (
      !name ||
      !email ||
      !form.password ||
      !form.confirmPassword ||
      !phone ||
      !form.age ||
      !form.gender ||
      !form.bloodGroup ||
      !address ||
      !emergencyContact
    ) {
      setErrorMsg(
        'Please complete all required fields.'
      );
      return;
    }

    if (age < 1 || age > 120) {
      setErrorMsg(
        'Please enter a valid age between 1 and 120.'
      );
      return;
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setErrorMsg(
        'Please enter a valid email address.'
      );
      return;
    }

    if (phone.length < 10) {
      setErrorMsg(
        'Please enter a valid phone number.'
      );
      return;
    }

    if (form.password.length < 8) {
      setErrorMsg(
        'Password must contain at least 8 characters.'
      );
      return;
    }

    if (
      form.password !==
      form.confirmPassword
    ) {
      setErrorMsg(
        'Passwords do not match.'
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        apiUrl('/api/auth/register/patient'),
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/json',
          },
          body: JSON.stringify({
            name,
            email,
            password:
              form.password,
            phone,
            age,
            gender:
              form.gender,
            bloodGroup:
              form.bloodGroup,
            address,
            emergencyContact,
          }),
        }
      );

      const data =
        await response
          .json()
          .catch(() => ({}));

      if (
        !response.ok ||
        data.success === false
      ) {
        setErrorMsg(
          data.message ||
            'Patient registration failed. Please try again.'
        );

        return;
      }

      setSuccessMsg(
        data.message ||
          'Patient account created successfully.'
      );

      setPendingVerificationEmail(email);
      setPendingVerificationPassword(
        form.password
      );

      setForm({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
        age: '',
        gender: '',
        bloodGroup: '',
        address: '',
        emergencyContact: '',
      });
    } catch (error) {
      console.error(
        'Patient registration error:',
        error
      );

      setErrorMsg(
        'Unable to connect to the authentication server. Make sure the Spring Boot backend is running on port 8085.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="min-h-screen flex">
        {/* LEFT VISUAL */}
        <AuthVisualPanel mode="signup" />

        {/* RIGHT FORM */}
        <main className="flex-1 min-h-screen bg-white flex justify-center px-5 py-7 sm:px-8">
          <div className="w-full max-w-[680px]">
            {/* Back */}
            <button
              type="button"
              onClick={() =>
                navigate('landing')
              }
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-emerald-700 transition mb-7"
            >
              <ArrowLeft size={17} />
              Back to overview
            </button>

            {/* Mobile brand */}
            <div className="lg:hidden flex items-center gap-3 mb-7">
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

            {/* Heading */}
            <div className="mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 mb-4">
                <UserPlus
                  size={22}
                  className="text-emerald-600"
                />
              </div>

              <h2 className="text-3xl font-black tracking-tight text-slate-900">
                Create your account
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Set up your patient profile to access
                connected healthcare services.
              </p>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-3 mb-6">
              <Step
                number="01"
                label="Personal"
                active
              />

              <div className="h-px flex-1 bg-emerald-100" />

              <Step
                number="02"
                label="Security"
                active
              />

              <div className="h-px flex-1 bg-emerald-100" />

              <Step
                number="03"
                label="Emergency"
                active
              />
            </div>

            {/* Card */}
            <div className="rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 overflow-hidden">
              {pendingVerificationEmail ? (
                <div className="p-6 sm:p-8">
                  <OtpVerifyPanel
                    email={
                      pendingVerificationEmail
                    }
                    onVerified={async () => {
                      const email =
                        pendingVerificationEmail;
                      const password =
                        pendingVerificationPassword;

                      if (!email || !password) {
                        setPendingVerificationEmail(
                          null
                        );
                        setPendingVerificationPassword(
                          null
                        );
                        setSuccessMsg(
                          'Email verified! You can now sign in.'
                        );
                        return;
                      }

                      setPendingVerificationPassword(
                        null
                      );

                      const result =
                        await loginWithCredentials(
                          email,
                          password
                        );

                      setPendingVerificationEmail(
                        null
                      );

                      if (!result.success) {
                        setSuccessMsg(
                          'Email verified! You can now sign in.'
                        );
                      }
                    }}
                    onCancel={() => {
                      setPendingVerificationEmail(
                        null
                      );
                      setPendingVerificationPassword(
                        null
                      );
                    }}
                  />
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="p-6 sm:p-8 space-y-7"
                >
                  {/* Messages */}
                  {errorMsg && (
                    <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                      {errorMsg}
                    </div>
                  )}

                  {successMsg && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4">
                      <div className="flex gap-3">
                        <CheckCircle2
                          size={20}
                          className="text-emerald-600 mt-0.5"
                        />

                        <div>
                          <p className="text-sm text-emerald-700 font-bold">
                            {successMsg}
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              goToLogin(
                                'PATIENT'
                              )
                            }
                            className="mt-2 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                          >
                            Continue to Patient Login →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Personal */}
                  <section>
                    <SectionHeader
                      number="01"
                      title="Personal Information"
                      description="Tell us a little about yourself."
                    />

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormInput
                        label="Full name"
                        icon={<User size={16} />}
                        value={form.name}
                        onChange={(v) =>
                          updateField(
                            'name',
                            v
                          )
                        }
                        placeholder="Enter your full name"
                        autoComplete="name"
                      />

                      <FormInput
                        label="Email address"
                        icon={<Mail size={16} />}
                        type="email"
                        value={form.email}
                        onChange={(v) =>
                          updateField(
                            'email',
                            v
                          )
                        }
                        placeholder="you@example.com"
                        autoComplete="email"
                      />

                      <FormInput
                        label="Phone number"
                        icon={<Phone size={16} />}
                        value={form.phone}
                        onChange={(v) =>
                          updateField(
                            'phone',
                            v
                          )
                        }
                        placeholder="10-digit mobile number"
                        autoComplete="tel"
                      />

                      <FormInput
                        label="Age"
                        type="number"
                        value={form.age}
                        onChange={(v) =>
                          updateField(
                            'age',
                            v
                          )
                        }
                        placeholder="Enter your age"
                      />

                      <SelectField
                        label="Gender"
                        value={form.gender}
                        onChange={(v) =>
                          updateField(
                            'gender',
                            v
                          )
                        }
                        options={[
                          'Female',
                          'Male',
                          'Other',
                          'Prefer not to say',
                        ]}
                      />

                      <SelectField
                        label="Blood group"
                        value={
                          form.bloodGroup
                        }
                        onChange={(v) =>
                          updateField(
                            'bloodGroup',
                            v
                          )
                        }
                        options={[
                          'A+',
                          'A-',
                          'B+',
                          'B-',
                          'AB+',
                          'AB-',
                          'O+',
                          'O-',
                        ]}
                      />
                    </div>
                  </section>

                  <Divider />

                  {/* Security */}
                  <section>
                    <SectionHeader
                      number="02"
                      title="Account Security"
                      description="Create a secure password for your account."
                    />

                    <div className="grid sm:grid-cols-2 gap-4">
                      <PasswordField
                        label="Password"
                        value={
                          form.password
                        }
                        show={
                          showPassword
                        }
                        onToggle={() =>
                          setShowPassword(
                            (v) => !v
                          )
                        }
                        onChange={(v) =>
                          updateField(
                            'password',
                            v
                          )
                        }
                      />

                      <PasswordField
                        label="Confirm password"
                        value={
                          form.confirmPassword
                        }
                        show={
                          showConfirmPassword
                        }
                        onToggle={() =>
                          setShowConfirmPassword(
                            (v) => !v
                          )
                        }
                        onChange={(v) =>
                          updateField(
                            'confirmPassword',
                            v
                          )
                        }
                      />
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
                      <ShieldCheck
                        size={14}
                        className="text-emerald-500"
                      />
                      Password must contain at least
                      8 characters.
                    </div>
                  </section>

                  <Divider />

                  {/* Emergency */}
                  <section>
                    <SectionHeader
                      number="03"
                      title="Emergency Information"
                      description="Keep essential contact information available for care coordination."
                    />

                    <div className="space-y-4">
                      <TextAreaField
                        label="Residential address"
                        icon={
                          <MapPin size={16} />
                        }
                        value={
                          form.address
                        }
                        onChange={(v) =>
                          updateField(
                            'address',
                            v
                          )
                        }
                        placeholder="Enter your residential address"
                      />

                      <FormInput
                        label="Emergency contact"
                        icon={
                          <Phone size={16} />
                        }
                        value={
                          form.emergencyContact
                        }
                        onChange={(v) =>
                          updateField(
                            'emergencyContact',
                            v
                          )
                        }
                        placeholder="Emergency contact number"
                      />
                    </div>
                  </section>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-13 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-600/20"
                  >
                    {loading ? (
                      <>
                        <Activity
                          size={18}
                          className="animate-spin"
                        />
                        Creating Account...
                      </>
                    ) : (
                      <>
                        <UserPlus size={18} />
                        Create Patient Account
                      </>
                    )}
                  </button>

                  {/* Login */}
                  <div className="text-center pt-1">
                    <span className="text-sm text-slate-400">
                      Already have an account?{' '}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        goToLogin(
                          'PATIENT'
                        )
                      }
                      className="text-sm font-bold text-emerald-600 hover:text-emerald-700"
                    >
                      Sign in
                    </button>
                  </div>

                  {/* Security footer */}
                  <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400">
                    <LockKeyhole
                      size={13}
                      className="text-emerald-500"
                    />
                    Your account information is
                    securely transmitted to the
                    authentication service.
                  </div>
                </form>
              )}
            </div>

            <p className="text-center text-[11px] text-slate-400 mt-5">
              AegisHealth • Connected healthcare
              intelligence
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

/* =========================================================
   SECTION HEADER
   ========================================================= */

interface SectionHeaderProps {
  number: string;
  title: string;
  description: string;
}

const SectionHeader: React.FC<
  SectionHeaderProps
> = ({
  number,
  title,
  description,
}) => {
  return (
    <div className="flex gap-3 mb-5">
      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[10px] font-black text-emerald-600">
        {number}
      </div>

      <div>
        <h3 className="text-sm font-black text-slate-800">
          {title}
        </h3>

        <p className="text-xs text-slate-400 mt-0.5">
          {description}
        </p>
      </div>
    </div>
  );
};

/* =========================================================
   STEP
   ========================================================= */

interface StepProps {
  number: string;
  label: string;
  active?: boolean;
}

const Step: React.FC<StepProps> = ({
  number,
  label,
  active,
}) => {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center text-[9px] font-black ${
          active
            ? 'bg-emerald-600 text-white'
            : 'bg-slate-100 text-slate-400'
        }`}
      >
        {number}
      </div>

      <span className="hidden sm:block text-[10px] font-bold text-slate-500">
        {label}
      </span>
    </div>
  );
};

/* =========================================================
   DIVIDER
   ========================================================= */

const Divider = () => (
  <div className="h-px bg-slate-100" />
);

/* =========================================================
   FORM INPUT
   ========================================================= */

interface FormInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  icon?: React.ReactNode;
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
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </div>
        )}

        <input
          type={type}
          value={value}
          onChange={(e) =>
            onChange(e.target.value)
          }
          placeholder={placeholder}
          autoComplete={
            autoComplete ?? 'off'
          }
          className={`w-full h-11 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition ${
            icon
              ? 'pl-10 pr-3'
              : 'px-3'
          }`}
        />
      </div>
    </label>
  );
};

/* =========================================================
   SELECT
   ========================================================= */

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}

const SelectField: React.FC<
  SelectFieldProps
> = ({
  label,
  value,
  onChange,
  options,
}) => {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-slate-600 mb-2">
        {label}
      </span>

      <select
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition"
      >
        <option value="">
          Select {label}
        </option>

        {options.map((option) => (
          <option
            key={option}
            value={option}
          >
            {option}
          </option>
        ))}
      </select>
    </label>
  );
};

/* =========================================================
   PASSWORD
   ========================================================= */

interface PasswordFieldProps {
  label: string;
  value: string;
  show: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}

const PasswordField: React.FC<
  PasswordFieldProps
> = ({
  label,
  value,
  show,
  onToggle,
  onChange,
}) => {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-slate-600 mb-2">
        {label}
      </span>

      <div className="relative">
        <LockKeyhole
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type={
            show ? 'text' : 'password'
          }
          value={value}
          onChange={(e) =>
            onChange(e.target.value)
          }
          placeholder="••••••••"
          autoComplete="new-password"
          className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition"
        />

        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-600 transition"
        >
          {show ? (
            <EyeOff size={17} />
          ) : (
            <Eye size={17} />
          )}
        </button>
      </div>
    </label>
  );
};

/* =========================================================
   TEXT AREA
   ========================================================= */

interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
}

const TextAreaField: React.FC<
  TextAreaFieldProps
> = ({
  label,
  value,
  onChange,
  placeholder,
  icon,
}) => {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-slate-600 mb-2">
        {label}
      </span>

      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-3.5 text-slate-400">
            {icon}
          </div>
        )}

        <textarea
          value={value}
          onChange={(e) =>
            onChange(e.target.value)
          }
          placeholder={placeholder}
          rows={3}
          className={`w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition resize-none ${
            icon
              ? 'pl-10 pr-3'
              : 'px-3'
          }`}
        />
      </div>
    </label>
  );
};

export default SignupPage;
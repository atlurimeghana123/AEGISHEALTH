import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { HospitalTier } from '../../types';
import { Building2, X, CheckCircle, ShieldAlert, MapPin, Phone, Mail, Stethoscope, AlertCircle } from 'lucide-react';

interface HospitalRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegisteredSuccess?: (hospitalName: string) => void;
}

export const HospitalRegistrationModal: React.FC<HospitalRegistrationModalProps> = ({
  isOpen,
  onClose,
  onRegisteredSuccess,
}) => {
  const { registerHospital } = useApp();

  const [formData, setFormData] = useState({
    name: '',
    tagline: '',
    tier: 'TIER_2_DISTRICT' as HospitalTier,
    hospitalCode: '',
    email: '',
    phone: '',
    address: '',
    lat: '',
    lng: '',
    specialties: [] as string[],
  });

  const [submittedHospName, setSubmittedHospName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSpecialtyToggle = (spec: string) => {
    setFormData((prev) => ({
      ...prev,
      specialties: prev.specialties.includes(spec)
        ? prev.specialties.filter((s) => s !== spec)
        : [...prev.specialties, spec],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Form validation
    if (!formData.name.trim()) {
      setErrorMsg('Hospital facility name is required.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setErrorMsg('A valid administrative email address is required.');
      return;
    }

    if (!formData.phone.trim()) {
      setErrorMsg('Official contact phone number is required.');
      return;
    }

    const latitude = Number(formData.lat);
    const longitude = Number(formData.lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setErrorMsg('Valid hospital coordinates are required.');
      return;
    }
    if (!formData.hospitalCode.trim() || !formData.address.trim() || !formData.specialties.length) {
      setErrorMsg('Hospital code, address, and at least one specialty are required.');
      return;
    }

    try {
      const newHospital = await registerHospital({
        loginEmail: formData.email.trim(),
        name: formData.name.trim(),
        tagline: formData.tagline.trim(),
        tier: formData.tier,
        hospitalCode: formData.hospitalCode.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        coordinates: { lat: latitude, lng: longitude },
        specialties: formData.specialties,
      });
      setSubmittedHospName(newHospital.name);
      onRegisteredSuccess?.(newHospital.name);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to submit hospital registration.');
    }
  };

  const handleResetAndClose = () => {
    setSubmittedHospName(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Register Healthcare Facility</h2>
              <p className="text-xs text-slate-400">
                AegisHealth National Grid Onboarding • SuperAdmin Authorization Workflow
              </p>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedHospName ? (
          /* Success Screen: Pending SuperAdmin OK */
          <div className="p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8 animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                STATUS: PENDING SUPERADMIN APPROVAL
              </span>
              <h3 className="text-xl font-bold text-white pt-2">{submittedHospName} Registered</h3>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                Facility registration details have been securely recorded in the AegisHealth directory with status{' '}
                <strong className="text-amber-300">PENDING</strong>.
              </p>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-left text-xs text-slate-300 space-y-2 font-mono">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <CheckCircle className="w-4 h-4" /> Hospital details are persisted. Login remains disabled until credential provisioning.
              </div>
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <AlertCircle className="w-4 h-4" /> Approval and one-time credential setup are both required before hospital login is enabled. Capacity data is not configured here.
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleResetAndClose}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition-colors shadow-lg shadow-sky-600/20"
              >
                Return to Login Portal
              </button>
            </div>
          </div>
        ) : (
          /* Registration Form */
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Note banner */}
            <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-800/40 text-xs text-sky-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <strong>Authorization Notice:</strong> Submitted hospitals stay in{' '}
                <span className="font-mono text-amber-300">PENDING</span> status until reviewed by SuperAdmin. Login requires both approval and one-time credential provisioning.
              </div>
            </div>

            {/* Basic Info */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                1. Facility Identification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Hospital / Facility Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Marina Coastal Trauma Center"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Facility Tier / Classification
                  </label>
                  <select
                    value={formData.tier}
                    onChange={(e) => setFormData({ ...formData, tier: e.target.value as HospitalTier })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="TIER_1_APEX">Tier 1 Apex Trauma Center</option>
                    <option value="TIER_2_DISTRICT">Tier 2 District Hospital</option>
                    <option value="TIER_3_COMMUNITY">Tier 3 Community Clinic</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Official License / Hospital Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.hospitalCode}
                    onChange={(e) => setFormData({ ...formData, hospitalCode: e.target.value })}
                    placeholder="e.g. HOSP-CHN-008"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Tagline / Specialization Focus
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    placeholder="e.g. Coastal Emergency & Critical Response"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            </div>

            {/* Contact & Location */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                2. Contact & Geolocation
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Official Administrative Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="admin@hospital.org"
                      className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Emergency Desk Phone *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 44 2800 0000"
                      className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                Physical Address *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="e.g. 104 East Coast Road, Thiruvanmiyur, Chennai"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Latitude (GPS)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lat}
                    onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Longitude (GPS)
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lng}
                    onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Specialties */}
            <div className="space-y-2 pt-2">
              <label className="block text-xs font-medium text-slate-300">
                Medical Specialties & Clinical Units *
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  'General Medicine',
                  'Emergency Trauma',
                  'Critical Care',
                  'Infectious Disease',
                  'Pulmonology',
                  'Cardiology',
                  'Pediatric Care',
                  'Obstetrics & Gynecology',
                ].map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => handleSpecialtyToggle(spec)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      formData.specialties.includes(spec)
                        ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {formData.specialties.includes(spec) ? '✓ ' : '+ '}
                    {spec}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold transition-colors shadow-lg shadow-sky-600/20"
              >
                Submit Facility Registration
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

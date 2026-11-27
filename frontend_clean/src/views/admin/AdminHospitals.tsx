import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Hospital, HospitalRegistrationInput, HospitalTier } from '../../types';
import {
  Building2,
  CheckCircle2,
  Edit,
  Filter,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export const AdminHospitals: React.FC = () => {
  const {
    hospitals,
    hospitalLoadError,
    approveHospital,
    rejectHospital,
    provisionHospitalCredentials,
    registerHospital,
    setSelectedHospitalId,
    navigate,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [actionError, setActionError] = useState('');
  const [issuedCredential, setIssuedCredential] = useState<{
    hospitalId: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);

  // New hospital form state
  const [newHospName, setNewHospName] = useState('');
  const [newHospCode, setNewHospCode] = useState('');
  const [newHospLoginEmail, setNewHospLoginEmail] = useState('');
  const [newHospAddress, setNewHospAddress] = useState('');
  const [newHospPhone, setNewHospPhone] = useState('');
  const [newHospTier, setNewHospTier] = useState<HospitalTier>('TIER_2_DISTRICT');
  const [newHospLat, setNewHospLat] = useState('');
  const [newHospLng, setNewHospLng] = useState('');
  const [newHospSpecialties, setNewHospSpecialties] = useState('');

  const filteredHospitals = hospitals.filter(
    (h) =>
      h.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.hospitalCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pendingHospitals = hospitals.filter((h) => h.status === 'PENDING');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const latitude = Number(newHospLat);
    const longitude = Number(newHospLng);
    const specialties = newHospSpecialties.split(',').map((specialty) => specialty.trim()).filter(Boolean);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || specialties.length === 0) {
      setActionError('Enter valid coordinates and at least one specialty.');
      return;
    }

    const registration: HospitalRegistrationInput = {
      loginEmail: newHospLoginEmail.trim(),
      hospitalCode: newHospCode.trim().toUpperCase(),
      name: newHospName.trim(),
      tagline: '',
      address: newHospAddress.trim(),
      phone: newHospPhone.trim(),
      tier: newHospTier,
      coordinates: { lat: latitude, lng: longitude },
      specialties,
    };

    setActionError('');
    try {
      await registerHospital(registration);
      setShowRegisterModal(false);
      setNewHospName('');
      setNewHospCode('');
      setNewHospLoginEmail('');
      setNewHospAddress('');
      setNewHospPhone('');
      setNewHospLat('');
      setNewHospLng('');
      setNewHospSpecialties('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to register hospital.');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      {(hospitalLoadError || actionError) && (
        <p className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {actionError || hospitalLoadError}
        </p>
      )}
      {issuedCredential && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
          <p className="font-semibold">
            One-time credentials for {issuedCredential.hospitalId}. Copy them now; the password will not be shown again.
          </p>
          <p className="mt-1 font-mono">Login: {issuedCredential.email}</p>
          <p className="font-mono">Temporary password: {issuedCredential.temporaryPassword}</p>
          <button
            type="button"
            onClick={() => setIssuedCredential(null)}
            className="mt-2 text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-sky-950 text-sky-400 border border-sky-800">
              FACILITY REGISTRY & ONBOARDING
            </span>
            <span className="text-xs font-mono text-emerald-400">
              {hospitals.filter((h) => h.status === 'APPROVED').length} Certified Facilities
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Hospital Network Registry & Tier Certification
          </h1>
          <p className="text-xs text-slate-400">
            Provision, certify, and monitor hospital nodes across Tier-1 Apex, Tier-2 District, and Community Tiers
          </p>
        </div>

        <button
          onClick={() => setShowRegisterModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-lg shadow-sky-600/30 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Hospital</span>
        </button>
      </div>

      {/* Pending Authorizations Queue - SuperAdmin Approval Workflow */}
      {pendingHospitals.length > 0 && (
        <div className="bg-amber-950/30 border border-amber-800/80 rounded-2xl p-5 shadow-xl space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <ShieldCheck className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-200 uppercase tracking-wide">
                  Pending Facility Authorizations ({pendingHospitals.length} Action Required)
                </h2>
                <p className="text-xs text-amber-300/80">
                  New facility registration requests pending SuperAdmin verification. Review and click "OK" to grant national grid access.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
              SUPERADMIN REVIEW REQUIRED
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingHospitals.map((hosp) => (
              <div
                key={hosp.id}
                className="bg-slate-900 border border-amber-700/60 rounded-xl p-4 space-y-3 shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {hosp.hospitalCode}
                    </span>
                    <h3 className="font-bold text-white text-sm mt-1">{hosp.name}</h3>
                    <p className="text-xs text-slate-400">{hosp.tier} • {hosp.address}</p>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">
                    PENDING OK
                  </span>
                </div>

                <div className="text-xs text-slate-400 font-mono bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex justify-between">
                  <span>Phone: <strong className="text-slate-200">{hosp.phone}</strong></span>
                  <span>GPS: <strong className="text-slate-200">{hosp.coordinates.lat.toFixed(4)}, {hosp.coordinates.lng.toFixed(4)}</strong></span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-amber-300/90 font-mono">
                    Click OK to certify & activate:
                  </span>
                  <button
                    onClick={() => {
                      setActionError('');
                      void approveHospital(hosp.id).catch((error: unknown) =>
                        setActionError(error instanceof Error ? error.message : 'Unable to approve hospital.')
                      );
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-emerald-600/30"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve Facility (OK)</span>
                  </button>
                  <button
                    onClick={() => {
                      setActionError('');
                      void rejectHospital(hosp.id).catch((error: unknown) =>
                        setActionError(error instanceof Error ? error.message : 'Unable to reject hospital.')
                      );
                    }}
                    className="ml-2 flex items-center gap-1.5 rounded-lg border border-rose-700 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by facility name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </div>

        <span className="text-xs font-mono text-slate-400">
          Showing {filteredHospitals.length} of {hospitals.length} centers
        </span>
      </div>

      {/* Hospitals Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-800/60 text-slate-400 uppercase font-mono text-[10px]">
              <tr>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Facility Name</th>
                <th className="p-3.5">Tier</th>
                <th className="p-3.5">Capacity (Beds / ICU / Vents)</th>
                <th className="p-3.5">Contact Phone</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {filteredHospitals.map((hosp) => {
                const isApproved = hosp.status === 'APPROVED';

                return (
                  <tr key={hosp.id} className="hover:bg-slate-800/30">
                    <td className="p-3.5 font-mono font-bold text-sky-400">{hosp.hospitalCode}</td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-200">{hosp.name}</div>
                      <div className="text-[11px] text-slate-400 truncate max-w-xs">{hosp.address}</div>
                      <div className="text-[11px] text-slate-500">
                        Login: {hosp.loginEmail || 'Not provisioned'}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-800">
                        {hosp.tier}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-300">
                      <span className="text-slate-500">Capacity data unavailable</span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-400">{hosp.contactPhone || hosp.phone}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          isApproved
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : hosp.status === 'REJECTED'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {hosp.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {!isApproved && (
                        <button
                          onClick={() => {
                            setActionError('');
                            void approveHospital(hosp.id).catch((error: unknown) =>
                              setActionError(error instanceof Error ? error.message : 'Unable to approve hospital.')
                            );
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold"
                        >
                          Approve
                        </button>
                      )}
                      {!hosp.loginEnabled && (
                        <button
                          onClick={() => {
                            setActionError('');
                            void provisionHospitalCredentials(hosp.id)
                              .then((credential) =>
                                setIssuedCredential({ hospitalId: hosp.id, ...credential })
                              )
                              .catch((error: unknown) =>
                                setActionError(error instanceof Error ? error.message : 'Unable to provision credentials.')
                              );
                          }}
                          className="px-2.5 py-1 bg-sky-700 hover:bg-sky-600 text-white rounded text-[11px] font-semibold"
                        >
                          Create login password
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setSelectedHospitalId(hosp.id);
                          navigate('hospital/dashboard');
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px]"
                      >
                        View Desk
                      </button>
                      <button
                        onClick={() => {
                          setSelectedHospitalId(hosp.id);
                          navigate('hospital/analysis');
                        }}
                        className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded text-[11px] font-medium"
                      >
                        Analysis
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Onboarding Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-sky-400" />
                <h3 className="font-bold text-slate-100 text-base">
                  Onboard New Healthcare Facility
                </h3>
              </div>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Facility Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fortis Coastal Specialty Hospital"
                    value={newHospName}
                    onChange={(e) => setNewHospName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Hospital Node Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FOR-COAST"
                    value={newHospCode}
                    onChange={(e) => setNewHospCode(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono uppercase focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Hospital login email</label>
                <input
                  type="email"
                  required
                  value={newHospLoginEmail}
                  onChange={(e) => setNewHospLoginEmail(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Address</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 142 East Coast Road, Thiruvanmiyur, Chennai"
                  value={newHospAddress}
                  onChange={(e) => setNewHospAddress(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Tier Classification</label>
                  <select
                    value={newHospTier}
                    onChange={(e) => setNewHospTier(e.target.value as HospitalTier)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="TIER_1_APEX">Tier 1 Apex Trauma Center</option>
                    <option value="TIER_2_DISTRICT">Tier 2 District Acute Care</option>
                    <option value="TIER_3_COMMUNITY">Tier 3 Community Substation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Emergency Line Phone</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 44 2400 8899"
                    value={newHospPhone}
                    onChange={(e) => setNewHospPhone(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newHospLat}
                    onChange={(e) => setNewHospLat(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newHospLng}
                    onChange={(e) => setNewHospLng(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Specialties (comma separated)</label>
                <input
                  type="text"
                  required
                  value={newHospSpecialties}
                  onChange={(e) => setNewHospSpecialties(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-semibold shadow-lg shadow-sky-600/30"
                >
                  Commit Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

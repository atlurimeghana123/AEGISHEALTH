import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  CheckCircle2,
  Clock,
  Database,
  Filter,
  History,
  Key,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';

export const AdminAudits: React.FC = () => {
  const { audits, notifications, appointments } = useApp();

  const [activeTab, setActiveTab] = useState<'MUTATIONS' | 'NOTIFICATIONS' | 'POLICY_TRIAGE'>(
    'MUTATIONS'
  );
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAudits = audits.filter(
    (a) =>
      a.resourceType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredNotifications = notifications.filter(
    (n) =>
      n.idempotencyKey.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.recipient.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (n.content || n.body || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const deferredAppointments = appointments.filter((a) => a.status === 'DEFERRED');

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              IMMUTABLE AUDIT LEDGER
            </span>
            <span className="text-xs font-mono text-sky-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> SHA-256 Idempotency Enforced
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            System Audits & Cryptographic Idempotency Logs
          </h1>
          <p className="text-xs text-slate-400">
            End-to-end auditability across resource mutations, automated triage deferrals, and notification dispatches
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('MUTATIONS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'MUTATIONS'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Resource Audits ({audits.length})
          </button>
          <button
            onClick={() => setActiveTab('NOTIFICATIONS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'NOTIFICATIONS'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Outbox Dispatches ({notifications.length})
          </button>
          <button
            onClick={() => setActiveTab('POLICY_TRIAGE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'POLICY_TRIAGE'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Policy Deferrals ({deferredAppointments.length})
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by key, actor, reason, or recipient..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </div>
        <span className="text-xs font-mono text-slate-500">Immutable Relational View</span>
      </div>

      {/* Tab 1: Resource Mutation Audits */}
      {activeTab === 'MUTATIONS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/60 text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="p-3.5">Audit ID</th>
                  <th className="p-3.5">Hospital Facility</th>
                  <th className="p-3.5">Resource</th>
                  <th className="p-3.5">Transition (Prev → New)</th>
                  <th className="p-3.5">Net Delta</th>
                  <th className="p-3.5">Authorized Actor</th>
                  <th className="p-3.5">Operational Justification</th>
                  <th className="p-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {filteredAudits.map((aud) => (
                  <tr key={aud.id} className="hover:bg-slate-800/30 font-mono">
                    <td className="p-3.5 text-slate-400 font-bold">{aud.id}</td>
                    <td className="p-3.5 font-sans font-medium text-slate-200">{aud.hospitalId}</td>
                    <td className="p-3.5 font-sans text-sky-400">{aud.resourceType}</td>
                    <td className="p-3.5">
                      {aud.previousValue} → <strong className="text-white">{aud.newValue}</strong>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          aud.delta > 0
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {aud.delta > 0 ? `+${aud.delta}` : aud.delta}
                      </span>
                    </td>
                    <td className="p-3.5 font-sans text-slate-300">{aud.actor}</td>
                    <td className="p-3.5 font-sans text-slate-400 max-w-sm truncate" title={aud.reason}>
                      {aud.reason}
                    </td>
                    <td className="p-3.5 text-slate-400 text-[11px]">
                      {new Date(aud.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Outbox Notifications with Idempotency Keys */}
      {activeTab === 'NOTIFICATIONS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/60 text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="p-3.5">Cryptographic Idempotency Key</th>
                  <th className="p-3.5">Channel</th>
                  <th className="p-3.5">Recipient</th>
                  <th className="p-3.5">Dispatched Message Body</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300 font-mono">
                {filteredNotifications.map((notif) => (
                  <tr key={notif.id} className="hover:bg-slate-800/30">
                    <td className="p-3.5 text-sky-400 font-bold flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate max-w-xs">{notif.idempotencyKey}</span>
                    </td>
                    <td className="p-3.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300">
                        {notif.channel || notif.type || 'SMS'}
                      </span>
                    </td>
                    <td className="p-3.5 font-sans text-slate-200">{notif.recipient}</td>
                    <td className="p-3.5 font-sans text-slate-400 max-w-md truncate" title={notif.content || notif.body}>
                      {notif.content || notif.body}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                        {notif.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400 text-[11px]">
                      {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Policy Deferrals */}
      {activeTab === 'POLICY_TRIAGE' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/60 text-slate-400 uppercase font-mono text-[10px]">
                <tr>
                  <th className="p-3.5">Apt ID</th>
                  <th className="p-3.5">Patient</th>
                  <th className="p-3.5">Hospital</th>
                  <th className="p-3.5">Doctor</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Policy Justification & Rescued Bed Slot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {deferredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-800/30">
                    <td className="p-3.5 font-mono font-bold text-amber-400">{apt.id}</td>
                    <td className="p-3.5 font-semibold text-slate-200">{apt.patientName}</td>
                    <td className="p-3.5">{apt.hospitalName}</td>
                    <td className="p-3.5 font-mono text-slate-400">{apt.doctorName}</td>
                    <td className="p-3.5 font-mono">{apt.date}</td>
                    <td className="p-3.5 text-amber-300/90 text-[11px] leading-relaxed max-w-lg">
                      {apt.automationReason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

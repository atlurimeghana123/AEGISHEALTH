import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, Clock3, MessageSquare, PhoneCall, RefreshCw, Save, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface NotificationEntry {
  id: number;
  appointmentId: number | null;
  channel: string;
  type: string;
  status: string;
  recipient: string;
  attemptCount: number;
  createdAt: string;
  lastAttemptAt: string | null;
  completedAt: string | null;
  failureReason: string | null;
  simulated: boolean;
}

interface CommunicationPreferences {
  appointmentSmsConsent: boolean;
  appointmentVoiceConsent: boolean;
  appointmentWhatsAppConsent: boolean;
  hospitalAnnouncementConsent: boolean;
  appointmentSmsConsentUpdatedAt: string | null;
  appointmentVoiceConsentUpdatedAt: string | null;
  appointmentWhatsAppConsentUpdatedAt: string | null;
  hospitalAnnouncementConsentUpdatedAt: string | null;
}

interface NotificationDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const EMPTY_PREFERENCES: CommunicationPreferences = {
  appointmentSmsConsent: false,
  appointmentVoiceConsent: false,
  appointmentWhatsAppConsent: false,
  hospitalAnnouncementConsent: false,
  appointmentSmsConsentUpdatedAt: null,
  appointmentVoiceConsentUpdatedAt: null,
  appointmentWhatsAppConsentUpdatedAt: null,
  hospitalAnnouncementConsentUpdatedAt: null,
};

const authHeaders = (): HeadersInit => {
  const token = localStorage.getItem('aegis_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const responseError = async (response: Response): Promise<string> => {
  const text = await response.text();
  if (!text) return `Request failed (${response.status}).`;
  try {
    const body = JSON.parse(text);
    return body.message || body.error || `Request failed (${response.status}).`;
  } catch {
    return text;
  }
};

const formatTime = (value: string | null): string =>
  value ? new Date(value).toLocaleString() : 'Not attempted';

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const { currentUser, isNotificationDrawerOpen, closeNotificationDrawer } = useApp();
  const isOpen = propIsOpen !== undefined ? propIsOpen : isNotificationDrawerOpen;
  const onClose = propOnClose || closeNotificationDrawer;
  const [history, setHistory] = useState<NotificationEntry[]>([]);
  const [preferences, setPreferences] = useState<CommunicationPreferences>(EMPTY_PREFERENCES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadNotifications = useCallback(async (signal?: AbortSignal) => {
    if (!currentUser || currentUser.role !== 'PATIENT') return;
    setLoading(true);
    setError('');
    try {
      const [historyResponse, preferencesResponse] = await Promise.all([
        fetch('/api/notifications/my', { headers: authHeaders(), signal }),
        fetch('/api/notifications/preferences', { headers: authHeaders(), signal }),
      ]);
      if (!historyResponse.ok) throw new Error(await responseError(historyResponse));
      if (!preferencesResponse.ok) throw new Error(await responseError(preferencesResponse));
      const [items, savedPreferences] = await Promise.all([
        historyResponse.json() as Promise<NotificationEntry[]>,
        preferencesResponse.json() as Promise<CommunicationPreferences>,
      ]);
      setHistory(items);
      setPreferences(savedPreferences);
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
      setError(requestError instanceof Error ? requestError.message : 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();
    void loadNotifications(controller.signal);
    return () => controller.abort();
  }, [isOpen, loadNotifications]);

  const updatePreference = (key: keyof Pick<
    CommunicationPreferences,
    'appointmentSmsConsent' | 'appointmentVoiceConsent' | 'hospitalAnnouncementConsent'
    | 'appointmentWhatsAppConsent'
  >, value: boolean) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setNotice('');
  };

  const savePreferences = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      appointmentSmsConsent: preferences.appointmentSmsConsent,
      appointmentVoiceConsent: preferences.appointmentVoiceConsent,
      appointmentWhatsAppConsent: preferences.appointmentWhatsAppConsent,
      hospitalAnnouncementConsent: preferences.hospitalAnnouncementConsent,
    };
    try {
      const response = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setPreferences(await response.json() as CommunicationPreferences);
      setNotice('Your communication preferences were saved.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const isPatient = currentUser?.role === 'PATIENT';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
        <section className="flex w-screen max-w-md flex-col border-l border-slate-800 bg-slate-900 font-sans shadow-2xl">
          <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 p-5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg border border-teal-500/20 bg-teal-500/10 p-2 text-teal-300">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Notifications & preferences</h2>
                <p className="text-[11px] text-slate-400">Appointment updates and delivery status</p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close notifications"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="flex-1 space-y-6 overflow-y-auto p-4">
            {!isPatient ? (
              <p className="rounded-xl border border-slate-700 bg-slate-800/50 p-4 text-sm text-slate-300">
                Sign in with a patient account to view your notification history and communication preferences.
              </p>
            ) : (
              <>
                <section aria-labelledby="communication-preferences">
                  <div className="mb-3 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal-300" />
                    <h3 id="communication-preferences" className="text-xs font-semibold text-slate-200">
                      Communication consent
                    </h3>
                  </div>
                  <div className="space-y-3 rounded-xl border border-slate-700/70 bg-slate-800/40 p-3.5">
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
                      <input type="checkbox" checked={preferences.appointmentSmsConsent}
                        onChange={(event) => updatePreference('appointmentSmsConsent', event.target.checked)}
                        className="mt-0.5 accent-teal-500" />
                      <span><span className="block font-medium">Appointment SMS</span>
                        <span className="text-[11px] text-slate-400">Booking updates and reminders by text.</span></span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
                      <input type="checkbox" checked={preferences.appointmentVoiceConsent}
                        onChange={(event) => updatePreference('appointmentVoiceConsent', event.target.checked)}
                        className="mt-0.5 accent-teal-500" />
                      <span><span className="block font-medium">Automated appointment calls</span>
                        <span className="text-[11px] text-slate-400">Voice reminders for confirmed appointments.</span></span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
                      <input type="checkbox" checked={preferences.appointmentWhatsAppConsent}
                        onChange={(event) => updatePreference('appointmentWhatsAppConsent', event.target.checked)}
                        className="mt-0.5 accent-teal-500" />
                      <span><span className="block font-medium">Appointment WhatsApp</span>
                        <span className="text-[11px] text-slate-400">Booking updates and 24-hour / 12-hour reminders.</span></span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
                      <input type="checkbox" checked={preferences.hospitalAnnouncementConsent}
                        onChange={(event) => updatePreference('hospitalAnnouncementConsent', event.target.checked)}
                        className="mt-0.5 accent-teal-500" />
                      <span><span className="block font-medium">Hospital announcements</span>
                        <span className="text-[11px] text-slate-400">Optional service announcements (not currently dispatched).</span></span>
                    </label>
                    <button type="button" onClick={() => void savePreferences()} disabled={saving || loading}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-50">
                      <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save preferences'}
                    </button>
                  </div>
                </section>

                <section aria-labelledby="notification-history">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 id="notification-history" className="text-xs font-semibold text-slate-200">
                      Delivery history ({history.length})
                    </h3>
                    <button type="button" onClick={() => void loadNotifications()} disabled={loading}
                      className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-teal-300 disabled:opacity-50">
                      <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                  </div>
                  {loading && <p className="text-xs text-slate-400">Loading notification history…</p>}
                  {!loading && history.length === 0 && (
                    <p className="rounded-xl border border-slate-700 bg-slate-800/40 p-4 text-xs text-slate-400">
                      No appointment notifications have been recorded.
                    </p>
                  )}
                  <div className="space-y-2.5">
                    {history.map((entry) => (
                      <article key={entry.id} className="space-y-2 rounded-xl border border-slate-700/70 bg-slate-800/40 p-3.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2 text-slate-200">
                            {entry.channel === 'VOICE_CALL'
                              ? <PhoneCall className="h-3.5 w-3.5 shrink-0 text-purple-300" />
                              : <MessageSquare className="h-3.5 w-3.5 shrink-0 text-teal-300" />}
                            <span className="truncate font-medium">{entry.type.replaceAll('_', ' ')}</span>
                          </div>
                          <span className="shrink-0 rounded border border-slate-600 px-1.5 py-0.5 text-[10px] text-slate-200">
                            {entry.simulated ? 'SIMULATED' : entry.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{entry.channel.replaceAll('_', ' ')} · {entry.recipient || 'No recipient'}</span>
                          <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatTime(entry.lastAttemptAt)}</span>
                        </div>
                        {entry.failureReason && <p className="text-[11px] text-amber-300">{entry.failureReason}</p>}
                        {!entry.failureReason && entry.status === 'DELIVERED' && (
                          <p className="flex items-center gap-1 text-[11px] text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Confirmed delivered
                          </p>
                        )}
                        {entry.attemptCount > 0 && (
                          <p className="text-[10px] text-slate-500">Provider attempts: {entry.attemptCount}</p>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}
            {error && <p role="alert" className="rounded-lg border border-rose-800/60 bg-rose-950/40 p-3 text-xs text-rose-200">{error}</p>}
            {notice && <p role="status" className="rounded-lg border border-emerald-800/60 bg-emerald-950/30 p-3 text-xs text-emerald-200">{notice}</p>}
          </div>
        </section>
      </div>
    </div>
  );
};

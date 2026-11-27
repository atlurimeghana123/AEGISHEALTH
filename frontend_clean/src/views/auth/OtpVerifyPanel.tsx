import React, { useState } from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface OtpVerifyPanelProps {
  email: string;
  onVerified: () => void | Promise<void>;
  onCancel?: () => void;
}

/**
 * Shown after signup, or when login is blocked because the email
 * hasn't been verified yet. Lets the user enter the 6-digit code
 * emailed to them, and resend it if needed.
 */
export const OtpVerifyPanel: React.FC<OtpVerifyPanelProps> = ({
  email,
  onVerified,
  onCancel,
}) => {
  const { verifySignupOtp, sendSignupOtp } = useApp();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState(
    `We sent a 6-digit verification code to ${email}.`
  );

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (otp.trim().length !== 6) {
      setErrorMsg('Please enter the 6-digit code.');
      return;
    }

    setLoading(true);
    try {
      const result = await verifySignupOtp(email, otp.trim());
      if (!result.success) {
        setErrorMsg(result.message);
        return;
      }
      await onVerified();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setResending(true);
    try {
      const result = await sendSignupOtp(email);
      setInfoMsg(result.message);
      if (!result.success) {
        setErrorMsg(result.message);
        setInfoMsg('');
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="bg-slate-900/70 border border-slate-700 rounded-lg p-5 space-y-4">
      <div className="flex items-center gap-2 text-emerald-400">
        <ShieldCheck size={18} />
        <h3 className="font-bold text-sm text-slate-200">
          Verify your email
        </h3>
      </div>

      {infoMsg && (
        <p className="text-xs text-slate-400">{infoMsg}</p>
      )}

      <form onSubmit={handleVerify} className="space-y-3">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) =>
            setOtp(e.target.value.replace(/\D/g, ''))
          }
          placeholder="000000"
          className="w-full text-center tracking-[0.5em] text-lg font-mono bg-slate-950 border border-slate-700 rounded px-3 py-2 text-slate-100 focus:outline-none focus:border-emerald-600"
        />

        {errorMsg && (
          <p className="text-xs text-rose-400">{errorMsg}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-sm font-semibold py-2 rounded"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          Verify
        </button>
      </form>

      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="text-sky-400 hover:text-sky-300 disabled:opacity-60"
        >
          {resending ? 'Sending...' : 'Resend code'}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-slate-500 hover:text-slate-300"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};

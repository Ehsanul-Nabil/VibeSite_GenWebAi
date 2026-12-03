import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Circle, Eye, EyeOff, KeyRound, Mail, ShieldCheck, X } from 'lucide-react';
import api from '../api/api';

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { id: 'upper', label: 'At least one uppercase letter (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'lower', label: 'At least one lowercase letter (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'number', label: 'At least one number (0–9)', test: (pw) => /\d/.test(pw) },
  { id: 'special', label: 'At least one special character (!@#$%^&*)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function ForgotPasswordOtpModal({ isOpen, onClose, initialEmail = '' }) {
  const [step, setStep] = useState('email'); // 'email' | 'reset'
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resetting, setResetting] = useState(false);

  React.useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
  }, [initialEmail]);

  const passwordChecks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(newPassword) })),
    [newPassword]
  );
  const isPasswordStrong = passwordChecks.every((r) => r.passed);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  if (!isOpen) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      toast.error('Please enter your email address');
      return;
    }

    setSendingOtp(true);
    try {
      const res = await api.post('/api/auth/send-reset-otp', { email: trimmedEmail });
      toast.success(res.data?.message || 'Reset OTP sent to your email');
      setEmail(trimmedEmail);
      setStep('reset');
    } catch (err) {
      toast.error(err?.response?.data?.error || err?.response?.data?.message || 'Failed to send reset OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast.error('Please enter the OTP sent to your email');
      return;
    }
    if (!isPasswordStrong) {
      toast.error('Please meet all password requirements');
      return;
    }
    if (!passwordsMatch) {
      toast.error('Passwords do not match');
      return;
    }

    setResetting(true);
    try {
      const res = await api.post('/api/auth/reset-password', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
        confirmPassword,
      });
      toast.success(res.data?.message || 'Password reset successful');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setStep('email');
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.error || err?.response?.data?.message || 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#000829] border border-[#1E293B] p-6 text-white shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-zinc-400 hover:text-white"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <KeyRound size={18} className="text-[#00FFFF]" />
          <h2 className="text-lg font-bold">Reset Password with OTP</h2>
        </div>

        {step === 'email' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <p className="text-xs text-zinc-400">
              Enter your account email and we&apos;ll send a 6-digit reset OTP valid for 5 minutes.
            </p>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 pl-9 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white"
                />
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={sendingOtp}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#2D79FF] to-[#6D28D9] disabled:opacity-50 text-sm font-semibold"
            >
              {sendingOtp ? 'Sending OTP...' : 'Send Reset OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div className="flex items-center justify-between text-xs bg-[#000516] border border-[#1E293B] rounded-xl px-3 py-2">
              <span className="text-zinc-400 truncate">OTP sent to: <strong className="text-white">{email}</strong></span>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="text-[#00FFFF] hover:underline ml-2 shrink-0"
              >
                Change
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">6-Digit OTP</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter OTP"
                  className="w-full px-3.5 py-2.5 pl-9 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white tracking-widest"
                />
                <ShieldCheck size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <ul className="mt-2 space-y-1">
                {passwordChecks.map((rule) => (
                  <li
                    key={rule.id}
                    className={`text-xs flex items-center gap-1.5 ${
                      rule.passed ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {rule.passed ? <CheckCircle2 size={12} /> : <Circle size={12} className="text-zinc-600" />}
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {confirmPassword.length > 0 && !passwordsMatch && (
                <p className="text-xs text-rose-400 mt-1">Passwords do not match</p>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={sendingOtp}
                onClick={handleSendOtp}
                className="text-xs text-[#00FFFF] hover:underline disabled:opacity-50"
              >
                {sendingOtp ? 'Resending...' : 'Resend OTP'}
              </button>

              <button
                type="submit"
                disabled={resetting || !isPasswordStrong || !passwordsMatch}
                className="py-2.5 px-4 rounded-xl bg-[#2D79FF] hover:bg-[#2566d8] disabled:opacity-40 text-sm font-semibold"
              >
                {resetting ? 'Resetting...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
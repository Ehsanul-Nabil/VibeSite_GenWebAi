import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Camera,
  CheckCircle2,
  Circle,
  Coins,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Save,
  Sparkles,
  User,
} from 'lucide-react';
import api from '../api/api';
import { useAppContext } from '../context/AppContext';
import ForgotPasswordOtpModal from '../components/ForgotPasswordOtpModal';

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { id: 'upper', label: 'At least one uppercase letter (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'lower', label: 'At least one lowercase letter (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'number', label: 'At least one number (0–9)', test: (pw) => /\d/.test(pw) },
  { id: 'special', label: 'At least one special character (!@#$%^&*)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

async function uploadToCloudinary(file) {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('Missing VITE_CLOUDINARY_CLOUD_NAME or VITE_CLOUDINARY_UPLOAD_PRESET');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', 'vibesite/avatars');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed');
  }

  return data.secure_url;
}

const Profile = () => {
  const { user, logout, checkSession, projects, loadProjects } = useAppContext();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [openResetModal, setOpenResetModal] = useState(false);

  useEffect(() => {
    if (user && typeof loadProjects === 'function') {
      loadProjects();
    }
  }, [user, loadProjects]);

  useEffect(() => {
    if (user) {
      setUsername(user.name || '');
      setAvatarLoadError(false);
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const fallbackAvatar = useMemo(
    () =>
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        username || user?.name || 'User'
      )}&background=2D79FF&color=fff`,
    [username, user?.name]
  );

  const displayedAvatar =
    avatarPreview || (!avatarLoadError && user?.avatar) || fallbackAvatar;

  const passwordChecks = useMemo(
    () =>
      PASSWORD_RULES.map((rule) => ({
        ...rule,
        passed: rule.test(newPassword),
      })),
    [newPassword]
  );

  const strengthScore = passwordChecks.filter((r) => r.passed).length;
  const isPasswordStrong = strengthScore === PASSWORD_RULES.length;
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const strengthMeta = useMemo(() => {
    if (!newPassword) return { label: 'Enter a password', width: '0%', color: 'bg-zinc-700' };
    if (strengthScore <= 2) return { label: 'Weak', width: '35%', color: 'bg-rose-500' };
    if (strengthScore <= 4) return { label: 'Moderate', width: '70%', color: 'bg-amber-400' };
    return { label: 'Strong', width: '100%', color: 'bg-emerald-400' };
  }, [newPassword, strengthScore]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please select a JPG, PNG, WebP, or GIF image');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Profile picture must be 2MB or smaller');
      return;
    }

    if (avatarPreview && avatarPreview.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }

    setAvatarLoadError(false);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const trimmedName = username.trim();

    if (trimmedName.length < 2) {
      toast.error('Username must be at least 2 characters');
      return;
    }

    setSavingProfile(true);
    try {
      let avatarUrl = user?.avatar || '';

      if (avatarFile) {
        avatarUrl = await uploadToCloudinary(avatarFile);
      }

      await api.patch('/api/auth/profile', {
        name: trimmedName,
        avatar: avatarUrl,
      });

      if (typeof checkSession === 'function') {
        await checkSession();
      }

      if (avatarPreview && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
      setAvatarFile(null);
      setAvatarPreview('');
      setAvatarLoadError(false);
      toast.success('Profile updated successfully');
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to update profile';
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();

    if (!isPasswordStrong) {
      toast.error('Please meet all strong password requirements');
      return;
    }

    if (!passwordsMatch) {
      toast.error('New password and confirm password do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/api/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully');
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        'Failed to update password';
      toast.error(msg);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000516] text-white pt-28 pb-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Summary Card */}
        <div className="rounded-2xl bg-[#000829] border border-[#1E293B] p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={displayedAvatar}
                  alt={user?.name || 'User avatar'}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!avatarPreview) {
                      setAvatarLoadError(true);
                    }
                  }}
                  className="w-20 h-20 rounded-full border-2 border-[#00FFFF]/40 object-cover"
                />
                <label
                  htmlFor="profile-avatar-input"
                  title="Change profile picture"
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-[#2D79FF] hover:bg-[#00FFFF] text-white hover:text-[#000516] border border-[#000829] cursor-pointer transition-colors shadow-lg"
                >
                  <Camera size={14} />
                </label>
                <input
                  id="profile-avatar-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>

              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">
                  {user?.name || 'User Profile'}
                </h1>
                <p className="text-sm text-zinc-400 flex items-center gap-1.5 mt-1">
                  <Mail size={14} className="text-[#00FFFF]" />
                  {user?.email || 'No email available'}
                </p>
                {avatarFile && (
                  <p className="text-xs text-[#00FFFF] mt-1.5">
                    Ready to upload: {avatarFile.name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#000516] border border-[#1E293B] hover:border-[#00FFFF]/50 transition-colors"
              >
                <Coins size={16} className="text-yellow-400" />
                <span className="text-xs text-zinc-400">Credits:</span>
                <span className="text-sm font-bold text-white">{user?.credits ?? 0}</span>
                <span className="text-sm font-semibold text-[#00FFFF]">+</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-3.5 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-[#1E293B] text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-colors"
              >
                <LayoutDashboard size={14} className="text-[#2D79FF]" />
                Dashboard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-[#1E293B]">
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[#1E293B]">
              <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                <User size={13} className="text-[#2D79FF]" />
                Username
              </p>
              <p className="text-sm font-semibold text-white mt-1 truncate">
                {user?.name || '—'}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[#1E293B]">
              <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#00FFFF]" />
                Available Credits
              </p>
              <p className="text-sm font-semibold text-white mt-1">
                {user?.credits ?? 0}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[#1E293B]">
              <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                <FolderKanban size={13} className="text-[#6D28D9]" />
                Total Projects
              </p>
              <p className="text-sm font-semibold text-white mt-1">
                {projects?.length ?? 0}
              </p>
            </div>
          </div>
        </div>

        {/* Forms Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Username & Profile Picture */}
          <form
            onSubmit={handleProfileSave}
            className="rounded-2xl bg-[#000829] border border-[#1E293B] p-6 shadow-xl space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-[#1E293B] pb-4">
              <User size={18} className="text-[#00FFFF]" />
              <h2 className="text-base font-semibold text-white">Profile &amp; Picture</h2>
            </div>

            <div>
              <label
                htmlFor="profile-username"
                className="block text-xs font-medium text-zinc-300 mb-2"
              >
                Username
              </label>
              <input
                id="profile-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white placeholder:text-zinc-500 transition-colors"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-300 mb-2">
                Profile Picture (Max 2MB — JPG, PNG, WebP, GIF)
              </span>
              <div className="flex items-center gap-3">
                <label
                  htmlFor="profile-avatar-input"
                  className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-[#1E293B] text-xs font-medium text-zinc-200 cursor-pointer flex items-center gap-2 transition-colors"
                >
                  <Camera size={14} className="text-[#00FFFF]" />
                  Choose Image
                </label>
                {avatarFile && (
                  <button
                    type="button"
                    onClick={() => {
                      if (avatarPreview.startsWith('blob:')) {
                        URL.revokeObjectURL(avatarPreview);
                      }
                      setAvatarFile(null);
                      setAvatarPreview('');
                      setAvatarLoadError(false);
                    }}
                    className="text-xs text-rose-400 hover:text-rose-300"
                  >
                    Remove selection
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#2D79FF] to-[#6D28D9] hover:opacity-95 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <Save size={15} />
              {savingProfile ? 'Uploading & Saving...' : 'Save Profile'}
            </button>
          </form>

          {/* Update Password + Confirm Password */}
          <form
            onSubmit={handlePasswordUpdate}
            className="rounded-2xl bg-[#000829] border border-[#1E293B] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] pb-4">
              <div className="flex items-center gap-2.5">
                <KeyRound size={18} className="text-[#2D79FF]" />
                <h2 className="text-base font-semibold text-white">Update Password</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenResetModal(true)}
                className="text-xs font-medium text-[#00FFFF] hover:underline"
              >
                Forgot password? Reset with OTP
              </button>
            </div>

            <div>
              <label
                htmlFor="current-password"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password (if set)"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#2D79FF] focus:outline-none text-sm text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrentPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <div className="mt-2.5">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-zinc-400">Password Strength</span>
                  <span className="font-medium text-zinc-200">{strengthMeta.label}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#000516] overflow-hidden border border-[#1E293B]">
                  <div
                    className={`h-full transition-all duration-300 ${strengthMeta.color}`}
                    style={{ width: strengthMeta.width }}
                  />
                </div>
              </div>

              <ul className="mt-3 space-y-1">
                {passwordChecks.map((rule) => (
                  <li
                    key={rule.id}
                    className={`text-xs flex items-center gap-1.5 ${
                      rule.passed ? 'text-emerald-400' : 'text-zinc-400'
                    }`}
                  >
                    {rule.passed ? (
                      <CheckCircle2 size={13} className="shrink-0" />
                    ) : (
                      <Circle size={13} className="shrink-0 text-zinc-600" />
                    )}
                    <span>{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#000516] border border-[#1E293B] focus:border-[#00FFFF] focus:outline-none text-sm text-white placeholder:text-zinc-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {confirmPassword.length > 0 && !passwordsMatch && (
                <p className="text-xs text-rose-400 mt-1">Passwords do not match</p>
              )}
            </div>

            <button
              type="submit"
              disabled={savingPassword || !isPasswordStrong || !passwordsMatch}
              className="w-full py-2.5 px-4 rounded-xl bg-[#2D79FF] hover:bg-[#2566d8] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound size={15} />
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Footer Logout */}
        <div className="rounded-2xl bg-[#000829] border border-[#1E293B] px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white">Session Control</p>
            <p className="text-xs text-zinc-400">Sign out of your account on this device</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-sm font-medium text-rose-400 flex items-center gap-2 transition-colors"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>

      <ForgotPasswordOtpModal
        isOpen={openResetModal}
        onClose={() => setOpenResetModal(false)}
        initialEmail={user?.email || ''}
      />
    </div>
  );
};

export default Profile;
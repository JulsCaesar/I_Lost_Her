import { useState, type FormEvent } from 'react';
import { KeyRound, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, updateProfile } from '../services/api';
import type { FieldErrors } from '../types';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSavingProfile(true);
    try {
      const res = await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
      });
      setUser(res.user);
      showToast(res.message || 'Profile updated.', 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      setFieldErrors(parsed.errors);
      showToast(parsed.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (newPassword !== confirmNewPassword) {
      setFieldErrors({ new_password: ['New passwords do not match.'] });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await updateProfile({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setUser(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      setFieldErrors(parsed.errors);
      showToast(parsed.message, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0455e2] text-2xl font-bold text-white">
            {(user?.first_name?.[0] || user?.username?.[0] || 'U').toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{user?.full_name}</h1>
            <p className="text-sm text-slate-500">@{user?.username}</p>
            <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0455e2]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {user?.role}
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          <p>Joined: {user?.date_joined ? user.date_joined.split('T')[0] : '—'}</p>
          <p>Last login: {user?.last_login ? user.last_login.split('T')[0] : '—'}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleProfileSubmit}
          className="space-y-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-xs"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0455e2]">
            <UserIcon className="h-5 w-5" />
            Account Information
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">First Name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Last Name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:outline-none"
            />
            {fieldErrors.email?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form
          onSubmit={handlePasswordSubmit}
          className="space-y-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-xs"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#0455e2]">
            <KeyRound className="h-5 w-5" />
            Change Password
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:outline-none"
            />
            {fieldErrors.current_password?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">New Password</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:outline-none"
            />
            {fieldErrors.new_password?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-xl bg-[#e99620] px-4 py-2 text-sm font-bold text-[#172033] hover:bg-[#fcfc03] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

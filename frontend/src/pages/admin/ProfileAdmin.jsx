import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ProfileAdmin() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', profile);
      setUser(res.data.user);
      localStorage.setItem('s3_admin_user', JSON.stringify(res.data.user));
      toast.success('Profile updated.');
    } catch (err) { toast.error(err?.response?.data?.message || 'Update failed.'); }
    finally { setSaving(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('Passwords do not match.');
    try {
      await api.put('/auth/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed.');
      setPw({ currentPassword:'', newPassword:'', confirm:'' });
    } catch (err) { toast.error(err?.response?.data?.message || 'Password change failed.'); }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-gray-900">Profile & Password</h1><p className="text-gray-500 mt-1">Update your account details and password.</p></div>
      <form onSubmit={saveProfile} className="admin-card p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Profile</h2>
        <div><label className="admin-label">Name</label><input className="admin-input" value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})} required /></div>
        <div><label className="admin-label">Email</label><input type="email" className="admin-input" value={profile.email} onChange={e=>setProfile({...profile,email:e.target.value})} required /></div>
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button>
      </form>
      <form onSubmit={savePassword} className="admin-card p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Change Password</h2>
        <div><label className="admin-label">Current Password</label><input type="password" className="admin-input" value={pw.currentPassword} onChange={e=>setPw({...pw,currentPassword:e.target.value})} required /></div>
        <div><label className="admin-label">New Password</label><input type="password" className="admin-input" value={pw.newPassword} onChange={e=>setPw({...pw,newPassword:e.target.value})} required /></div>
        <div><label className="admin-label">Confirm New Password</label><input type="password" className="admin-input" value={pw.confirm} onChange={e=>setPw({...pw,confirm:e.target.value})} required /></div>
        <button type="submit" className="btn-primary">Update Password</button>
      </form>
    </div>
  );
}

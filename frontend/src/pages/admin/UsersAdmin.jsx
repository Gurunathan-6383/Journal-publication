import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';

const empty = { name:'', email:'', password:'', role_id:'', status:'active' };

export default function UsersAdmin() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const load = async () => {
    const [uRes, rRes] = await Promise.all([api.get('/admin/users'), api.get('/admin/users/roles')]);
    setUsers(uRes.data.users || []);
    setRoles(rRes.data.roles || []);
  };
  useEffect(()=>{ load().catch(()=>{}); }, []);
  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (editing && !payload.password) delete payload.password;
      if (editing) await api.put(`/admin/users/${editing.id}`, payload);
      else await api.post('/admin/users', payload);
      toast.success('User saved.'); setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const del = async (id) => { if(!confirm('Delete this user?')) return; try { await api.delete(`/admin/users/${id}`); toast.success('Deleted.'); load(); } catch(err){ toast.error(err?.response?.data?.message || 'Delete failed.'); } };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">Admin Users & Roles</h1><p className="text-gray-500 mt-1">Manage admin users and role assignments.</p></div><button className="btn-primary" onClick={()=>{ setEditing(null); setForm(empty); setOpen(true); }}>Add User</button></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Role</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td className="td font-medium text-gray-900">{u.name} {me?.id === u.id && <span className="text-xs text-brand-600">(You)</span>}</td>
                <td className="td">{u.email}</td>
                <td className="td">{u.role_name || '-'}</td>
                <td className="td">{u.status}</td>
                <td className="td"><div className="flex gap-2"><button onClick={()=>{ setEditing(u); setForm({ name:u.name, email:u.email, password:'', role_id:u.role_id||'', status:u.status||'active' }); setOpen(true); }} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">Edit</button><button onClick={()=>del(u.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal open={open} title={editing ? 'Edit User' : 'Add User'} onClose={()=>setOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <div><label className="admin-label">Name</label><input className="admin-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></div>
          <div><label className="admin-label">Email</label><input type="email" className="admin-input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required /></div>
          <div><label className="admin-label">Password {editing && <span className="text-gray-400 font-normal">(leave blank to keep)</span>}</label><input type="password" className="admin-input" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} {...(editing ? {} : { required: true })} /></div>
          <div><label className="admin-label">Role</label><select className="admin-input" value={form.role_id} onChange={e=>setForm({...form,role_id:e.target.value})}><option value="">Select role</option>{roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <div><label className="admin-label">Status</label><select className="admin-input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

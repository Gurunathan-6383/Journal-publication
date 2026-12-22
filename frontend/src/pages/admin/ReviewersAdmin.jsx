import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';

const empty = { name:'', email:'', phone:'', institution:'', designation:'', country:'', expertise:'', bio:'', status:'active' };

export default function ReviewersAdmin() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const load = async () => { const res = await api.get('/admin/reviewers'); setItems(res.data.reviewers || []); };
  useEffect(()=>{ load().catch(()=>{}); }, []);
  const save = async (e) => { e.preventDefault(); try { if(editing) await api.put(`/admin/reviewers/${editing.id}`, form); else await api.post('/admin/reviewers', form); toast.success('Reviewer saved.'); setOpen(false); load(); } catch(err){ toast.error(err?.response?.data?.message || 'Save failed.'); } };
  const del = async (id) => { if(!confirm('Delete reviewer?')) return; await api.delete(`/admin/reviewers/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">Reviewer Management</h1><p className="text-gray-500 mt-1">Manage reviewer profiles.</p></div><button className="btn-primary" onClick={()=>{ setEditing(null); setForm(empty); setOpen(true); }}>Add Reviewer</button></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Institution</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
          <tbody>{items.map(r => (<tr key={r.id}><td className="td font-medium text-gray-900">{r.name}</td><td className="td">{r.email}</td><td className="td">{r.institution||'-'}</td><td className="td">{r.status}</td><td className="td"><div className="flex gap-2"><button onClick={()=>{setEditing(r); setForm({...empty,...r}); setOpen(true);}} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">Edit</button><button onClick={()=>del(r.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td></tr>))}{items.length===0 && <tr><td className="td text-gray-500" colSpan={5}>No reviewers yet.</td></tr>}</tbody>
        </table>
      </div>
      <Modal open={open} title={editing ? 'Edit Reviewer' : 'Add Reviewer'} onClose={()=>setOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Name</label><input className="admin-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></div>
            <div><label className="admin-label">Email</label><input type="email" className="admin-input" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required /></div>
            <div><label className="admin-label">Phone</label><input className="admin-input" value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})} /></div>
            <div><label className="admin-label">Designation</label><input className="admin-input" value={form.designation||''} onChange={e=>setForm({...form,designation:e.target.value})} /></div>
            <div><label className="admin-label">Institution</label><input className="admin-input" value={form.institution||''} onChange={e=>setForm({...form,institution:e.target.value})} /></div>
            <div><label className="admin-label">Country</label><input className="admin-input" value={form.country||''} onChange={e=>setForm({...form,country:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Expertise</label><input className="admin-input" value={form.expertise||''} onChange={e=>setForm({...form,expertise:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Bio</label><textarea className="admin-input min-h-[90px]" value={form.bio||''} onChange={e=>setForm({...form,bio:e.target.value})} /></div>
            <div><label className="admin-label">Status</label><select className="admin-input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

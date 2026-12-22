import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';

const empty = { label: '', path: '', sort_order: 0, is_active: 1, open_in_new_tab: 0, location: 'header', parent_id: '' };

export default function NavigationAdmin() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    const res = await api.get('/admin/navigation');
    setItems(res.data.navigation || []);
  };
  useEffect(() => { load().catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, parent_id: form.parent_id || null };
      if (editing) await api.put(`/admin/navigation/${editing.id}`, payload);
      else await api.post('/admin/navigation', payload);
      toast.success('Saved.');
      setOpen(false); setEditing(null); setForm(empty); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };

  const edit = (it) => { setEditing(it); setForm({ ...empty, ...it, parent_id: it.parent_id || '' }); setOpen(true); };
  const del = async (id) => { if (!confirm('Delete this menu item?')) return; await api.delete(`/admin/navigation/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Navbar Management</h1>
          <p className="text-gray-500 mt-1">Manage website navigation links.</p>
        </div>
        <button className="btn-primary" onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}>Add Menu Item</button>
      </div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Label</th><th className="th">Path</th><th className="th">Order</th><th className="th">Active</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td className="td font-medium text-gray-900">{it.label}</td>
                <td className="td">{it.path}</td>
                <td className="td">{it.sort_order}</td>
                <td className="td">{it.is_active ? <span className="text-green-700 font-medium">Yes</span> : <span className="text-gray-500">No</span>}</td>
                <td className="td">
                  <div className="flex gap-2">
                    <button onClick={() => edit(it)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300 hover:text-brand-600">Edit</button>
                    <button onClick={() => del(it.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td className="td text-gray-500" colSpan={5}>No navigation items found.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={open} title={editing ? 'Edit Menu Item' : 'Add Menu Item'} onClose={() => setOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Label</label><input className="admin-input" value={form.label} onChange={e=>setForm({...form,label:e.target.value})} required /></div>
            <div><label className="admin-label">Path / URL</label><input className="admin-input" value={form.path} onChange={e=>setForm({...form,path:e.target.value})} required placeholder="/journals" /></div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={form.sort_order} onChange={e=>setForm({...form,sort_order:Number(e.target.value)})} /></div>
            <div><label className="admin-label">Location</label><select className="admin-input" value={form.location} onChange={e=>setForm({...form,location:e.target.value})}><option value="header">Header</option><option value="footer">Footer</option></select></div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked?1:0})} /> Active</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.open_in_new_tab)} onChange={e=>setForm({...form,open_in_new_tab:e.target.checked?1:0})} /> Open in new tab</label>
          </div>
          <div className="flex gap-3 justify-end"><button type="button" onClick={()=>setOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

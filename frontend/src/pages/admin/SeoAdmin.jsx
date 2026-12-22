import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';

const empty = { page_key:'', page_type:'page', title:'', description:'', keywords:'', og_image:'', canonical_url:'' };

export default function SeoAdmin() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const load = async () => { const res = await api.get('/admin/seo'); setItems(res.data.seo || []); };
  useEffect(()=>{ load().catch(()=>{}); }, []);
  const save = async (e) => { e.preventDefault(); try { if (editing) await api.put(`/admin/seo/${editing.id}`, form); else await api.post('/admin/seo', form); toast.success('SEO saved.'); setOpen(false); load(); } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); } };
  const del = async (id) => { if(!confirm('Delete this SEO record?')) return; await api.delete(`/admin/seo/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">SEO Management</h1><p className="text-gray-500 mt-1">Manage page titles, meta descriptions, and SEO metadata.</p></div><button className="btn-primary" onClick={()=>{ setEditing(null); setForm(empty); setOpen(true); }}>Add SEO Record</button></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Page Key</th><th className="th">Type</th><th className="th">Title</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(s => (<tr key={s.id}><td className="td font-mono text-xs">{s.page_key}</td><td className="td">{s.page_type}</td><td className="td">{s.title}</td><td className="td"><div className="flex gap-2"><button onClick={()=>{setEditing(s); setForm({...empty,...s}); setOpen(true);}} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">Edit</button><button onClick={()=>del(s.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td></tr>))}
            {items.length===0 && <tr><td className="td text-gray-500" colSpan={4}>No SEO records.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={open} title={editing ? 'Edit SEO Record' : 'Add SEO Record'} onClose={()=>setOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Page Key</label><input className="admin-input" value={form.page_key} onChange={e=>setForm({...form,page_key:e.target.value})} required placeholder="home, journals, contact..." /></div>
            <div><label className="admin-label">Page Type</label><input className="admin-input" value={form.page_type} onChange={e=>setForm({...form,page_type:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Meta Title</label><input className="admin-input" value={form.title||''} onChange={e=>setForm({...form,title:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Meta Description</label><textarea className="admin-input min-h-[90px]" value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Keywords</label><input className="admin-input" value={form.keywords||''} onChange={e=>setForm({...form,keywords:e.target.value})} /></div>
            <div><label className="admin-label">OG Image URL</label><input className="admin-input" value={form.og_image||''} onChange={e=>setForm({...form,og_image:e.target.value})} /></div>
            <div><label className="admin-label">Canonical URL</label><input className="admin-input" value={form.canonical_url||''} onChange={e=>setForm({...form,canonical_url:e.target.value})} /></div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

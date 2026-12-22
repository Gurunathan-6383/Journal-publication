import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';
import RichTextEditor from '../../components/RichTextEditor';

const empty = { title:'', slug:'', excerpt:'', content:'', publish_date:'', is_published:1, image_path:'' };

export default function AnnouncementsAdmin() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [image, setImage] = useState(null);
  const load = async () => { const res = await api.get('/admin/announcements'); setItems(res.data.announcements || []); };
  useEffect(()=>{ load().catch(()=>{}); }, []);
  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v])=>fd.append(k, v ?? ''));
      if (image) fd.append('image', image);
      if (editing) await api.put(`/admin/announcements/${editing.id}`, fd, { headers:{'Content-Type':'multipart/form-data'} });
      else await api.post('/admin/announcements', fd, { headers:{'Content-Type':'multipart/form-data'} });
      toast.success('Announcement saved.'); setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const edit = (a) => { setEditing(a); setForm({ ...empty, ...a, publish_date: a.publish_date ? String(a.publish_date).slice(0,10) : '' }); setImage(null); setOpen(true); };
  const del = async (id) => { if(!confirm('Delete this announcement?')) return; await api.delete(`/admin/announcements/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">News & Announcements</h1><p className="text-gray-500 mt-1">Manage announcements displayed on the website.</p></div><button className="btn-primary" onClick={()=>{ setEditing(null); setForm(empty); setImage(null); setOpen(true); }}>Add Announcement</button></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Title</th><th className="th">Date</th><th className="th">Published</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(a => (
              <tr key={a.id}><td className="td font-medium text-gray-900">{a.title}</td><td className="td">{a.publish_date ? new Date(a.publish_date).toLocaleDateString() : '-'}</td><td className="td">{a.is_published ? 'Yes' : 'No'}</td><td className="td"><div className="flex gap-2"><button onClick={()=>edit(a)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">Edit</button><button onClick={()=>del(a.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td></tr>
            ))}
            {items.length===0 && <tr><td className="td text-gray-500" colSpan={4}>No announcements.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={open} title={editing ? 'Edit Announcement' : 'Add Announcement'} onClose={()=>setOpen(false)} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2"><label className="admin-label">Title</label><input className="admin-input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required /></div>
            <div><label className="admin-label">Slug</label><input className="admin-input" value={form.slug||''} onChange={e=>setForm({...form,slug:e.target.value})} /></div>
            <div><label className="admin-label">Publish Date</label><input type="date" className="admin-input" value={form.publish_date||''} onChange={e=>setForm({...form,publish_date:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Excerpt</label><textarea className="admin-input min-h-[70px]" value={form.excerpt||''} onChange={e=>setForm({...form,excerpt:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Content</label><RichTextEditor value={form.content||''} onChange={v=>setForm({...form,content:v})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Image</label>{form.image_path && !image && <img src={assetUrl(form.image_path)} alt="" className="h-24 rounded border mb-2 object-cover" />}<input type="file" accept="image/*" onChange={e=>setImage(e.target.files?.[0]||null)} className="block w-full text-sm" /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_published)} onChange={e=>setForm({...form,is_published:e.target.checked?1:0})} /> Published</label>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

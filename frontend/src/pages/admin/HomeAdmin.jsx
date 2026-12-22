import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';

const empty = { section_key: '', title: '', subtitle: '', content: '', image_path: '', button_text: '', button_link: '', extra_json: '', sort_order: 0, is_active: 1 };

export default function HomeAdmin() {
  const [sections, setSections] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  const load = async () => { const res = await api.get('/admin/home-sections'); setSections(res.data.sections || []); };
  useEffect(() => { load().catch(() => {}); }, []);

  const openNew = () => { setEditing(null); setForm(empty); setImageFile(null); setOpen(true); };
  const edit = (s) => {
    setEditing(s);
    setForm({
      section_key: s.section_key || '',
      title: s.title || '',
      subtitle: s.subtitle || '',
      content: typeof s.content === 'string' ? s.content : JSON.stringify(s.content_parsed ?? s.content ?? '', null, 2),
      image_path: s.image_path || '',
      button_text: s.button_text || '',
      button_link: s.button_link || '',
      extra_json: typeof s.extra_json === 'string' ? s.extra_json : JSON.stringify(s.extra ?? s.extra_json ?? '', null, 2),
      sort_order: s.sort_order || 0,
      is_active: s.is_active ? 1 : 0,
    });
    setImageFile(null);
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v ?? ''));
      if (imageFile) fd.append('image', imageFile);
      if (editing) await api.put(`/admin/home-sections/${editing.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      else await api.post('/admin/home-sections', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Section saved.');
      setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };

  const del = async (id) => { if (!confirm('Delete this section?')) return; await api.delete(`/admin/home-sections/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Home Page Management</h1>
          <p className="text-gray-500 mt-1">Edit homepage sections, content, images, order, and visibility.</p>
        </div>
        <button className="btn-primary" onClick={openNew}>Add Section</button>
      </div>

      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Order</th><th className="th">Key</th><th className="th">Title</th><th className="th">Active</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {sections.map(s => (
              <tr key={s.id}>
                <td className="td">{s.sort_order}</td>
                <td className="td font-mono text-xs">{s.section_key}</td>
                <td className="td"><div className="font-medium text-gray-900">{s.title}</div><div className="text-xs text-gray-500 line-clamp-1">{s.subtitle}</div></td>
                <td className="td">{s.is_active ? 'Yes' : 'No'}</td>
                <td className="td">
                  <div className="flex gap-2">
                    <button onClick={() => edit(s)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300 hover:text-brand-600">Edit</button>
                    <button onClick={() => del(s.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {sections.length === 0 && <tr><td className="td text-gray-500" colSpan={5}>No sections found.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={open} title={editing ? 'Edit Home Section' : 'Add Home Section'} onClose={() => setOpen(false)} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Section Key (unique)</label><input className="admin-input" value={form.section_key} onChange={e=>setForm({...form,section_key:e.target.value})} required placeholder="e.g. hero, about, why_publish" /></div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={form.sort_order} onChange={e=>setForm({...form,sort_order:Number(e.target.value)})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Title</label><input className="admin-input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required /></div>
            <div className="md:col-span-2"><label className="admin-label">Subtitle</label><input className="admin-input" value={form.subtitle} onChange={e=>setForm({...form,subtitle:e.target.value})} /></div>
            <div className="md:col-span-2">
              <label className="admin-label">Content (JSON or text)</label>
              <textarea className="admin-input min-h-[140px] font-mono text-xs" value={form.content} onChange={e=>setForm({...form,content:e.target.value})} placeholder='{"body":"..."} or JSON for items/steps' />
              <p className="text-xs text-gray-500 mt-1">For why/process sections, use JSON like {"{"}"items":[{"{"}"title":"...","description":"..."{"}"}]{"}"} or {"{"}"steps":[...]{"}"}.</p>
            </div>
            <div><label className="admin-label">Button Text</label><input className="admin-input" value={form.button_text} onChange={e=>setForm({...form,button_text:e.target.value})} /></div>
            <div><label className="admin-label">Button Link</label><input className="admin-input" value={form.button_link} onChange={e=>setForm({...form,button_link:e.target.value})} placeholder="/journals" /></div>
            <div className="md:col-span-2">
              <label className="admin-label">Image</label>
              {form.image_path && !imageFile && <img src={assetUrl(form.image_path)} alt="" className="h-24 rounded border mb-2 object-cover" />}
              <input type="file" accept="image/*" onChange={e=>setImageFile(e.target.files?.[0] || null)} className="block w-full text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="admin-label">Extra JSON (optional)</label>
              <textarea className="admin-input min-h-[90px] font-mono text-xs" value={form.extra_json} onChange={e=>setForm({...form,extra_json:e.target.value})} placeholder='{"secondaryButtonText":"...","secondaryButtonLink":"..."}' />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked?1:0})} /> Active / visible</label>
          <div className="flex gap-3 justify-end"><button type="button" onClick={()=>setOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save Section</button></div>
        </form>
      </Modal>
    </div>
  );
}

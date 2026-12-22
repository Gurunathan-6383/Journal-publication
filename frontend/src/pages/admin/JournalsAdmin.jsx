import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';

const empty = { name: '', slug: '', issn_print: '', issn_online: '', short_description: '', subject_area: '', publisher: 'S3 Publications', language: 'English', year_started: '', publication_frequency: '', publication_format: 'Online', review_process: 'Double-blind peer review', contact_email: '', is_active: 1 };

export default function JournalsAdmin() {
  const [journals, setJournals] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [cover, setCover] = useState(null);

  const load = async () => { const res = await api.get('/admin/journals'); setJournals(res.data.journals || []); };
  useEffect(() => { load().catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v ?? ''));
      if (cover) fd.append('cover_image', cover);
      await api.post('/admin/journals', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Journal created.');
      setOpen(false); setForm(empty); setCover(null); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to create journal.'); }
  };

  const del = async (id) => {
    if (!confirm('Delete this journal and all its related content?')) return;
    await api.delete(`/admin/journals/${id}`);
    toast.success('Journal deleted.');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Journal Management</h1>
          <p className="text-gray-500 mt-1">Create and manage journals. Each journal gets its own details page and sidebar menu.</p>
        </div>
        <button className="btn-primary" onClick={() => { setForm(empty); setCover(null); setOpen(true); }}>Add Journal</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {journals.map(j => (
          <div key={j.id} className="admin-card overflow-hidden">
            <div className="h-44 bg-orange-50 border-b border-gray-100 flex items-center justify-center overflow-hidden">
              {j.cover_image ? <img src={assetUrl(j.cover_image)} alt={j.name} className="w-full h-full object-cover" /> : <div className="text-brand-500 font-bold text-lg px-6 text-center">{j.name}</div>}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-gray-900">{j.name}</h3>
                  <p className="text-xs text-gray-500 mt-1">/{j.slug}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${j.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{j.is_active ? 'Active' : 'Hidden'}</span>
              </div>
              <p className="text-sm text-gray-600 mt-3 line-clamp-2">{j.short_description || 'No short description yet.'}</p>
              <div className="mt-4 flex gap-2 flex-wrap">
                <Link to={`/admin/journals/${j.id}`} className="btn-primary !py-2 !px-4 text-sm">Manage</Link>
                <Link to={`/journals/${j.slug}`} target="_blank" className="btn-secondary !py-2 !px-4 text-sm">View</Link>
                <button onClick={() => del(j.id)} className="px-4 py-2 text-sm font-medium rounded-md border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {journals.length === 0 && <div className="admin-card p-10 text-center text-gray-500 md:col-span-2 xl:col-span-3">No journals yet. Click "Add Journal" to create one.</div>}
      </div>

      <Modal open={open} title="Add New Journal" onClose={() => setOpen(false)} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2"><label className="admin-label">Journal Name *</label><input className="admin-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></div>
            <div><label className="admin-label">Slug (optional)</label><input className="admin-input" value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="auto-from-name" /></div>
            <div><label className="admin-label">Subject Area</label><input className="admin-input" value={form.subject_area} onChange={e=>setForm({...form,subject_area:e.target.value})} /></div>
            <div><label className="admin-label">ISSN (Print)</label><input className="admin-input" value={form.issn_print} onChange={e=>setForm({...form,issn_print:e.target.value})} /></div>
            <div><label className="admin-label">ISSN (Online)</label><input className="admin-input" value={form.issn_online} onChange={e=>setForm({...form,issn_online:e.target.value})} /></div>
            <div><label className="admin-label">Frequency</label><input className="admin-input" value={form.publication_frequency} onChange={e=>setForm({...form,publication_frequency:e.target.value})} placeholder="Monthly / Quarterly" /></div>
            <div><label className="admin-label">Year Started</label><input className="admin-input" value={form.year_started} onChange={e=>setForm({...form,year_started:e.target.value})} /></div>
            <div><label className="admin-label">Publication Format</label><input className="admin-input" value={form.publication_format} onChange={e=>setForm({...form,publication_format:e.target.value})} /></div>
            <div><label className="admin-label">Language</label><input className="admin-input" value={form.language} onChange={e=>setForm({...form,language:e.target.value})} /></div>
            <div><label className="admin-label">Review Process</label><input className="admin-input" value={form.review_process} onChange={e=>setForm({...form,review_process:e.target.value})} /></div>
            <div><label className="admin-label">Contact Email</label><input className="admin-input" value={form.contact_email} onChange={e=>setForm({...form,contact_email:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Short Description</label><textarea className="admin-input min-h-[90px]" value={form.short_description} onChange={e=>setForm({...form,short_description:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Cover Image</label><input type="file" accept="image/*" onChange={e=>setCover(e.target.files?.[0]||null)} className="block w-full text-sm" /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked?1:0})} /> Active</label>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Create Journal</button></div>
        </form>
      </Modal>
    </div>
  );
}

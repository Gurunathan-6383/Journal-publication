import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';
import RichTextEditor from '../../components/RichTextEditor';

const empty = {
  name: '',
  year_started: '',
  publication_frequency: '',
  publication_format: '',
  language: '',
  subject_area: '',
  review_process: '',
  contact_email: '',
  short_description: '',
  description: '',
  is_active: 1,
};

export default function JournalsAdmin() {
  const navigate = useNavigate();
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [cover, setCover] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [fileKey, setFileKey] = useState(0);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/journals');
      const list = res.data.journals || [];
      setJournals(list);
      if (list.length > 0) {
        navigate(`/admin/journals/${list[0].id}`, { replace: true });
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load().catch(() => {}); }, []);

  useEffect(() => {
    if (!cover) { setCoverPreview(''); return; }
    const url = URL.createObjectURL(cover);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const resetForm = () => {
    setForm(empty);
    setCover(null);
    setFileKey((k) => k + 1);
  };

  const closeModal = () => { setOpen(false); resetForm(); };

  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v ?? ''));
      if (cover) fd.append('cover_image', cover);
      await api.post('/admin/journals', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Journal created.');
      closeModal();
      load();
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
        <button className="btn-primary" onClick={() => { resetForm(); setOpen(true); }}>Add Journal</button>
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
                <Link to={`/admin/journals/${j.id}`} className="btn-primary !py-2 !px-4 text-sm">Manage / Edit</Link>
                <Link to={`/journals/${j.slug}`} target="_blank" className="btn-secondary !py-2 !px-4 text-sm">View</Link>
                <button onClick={() => del(j.id)} className="px-4 py-2 text-sm font-medium rounded-md border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {journals.length === 0 && <div className="admin-card p-10 text-center text-gray-500 md:col-span-2 xl:col-span-3">No journals yet. Click "Add Journal" to create one.</div>}
      </div>

      <Modal open={open} title="Add New Journal" onClose={closeModal} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Journal Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2"><label className="admin-label">Journal Name *</label><input className="admin-input" value={form.name} onChange={e=>set('name', e.target.value)} required /></div>
            <div><label className="admin-label">Year Started</label><input className="admin-input" value={form.year_started} onChange={e=>set('year_started', e.target.value)} placeholder="2026" /></div>
            <div><label className="admin-label">Frequency</label><input className="admin-input" value={form.publication_frequency} onChange={e=>set('publication_frequency', e.target.value)} placeholder="Two issues per year" /></div>
            <div className="md:col-span-2"><label className="admin-label">Format of Publication</label><input className="admin-input" value={form.publication_format} onChange={e=>set('publication_format', e.target.value)} placeholder="Fully Open Access and Online" /></div>
            <div><label className="admin-label">Language</label><input className="admin-input" value={form.language} onChange={e=>set('language', e.target.value)} placeholder="English" /></div>
            <div><label className="admin-label">Subject</label><input className="admin-input" value={form.subject_area} onChange={e=>set('subject_area', e.target.value)} placeholder="Multidisciplinary Subjects" /></div>
            <div><label className="admin-label">Review Process</label><input className="admin-input" value={form.review_process} onChange={e=>set('review_process', e.target.value)} placeholder="Peer Review" /></div>
            <div><label className="admin-label">Any Queries / Contact Email</label><input type="email" className="admin-input" value={form.contact_email} onChange={e=>set('contact_email', e.target.value)} placeholder="ai@jpub.org" /></div>
            <div className="md:col-span-2"><label className="admin-label">Short Description</label><textarea className="admin-input min-h-[90px]" value={form.short_description} onChange={e=>set('short_description', e.target.value)} /></div>
            <div className="md:col-span-2"><label className="admin-label">About / Journal Description</label><RichTextEditor value={form.description} onChange={v=>set('description', v)} /></div>
            <div className="md:col-span-2">
              <label className="admin-label">Journal Poster / Cover Image</label>
              {coverPreview && <img src={coverPreview} alt="Journal poster preview" className="h-32 rounded border mb-2 object-contain bg-orange-50/40" />}
              <input key={fileKey} type="file" accept="image/*" onChange={e=>setCover(e.target.files?.[0]||null)} className="block w-full text-sm" />
              {cover && <p className="text-xs text-gray-500 mt-1">Selected: {cover.name}. Choose another file to replace it before saving.</p>}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>set('is_active', e.target.checked?1:0)} /> Active (visible on website)</label>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={closeModal}>Cancel</button><button type="submit" className="btn-primary">Create Journal</button></div>
        </form>
      </Modal>
    </div>
  );
}

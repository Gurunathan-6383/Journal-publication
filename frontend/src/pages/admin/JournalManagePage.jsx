import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import RichTextEditor from '../../components/RichTextEditor';
import Modal from '../../components/ui/Modal';

const tabs = ['Details', 'Journal Content', 'Sidebar Menu', 'Editorial Board', 'Volumes & Issues'];

export default function JournalManagePage() {
  const { id } = useParams();
  const [tab, setTab] = useState('Details');
  const [journal, setJournal] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadJournal = async () => {
    const res = await api.get(`/admin/journals/${id}`);
    setJournal(res.data.journal);
  };

  useEffect(() => { setLoading(true); loadJournal().catch(() => toast.error('Failed to load journal.')).finally(() => setLoading(false)); }, [id]);

  if (loading) return <div className="p-8 text-gray-500">Loading journal...</div>;
  if (!journal) return <div className="p-8">Journal not found.</div>;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-sm text-gray-500 mb-1"><Link to="/admin/journals" className="text-brand-600 hover:underline">Journals</Link> / Manage</div>
          <h1 className="text-2xl font-bold text-gray-900">{journal.name}</h1>
          <p className="text-gray-500 mt-1">Manage journal details, sidebar menu, content, editorial board, volumes, issues, and articles.</p>
        </div>
        <Link to={`/journals/${journal.slug}`} target="_blank" className="btn-secondary">View Public Page</Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-md text-sm font-semibold border ${tab === t ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-gray-700 border-gray-300 hover:border-brand-300'}`}>{t}</button>
        ))}
      </div>

      {tab === 'Details' && <DetailsTab journal={journal} onSaved={loadJournal} />}
      {tab === 'Journal Content' && <ContentTab journal={journal} onSaved={loadJournal} />}
      {tab === 'Sidebar Menu' && <MenuTab journalId={id} />}
      {tab === 'Editorial Board' && <BoardTab journalId={id} />}
      {tab === 'Volumes & Issues' && <VolumesTab journalId={id} />}
    </div>
  );
}

function DetailsTab({ journal, onSaved }) {
  const [form, setForm] = useState({ ...journal });
  const [cover, setCover] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [fileKey, setFileKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const set = (k,v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!cover) { setCoverPreview(''); return; }
    const url = URL.createObjectURL(cover);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      const fields = ['name','short_description','description','subject_area','publisher','language','year_started','publication_frequency','publication_format','review_process','contact_email','is_active'];
      fields.forEach(k => fd.append(k, form[k] ?? ''));
      if (cover) fd.append('cover_image', cover);
      const res = await api.put(`/admin/journals/${journal.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.data?.journal) setForm({ ...res.data.journal });
      setCover(null);
      setFileKey((k) => k + 1);
      toast.success('Journal details saved.');
      onSaved();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={save} className="admin-card p-6 space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">Journal Details</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2"><label className="admin-label">Journal Name</label><input className="admin-input" value={form.name||''} onChange={e=>set('name',e.target.value)} required /></div>
        <div><label className="admin-label">Year Started</label><input className="admin-input" value={form.year_started||''} onChange={e=>set('year_started',e.target.value)} placeholder="2026" /></div>
        <div><label className="admin-label">Frequency</label><input className="admin-input" value={form.publication_frequency||''} onChange={e=>set('publication_frequency',e.target.value)} placeholder="Two issues per year" /></div>
        <div className="md:col-span-2"><label className="admin-label">Format of Publication</label><input className="admin-input" value={form.publication_format||''} onChange={e=>set('publication_format',e.target.value)} placeholder="Fully Open Access and Online" /></div>
        <div><label className="admin-label">Language</label><input className="admin-input" value={form.language||''} onChange={e=>set('language',e.target.value)} placeholder="English" /></div>
        <div><label className="admin-label">Subject</label><input className="admin-input" value={form.subject_area||''} onChange={e=>set('subject_area',e.target.value)} placeholder="Multidisciplinary Subjects" /></div>
        <div><label className="admin-label">Review Process</label><input className="admin-input" value={form.review_process||''} onChange={e=>set('review_process',e.target.value)} placeholder="Peer Review" /></div>
        <div><label className="admin-label">Any Queries / Contact Email</label><input type="email" className="admin-input" value={form.contact_email||''} onChange={e=>set('contact_email',e.target.value)} placeholder="ai@jpub.org" /></div>
        <div className="md:col-span-2"><label className="admin-label">Short Description</label><textarea className="admin-input min-h-[90px]" value={form.short_description||''} onChange={e=>set('short_description',e.target.value)} /></div>
        <div className="md:col-span-2"><label className="admin-label">About / Journal Description</label><RichTextEditor value={form.description||''} onChange={v=>set('description',v)} /></div>
        <div className="md:col-span-2">
          <label className="admin-label">Journal Poster / Cover Image</label>
          {(coverPreview || form.cover_image) && (
            <img
              src={coverPreview || assetUrl(form.cover_image)}
              alt="Journal poster preview"
              className="h-32 rounded border mb-2 object-contain bg-orange-50/40"
            />
          )}
          <input key={fileKey} type="file" accept="image/*" onChange={e=>setCover(e.target.files?.[0]||null)} className="block w-full text-sm" />
          {cover && <p className="text-xs text-gray-500 mt-1">Selected: {cover.name}. Choose another file to replace it before saving.</p>}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>set('is_active', e.target.checked?1:0)} /> Active (visible on website)</label>
      <div className="flex justify-end"><button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Details'}</button></div>
    </form>
  );
}

function ContentTab({ journal, onSaved }) {
  const [form, setForm] = useState({
    aims_scope: journal.aims_scope || '',
    author_guidelines: journal.author_guidelines || '',
    reviewer_guidelines: journal.reviewer_guidelines || '',
    editor_guidelines: journal.editor_guidelines || '',
    publication_ethics: journal.publication_ethics || '',
    open_access_policy: journal.open_access_policy || '',
    plagiarism_policy: journal.plagiarism_policy || '',
    publication_charges: journal.publication_charges || '',
    indexing_info: journal.indexing_info || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k,v) => setForm(f => ({...f,[k]:v}));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/journals/${journal.id}`, form);
      toast.success('Journal content saved.');
      onSaved();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  const fields = [
    ['aims_scope', 'Aims and Scope'],
    ['author_guidelines', 'Author Guidelines'],
    ['reviewer_guidelines', 'Reviewer Guidelines'],
    ['editor_guidelines', 'Editor Guidelines'],
    ['publication_ethics', 'Ethical Principles and Publication Policy'],
    ['open_access_policy', 'Open Access Policy'],
    ['plagiarism_policy', 'Plagiarism Policy'],
    ['publication_charges', 'Article Processing Charges'],
    ['indexing_info', 'Indexing Information'],
  ];

  return (
    <form onSubmit={save} className="space-y-5">
      <div className="admin-card p-6">
        <h2 className="text-lg font-semibold text-gray-900">Journal Content</h2>
        <p className="text-sm text-gray-500 mt-1">Edit the content shown on journal pages. This is used by the corresponding sidebar menu pages.</p>
      </div>
      {fields.map(([key, label]) => (
        <div key={key} className="admin-card p-6">
          <label className="admin-label text-base font-semibold mb-2 block">{label}</label>
          <RichTextEditor value={form[key]} onChange={v=>set(key,v)} minHeight={160} />
        </div>
      ))}
      <div className="flex justify-end"><button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save All Content'}</button></div>
    </form>
  );
}

function MenuTab({ journalId }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ label:'', slug:'', menu_type:'page', content:'', link_url:'', sort_order:0, is_active:1, show_in_sidebar:1, parent_id:'' });

  const load = async () => { const res = await api.get(`/admin/journals/${journalId}/menu`); setItems(res.data.menu || []); };
  useEffect(() => { load().catch(()=>{}); }, [journalId]);

  const openNew = () => { setEditing(null); setForm({ label:'', slug:'', menu_type:'page', content:'', link_url:'', sort_order: items.length + 1, is_active:1, show_in_sidebar:1, parent_id:'' }); setOpen(true); };
  const edit = (it) => { setEditing(it); setForm({ ...it, parent_id: it.parent_id || '' }); setOpen(true); };
  const save = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, parent_id: form.parent_id || null };
      if (editing) await api.put(`/admin/journals/${journalId}/menu/${editing.id}`, payload);
      else await api.post(`/admin/journals/${journalId}/menu`, payload);
      toast.success('Menu item saved.'); setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const del = async (id) => { if (!confirm('Delete this menu item?')) return; await api.delete(`/admin/journals/${journalId}/menu/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-4">
      <div className="admin-card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Journal Sidebar Menu</h2>
          <p className="text-sm text-gray-500 mt-1">Add, edit, reorder, enable/disable, or delete menu items. Changes appear on the journal page automatically.</p>
        </div>
        <button className="btn-primary" onClick={openNew}>Add Menu Item</button>
      </div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Order</th><th className="th">Label</th><th className="th">Slug</th><th className="th">Type</th><th className="th">Active</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(it => (
              <tr key={it.id}>
                <td className="td">{it.sort_order}</td>
                <td className="td font-medium text-gray-900">{it.label}</td>
                <td className="td font-mono text-xs">{it.slug}</td>
                <td className="td">{it.menu_type}</td>
                <td className="td">{it.is_active ? 'Yes' : 'No'}</td>
                <td className="td">
                  <div className="flex gap-2">
                    <button onClick={()=>edit(it)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300 hover:text-brand-600">Edit</button>
                    <button onClick={()=>del(it.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>No menu items.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={open} title={editing ? 'Edit Menu Item' : 'Add Menu Item'} onClose={()=>setOpen(false)} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Label</label><input className="admin-input" value={form.label} onChange={e=>setForm({...form,label:e.target.value})} required /></div>
            <div><label className="admin-label">Slug</label><input className="admin-input" value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="auto-from-label" /></div>
            <div><label className="admin-label">Menu Type</label>
              <select className="admin-input" value={form.menu_type} onChange={e=>setForm({...form,menu_type:e.target.value})}>
                <option value="page">Page (custom content)</option>
                <option value="built_in">Built-in</option>
                <option value="link">External/Internal Link</option>
              </select>
            </div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={form.sort_order} onChange={e=>setForm({...form,sort_order:Number(e.target.value)})} /></div>
            {form.menu_type === 'link' && <div className="md:col-span-2"><label className="admin-label">Link URL</label><input className="admin-input" value={form.link_url||''} onChange={e=>setForm({...form,link_url:e.target.value})} placeholder="https://..." /></div>}
            <div className="md:col-span-2"><label className="admin-label">Page Content (for page/built-in items)</label><RichTextEditor value={form.content||''} onChange={v=>setForm({...form,content:v})} /></div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked?1:0})} /> Active</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.show_in_sidebar)} onChange={e=>setForm({...form,show_in_sidebar:e.target.checked?1:0})} /> Show in sidebar</label>
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save Menu Item</button></div>
        </form>
      </Modal>
    </div>
  );
}

function BoardTab({ journalId }) {
  const [members, setMembers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [photo, setPhoto] = useState(null);
  const empty = { name:'', designation:'', department:'', institution:'', country:'', bio:'', email:'', research_interests:'', member_role:'Editorial Board Member', sort_order:0, is_active:1 };
  const [form, setForm] = useState(empty);

  const load = async () => { const res = await api.get(`/admin/journals/${journalId}/editorial-board`); setMembers(res.data.members || []); };
  useEffect(()=>{ load().catch(()=>{}); }, [journalId]);

  const openNew = () => { setEditing(null); setForm(empty); setPhoto(null); setOpen(true); };
  const edit = (m) => { setEditing(m); setForm({ ...empty, ...m }); setPhoto(null); setOpen(true); };
  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v ?? ''));
      if (photo) fd.append('photo', photo);
      if (editing) await api.put(`/admin/journals/${journalId}/editorial-board/${editing.id}`, fd, { headers: { 'Content-Type':'multipart/form-data' } });
      else await api.post(`/admin/journals/${journalId}/editorial-board`, fd, { headers: { 'Content-Type':'multipart/form-data' } });
      toast.success('Member saved.'); setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const del = async (id) => { if (!confirm('Delete this member?')) return; await api.delete(`/admin/journals/${journalId}/editorial-board/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-4">
      <div className="admin-card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div><h2 className="text-lg font-semibold text-gray-900">Editorial Board</h2><p className="text-sm text-gray-500 mt-1">Manage editorial board members for this journal.</p></div>
        <button className="btn-primary" onClick={openNew}>Add Member</button>
      </div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Role</th><th className="th">Institution</th><th className="th">Order</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {members.map(m => (
              <tr key={m.id}>
                <td className="td"><div className="font-medium text-gray-900">{m.name}</div><div className="text-xs text-gray-500">{m.email}</div></td>
                <td className="td">{m.member_role || m.designation}</td>
                <td className="td">{m.institution}</td>
                <td className="td">{m.sort_order}</td>
                <td className="td"><div className="flex gap-2"><button onClick={()=>edit(m)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">Edit</button><button onClick={()=>del(m.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button></div></td>
              </tr>
            ))}
            {members.length === 0 && <tr><td className="td text-gray-500" colSpan={5}>No members yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={open} title={editing ? 'Edit Member' : 'Add Editorial Board Member'} onClose={()=>setOpen(false)} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Name *</label><input className="admin-input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></div>
            <div><label className="admin-label">Role / Title</label><input className="admin-input" value={form.member_role} onChange={e=>setForm({...form,member_role:e.target.value})} placeholder="Editor-in-Chief" /></div>
            <div><label className="admin-label">Designation</label><input className="admin-input" value={form.designation||''} onChange={e=>setForm({...form,designation:e.target.value})} /></div>
            <div><label className="admin-label">Department</label><input className="admin-input" value={form.department||''} onChange={e=>setForm({...form,department:e.target.value})} /></div>
            <div><label className="admin-label">Institution</label><input className="admin-input" value={form.institution||''} onChange={e=>setForm({...form,institution:e.target.value})} /></div>
            <div><label className="admin-label">Country</label><input className="admin-input" value={form.country||''} onChange={e=>setForm({...form,country:e.target.value})} /></div>
            <div><label className="admin-label">Email</label><input className="admin-input" value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})} /></div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={form.sort_order||0} onChange={e=>setForm({...form,sort_order:Number(e.target.value)})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Research Interests</label><textarea className="admin-input min-h-[80px]" value={form.research_interests||''} onChange={e=>setForm({...form,research_interests:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Bio</label><textarea className="admin-input min-h-[100px]" value={form.bio||''} onChange={e=>setForm({...form,bio:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Photo</label>{form.photo && !photo && <img src={assetUrl(form.photo)} alt="" className="h-20 w-20 object-cover rounded border mb-2" />}<input type="file" accept="image/*" onChange={e=>setPhoto(e.target.files?.[0]||null)} className="block w-full text-sm" /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked?1:0})} /> Active</label>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save Member</button></div>
        </form>
      </Modal>
    </div>
  );
}

function VolumesTab({ journalId }) {
  const [volumes, setVolumes] = useState([]);
  const [issuesByVolume, setIssuesByVolume] = useState({});
  const [openVol, setOpenVol] = useState(false);
  const [openIssue, setOpenIssue] = useState(false);
  const [editingVol, setEditingVol] = useState(null);
  const [editingIssue, setEditingIssue] = useState(null);
  const [volForm, setVolForm] = useState({ volume_number:'', year:'', title:'', description:'', is_published:1, sort_order:0 });
  const [issueForm, setIssueForm] = useState({ volume_id:'', issue_number:'', title:'', publish_date:'', is_published:1, sort_order:0 });

  const load = async () => {
    const res = await api.get(`/admin/journals/${journalId}/volumes`);
    const vols = res.data.volumes || [];
    setVolumes(vols);
    const map = {};
    for (const v of vols) {
      const ir = await api.get(`/admin/journals/${journalId}/volumes/${v.id}/issues`);
      map[v.id] = ir.data.issues || [];
    }
    setIssuesByVolume(map);
  };
  useEffect(()=>{ load().catch(()=>{}); }, [journalId]);

  const saveVolume = async (e) => {
    e.preventDefault();
    try {
      if (editingVol) await api.put(`/admin/journals/${journalId}/volumes/${editingVol.id}`, volForm);
      else await api.post(`/admin/journals/${journalId}/volumes`, volForm);
      toast.success('Volume saved.'); setOpenVol(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const delVolume = async (vid) => { if(!confirm('Delete this volume and its issues?')) return; await api.delete(`/admin/journals/${journalId}/volumes/${vid}`); toast.success('Deleted.'); load(); };

  const saveIssue = async (e) => {
    e.preventDefault();
    try {
      const vid = issueForm.volume_id;
      if (!vid) return toast.error('Select a volume.');
      if (editingIssue) await api.put(`/admin/journals/${journalId}/volumes/${vid}/issues/${editingIssue.id}`, issueForm);
      else await api.post(`/admin/journals/${journalId}/volumes/${vid}/issues`, issueForm);
      toast.success('Issue saved.'); setOpenIssue(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const delIssue = async (vid, iid) => { if(!confirm('Delete this issue?')) return; await api.delete(`/admin/journals/${journalId}/volumes/${vid}/issues/${iid}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-4">
      <div className="admin-card p-5 flex items-center justify-between gap-4 flex-wrap">
        <div><h2 className="text-lg font-semibold text-gray-900">Volumes & Issues</h2><p className="text-sm text-gray-500 mt-1">Create volumes and issues for this journal. Articles can be assigned to them.</p></div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={()=>{ setEditingVol(null); setVolForm({ volume_number:'', year:new Date().getFullYear(), title:'', description:'', is_published:1, sort_order:0 }); setOpenVol(true); }}>Add Volume</button>
          <button className="btn-primary" onClick={()=>{ setEditingIssue(null); setIssueForm({ volume_id: volumes[0]?.id || '', issue_number:'', title:'', publish_date:'', is_published:1, sort_order:0 }); setOpenIssue(true); }}>Add Issue</button>
        </div>
      </div>

      {volumes.length === 0 ? (
        <div className="admin-card p-8 text-center text-gray-500">No volumes yet. Create a volume first, then add issues.</div>
      ) : volumes.map(v => (
        <div key={v.id} className="admin-card overflow-hidden">
          <div className="px-5 py-4 bg-orange-50 border-b border-orange-100 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-semibold text-gray-900">Volume {v.volume_number} {v.year ? `(${v.year})` : ''} {v.title ? `- ${v.title}` : ''}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{v.is_published ? 'Published' : 'Hidden'}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={()=>{ setEditingVol(v); setVolForm({ volume_number:v.volume_number||'', year:v.year||'', title:v.title||'', description:v.description||'', is_published:v.is_published?1:0, sort_order:v.sort_order||0 }); setOpenVol(true); }} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white">Edit</button>
              <button onClick={()=>delVolume(v.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 bg-white">Delete</button>
            </div>
          </div>
          <div className="p-5">
            {(issuesByVolume[v.id] || []).length === 0 ? <p className="text-sm text-gray-500">No issues in this volume.</p> : (
              <div className="space-y-2">
                {(issuesByVolume[v.id] || []).map(iss => (
                  <div key={iss.id} className="flex items-center justify-between gap-4 border border-gray-200 rounded-lg px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-900">Issue {iss.issue_number} {iss.title ? `- ${iss.title}` : ''}</p>
                      <p className="text-xs text-gray-500">{iss.publish_date ? new Date(iss.publish_date).toLocaleDateString() : 'No publish date'} · {iss.is_published ? 'Published' : 'Hidden'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={()=>{ setEditingIssue(iss); setIssueForm({ volume_id: v.id, issue_number: iss.issue_number||'', title: iss.title||'', publish_date: iss.publish_date ? String(iss.publish_date).slice(0,10) : '', is_published: iss.is_published?1:0, sort_order: iss.sort_order||0 }); setOpenIssue(true); }} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">Edit</button>
                      <button onClick={()=>delIssue(v.id, iss.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}

      <Modal open={openVol} title={editingVol ? 'Edit Volume' : 'Add Volume'} onClose={()=>setOpenVol(false)}>
        <form onSubmit={saveVolume} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Volume Number *</label><input className="admin-input" value={volForm.volume_number} onChange={e=>setVolForm({...volForm,volume_number:e.target.value})} required /></div>
            <div><label className="admin-label">Year</label><input type="number" className="admin-input" value={volForm.year} onChange={e=>setVolForm({...volForm,year:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Title (optional)</label><input className="admin-input" value={volForm.title} onChange={e=>setVolForm({...volForm,title:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Description</label><textarea className="admin-input min-h-[80px]" value={volForm.description} onChange={e=>setVolForm({...volForm,description:e.target.value})} /></div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={volForm.sort_order} onChange={e=>setVolForm({...volForm,sort_order:Number(e.target.value)})} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(volForm.is_published)} onChange={e=>setVolForm({...volForm,is_published:e.target.checked?1:0})} /> Published</label>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpenVol(false)}>Cancel</button><button type="submit" className="btn-primary">Save Volume</button></div>
        </form>
      </Modal>

      <Modal open={openIssue} title={editingIssue ? 'Edit Issue' : 'Add Issue'} onClose={()=>setOpenIssue(false)}>
        <form onSubmit={saveIssue} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Volume *</label>
              <select className="admin-input" value={issueForm.volume_id} onChange={e=>setIssueForm({...issueForm,volume_id:e.target.value})} required>
                <option value="">Select volume</option>
                {volumes.map(v => <option key={v.id} value={v.id}>Volume {v.volume_number} {v.year ? `(${v.year})` : ''}</option>)}
              </select>
            </div>
            <div><label className="admin-label">Issue Number *</label><input className="admin-input" value={issueForm.issue_number} onChange={e=>setIssueForm({...issueForm,issue_number:e.target.value})} required /></div>
            <div><label className="admin-label">Title (optional)</label><input className="admin-input" value={issueForm.title} onChange={e=>setIssueForm({...issueForm,title:e.target.value})} /></div>
            <div><label className="admin-label">Publish Date</label><input type="date" className="admin-input" value={issueForm.publish_date||''} onChange={e=>setIssueForm({...issueForm,publish_date:e.target.value})} /></div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={issueForm.sort_order} onChange={e=>setIssueForm({...issueForm,sort_order:Number(e.target.value)})} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(issueForm.is_published)} onChange={e=>setIssueForm({...issueForm,is_published:e.target.checked?1:0})} /> Published</label>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpenIssue(false)}>Cancel</button><button type="submit" className="btn-primary">Save Issue</button></div>
        </form>
      </Modal>
    </div>
  );
}

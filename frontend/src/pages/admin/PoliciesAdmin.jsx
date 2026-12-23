import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, ExternalLink, Eye, Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';
import RichTextEditor from '../../components/RichTextEditor';

const emptySection = { title: '', slug: '', short_description: '', content: '', sort_order: 0, status: 'draft' };
const emptyField = { field_key: '', label: '', placeholder: '', field_type: 'text', options: [], required: 0, sort_order: 0, is_active: 1, width: 'full' };

function fmtDate(v) {
  if (!v) return '-';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString();
}

export default function PoliciesAdmin() {
  const [tab, setTab] = useState('sections');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const openedAt = new Date().toISOString();
    api.put('/admin/policies/enquiries/mark-read', { before: openedAt })
      .then(() => window.dispatchEvent(new Event('s3-notifications-updated')))
      .catch(() => {});
  }, []);
  const [saving, setSaving] = useState(false);
  const [bundle, setBundle] = useState({ page: null, captcha: null, form: null, sections: [], fields: [] });

  const [sectionOpen, setSectionOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [sectionForm, setSectionForm] = useState(emptySection);
  const [previewSection, setPreviewSection] = useState(null);

  const [fieldOpen, setFieldOpen] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [fieldForm, setFieldForm] = useState(emptyField);
  const [fieldOptionsText, setFieldOptionsText] = useState('');

  const [enquiries, setEnquiries] = useState([]);
  const [enquiryLoading, setEnquiryLoading] = useState(false);
  const [enquiryFilter, setEnquiryFilter] = useState({ q: '', status: '', from: '', to: '' });
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/policies/bundle');
      setBundle({
        page: res.data.page || null,
        captcha: res.data.captcha || null,
        form: res.data.form || null,
        sections: res.data.sections || [],
        fields: (res.data.fields || []).map(f => ({ ...f, options: Array.isArray(f.options) ? f.options : [] })),
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load publisher policies settings.');
    } finally {
      setLoading(false);
    }
  };

  const loadEnquiries = async () => {
    setEnquiryLoading(true);
    try {
      const params = {};
      Object.entries(enquiryFilter).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await api.get('/admin/policies/enquiries', { params });
      setEnquiries(res.data.enquiries || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load enquiries.');
    } finally {
      setEnquiryLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (tab === 'enquiries') loadEnquiries(); }, [tab]); // eslint-disable-line

  const page = bundle.page || {};
  const captcha = bundle.captcha || {};
  const form = bundle.form || {};
  const sections = useMemo(() => [...(bundle.sections || [])].sort((a,b) => (Number(a.sort_order||0)-Number(b.sort_order||0)) || (a.id-b.id)), [bundle.sections]);
  const fields = useMemo(() => [...(bundle.fields || [])].sort((a,b) => (Number(a.sort_order||0)-Number(b.sort_order||0)) || (a.id-b.id)), [bundle.fields]);

  const setPage = (patch) => setBundle((b) => ({ ...b, page: { ...(b.page || {}), ...patch } }));
  const setCaptcha = (patch) => setBundle((b) => ({ ...b, captcha: { ...(b.captcha || {}), ...patch } }));
  const setForm = (patch) => setBundle((b) => ({ ...b, form: { ...(b.form || {}), ...patch } }));

  const savePage = async () => {
    setSaving(true);
    try { const res = await api.put('/admin/policies/settings', bundle.page); setBundle((b)=>({ ...b, page: res.data.page })); toast.success('Page settings saved.'); }
    catch (err) { toast.error(err?.response?.data?.message || 'Failed to save page settings.'); }
    finally { setSaving(false); }
  };
  const saveCaptcha = async () => {
    setSaving(true);
    try { const res = await api.put('/admin/policies/captcha-settings', bundle.captcha); setBundle((b)=>({ ...b, captcha: res.data.captcha })); toast.success('CAPTCHA settings saved.'); }
    catch (err) { toast.error(err?.response?.data?.message || 'Failed to save CAPTCHA settings.'); }
    finally { setSaving(false); }
  };
  const saveForm = async () => {
    setSaving(true);
    try { const res = await api.put('/admin/policies/form-settings', bundle.form); setBundle((b)=>({ ...b, form: res.data.form })); toast.success('Enquiry form settings saved.'); }
    catch (err) { toast.error(err?.response?.data?.message || 'Failed to save form settings.'); }
    finally { setSaving(false); }
  };

  // Sections
  const openNewSection = () => { setEditingSection(null); setSectionForm({ ...emptySection, sort_order: sections.length + 1 }); setSectionOpen(true); };
  const openEditSection = (s) => { setEditingSection(s); setSectionForm({ ...emptySection, ...s, status: s.status || (Number(s.is_published) ? 'published' : 'draft') }); setSectionOpen(true); };
  const saveSection = async (e) => {
    e.preventDefault();
    try {
      if (editingSection) await api.put(`/admin/policies/${editingSection.id}`, sectionForm);
      else await api.post('/admin/policies', sectionForm);
      toast.success('Policy section saved.');
      setSectionOpen(false);
      await load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to save policy section.'); }
  };
  const deleteSection = async (id) => {
    if (!window.confirm('Delete this policy section?')) return;
    try { await api.delete(`/admin/policies/${id}`); toast.success('Policy section deleted.'); await load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'Failed to delete policy section.'); }
  };
  const togglePublishSection = async (s) => {
    try {
      if (String(s.status) === 'published' || Number(s.is_published) === 1) await api.put(`/admin/policies/${s.id}/unpublish`);
      else await api.put(`/admin/policies/${s.id}/publish`);
      toast.success('Section publish status updated.');
      await load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to update publish status.'); }
  };
  const moveSection = async (index, dir) => {
    const next = [...sections];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const items = next.map((s, i) => ({ id: s.id, sort_order: i + 1 }));
    setBundle((b) => ({ ...b, sections: next.map((s, i) => ({ ...s, sort_order: i + 1 })) }));
    try { await api.put('/admin/policies/reorder', { items }); } catch (err) { toast.error('Failed to reorder sections.'); load(); }
  };

  // Fields
  const openNewField = () => { setEditingField(null); setFieldForm({ ...emptyField, sort_order: fields.length + 1 }); setFieldOptionsText(''); setFieldOpen(true); };
  const openEditField = (f) => { setEditingField(f); setFieldForm({ ...emptyField, ...f, options: Array.isArray(f.options) ? f.options : [] }); setFieldOptionsText((Array.isArray(f.options) ? f.options : []).join('\n')); setFieldOpen(true); };
  const saveField = async (e) => {
    e.preventDefault();
    const options = fieldOptionsText.split('\n').map(s => s.trim()).filter(Boolean);
    const payload = { ...fieldForm, options };
    try {
      if (editingField) await api.put(`/admin/policies/form-fields/${editingField.id}`, payload);
      else await api.post('/admin/policies/form-fields', payload);
      toast.success('Form field saved.');
      setFieldOpen(false);
      await load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to save field.'); }
  };
  const deleteField = async (f) => {
    if (!window.confirm(`Delete field "${f.label}"?`)) return;
    try { await api.delete(`/admin/policies/form-fields/${f.id}`); toast.success('Field deleted.'); await load(); }
    catch (err) { toast.error(err?.response?.data?.message || 'Failed to delete field.'); }
  };
  const moveField = async (index, dir) => {
    const next = [...fields];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const items = next.map((f, i) => ({ id: f.id, sort_order: i + 1 }));
    setBundle((b) => ({ ...b, fields: next.map((f, i) => ({ ...f, sort_order: i + 1 })) }));
    try { await api.put('/admin/policies/form-fields/reorder', { items }); } catch (err) { toast.error('Failed to reorder fields.'); load(); }
  };

  // Enquiries
  const updateEnquiry = async (id, patch) => {
    try {
      const res = await api.put(`/admin/policies/enquiries/${id}`, patch);
      setEnquiries((prev) => prev.map(e => e.id === id ? res.data.enquiry : e));
      if (selectedEnquiry?.id === id) setSelectedEnquiry(res.data.enquiry);
      toast.success('Enquiry updated.');
    } catch (err) { toast.error(err?.response?.data?.message || 'Failed to update enquiry.'); }
  };
  const deleteEnquiry = async (id) => {
    if (!window.confirm('Delete this enquiry?')) return;
    try { await api.delete(`/admin/policies/enquiries/${id}`); setEnquiries((prev)=>prev.filter(e=>e.id!==id)); if (selectedEnquiry?.id===id) setSelectedEnquiry(null); toast.success('Enquiry deleted.'); }
    catch (err) { toast.error(err?.response?.data?.message || 'Failed to delete enquiry.'); }
  };
  const exportEnquiries = async () => {
    try {
      const res = await api.get('/admin/policies/enquiries/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = 'publisher-policy-enquiries.csv'; a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) { toast.error('Failed to export enquiries.'); }
  };

  if (loading) return <div className="text-sm text-gray-500">Loading publisher policies...</div>;

  const tabs = [
    ['sections', 'Policy Sections'],
    ['page', 'Page Settings'],
    ['captcha', 'CAPTCHA Settings'],
    ['form', 'Enquiry Form'],
    ['enquiries', 'Enquiries'],
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Publisher Policies</h1>
          <p className="text-gray-500 mt-1">Manage the public Publisher Policies page, sections, CAPTCHA, and enquiries.</p>
        </div>
        <div className="flex gap-2">
          <a href="/policies" target="_blank" rel="noreferrer" className="btn-secondary"><Eye size={16} /> Preview Public Page</a>
          <button className="btn-secondary" onClick={load}><RefreshCw size={16} /> Refresh</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-md text-sm font-medium border ${tab===key ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-gray-700 border-gray-300 hover:border-brand-300'}`}>{label}</button>
        ))}
      </div>

      {tab === 'page' && (
        <div className="admin-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-gray-900">General Page Settings</h2><button className="btn-primary" onClick={savePage} disabled={saving}><Save size={16} /> Save Page Settings</button></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Page Title</label><input className="admin-input" value={page.page_title||''} onChange={e=>setPage({page_title:e.target.value})} /></div>
            <div><label className="admin-label">Page Subtitle</label><input className="admin-input" value={page.page_subtitle||''} onChange={e=>setPage({page_subtitle:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Introductory Heading</label><input className="admin-input" value={page.intro_heading||''} onChange={e=>setPage({intro_heading:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Introductory Description</label><textarea className="admin-input min-h-[110px]" value={page.intro_description||''} onChange={e=>setPage({intro_description:e.target.value})} /></div>
            <div><label className="admin-label">SEO Title</label><input className="admin-input" value={page.seo_title||''} onChange={e=>setPage({seo_title:e.target.value})} /></div>
            <div><label className="admin-label">SEO Description</label><input className="admin-input" value={page.seo_description||''} onChange={e=>setPage({seo_description:e.target.value})} /></div>
            <div><label className="admin-label">Publisher Name</label><input className="admin-input" value={page.publisher_name||''} onChange={e=>setPage({publisher_name:e.target.value})} /></div>
            <div><label className="admin-label">Contact Email</label><input className="admin-input" value={page.contact_email||''} onChange={e=>setPage({contact_email:e.target.value})} /></div>
            <div><label className="admin-label">Website URL</label><input className="admin-input" value={page.website_url||''} onChange={e=>setPage({website_url:e.target.value})} /></div>
            <div><label className="admin-label">Enable Publisher Policies Page</label><select className="admin-input" value={Number(page.page_enabled)?'1':'0'} onChange={e=>setPage({page_enabled:Number(e.target.value)})}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
            <div className="md:col-span-2"><label className="admin-label">Publisher Address</label><textarea className="admin-input min-h-[80px]" value={page.publisher_address||''} onChange={e=>setPage({publisher_address:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Footer Publisher Information</label><textarea className="admin-input min-h-[90px]" value={page.footer_info||''} onChange={e=>setPage({footer_info:e.target.value})} /></div>
          </div>
        </div>
      )}

      {tab === 'sections' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-gray-600">Add, edit, reorder, publish, or unpublish policy sections. Published sections appear on the public page.</p>
            <button className="btn-primary" onClick={openNewSection}><Plus size={16} /> Add Policy Section</button>
          </div>
          <div className="admin-card overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className="th">Order</th><th className="th">Title</th><th className="th">Slug</th><th className="th">Status</th><th className="th">Updated</th><th className="th">Actions</th></tr></thead>
              <tbody>
                {sections.map((s, idx) => (
                  <tr key={s.id}>
                    <td className="td">{s.sort_order}</td>
                    <td className="td font-medium text-gray-900">{s.title}</td>
                    <td className="td font-mono text-xs">{s.slug}</td>
                    <td className="td"><span className={`inline-flex px-2 py-1 rounded text-xs font-semibold ${String(s.status)==='published' || Number(s.is_published)===1 ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>{String(s.status)==='published' || Number(s.is_published)===1 ? 'Published' : 'Draft'}</span></td>
                    <td className="td text-xs text-gray-500">{fmtDate(s.updated_at)}</td>
                    <td className="td">
                      <div className="flex flex-wrap gap-2">
                        <button onClick={()=>moveSection(idx,-1)} className="px-2 py-1.5 text-xs rounded border border-gray-300 hover:border-brand-300" title="Move up"><ArrowUp size={14} /></button>
                        <button onClick={()=>moveSection(idx,1)} className="px-2 py-1.5 text-xs rounded border border-gray-300 hover:border-brand-300" title="Move down"><ArrowDown size={14} /></button>
                        <button onClick={()=>openEditSection(s)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">Edit</button>
                        <button onClick={()=>setPreviewSection(s)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">Preview</button>
                        <button onClick={()=>togglePublishSection(s)} className="px-3 py-1.5 text-xs font-semibold rounded border border-orange-200 text-brand-700 hover:bg-orange-50">{String(s.status)==='published' || Number(s.is_published)===1 ? 'Unpublish' : 'Publish'}</button>
                        <button onClick={()=>deleteSection(s.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {sections.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>No policy sections found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'captcha' && (
        <div className="admin-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">CAPTCHA Settings</h2>
              <p className="text-sm text-gray-500 mt-1">Controls the publisher enquiry verification challenge. Server-side validation and rate limiting remain enforced by the backend.</p>
            </div>
            <button className="btn-primary" onClick={saveCaptcha} disabled={saving}><Save size={16} /> Save CAPTCHA Settings</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Enable CAPTCHA</label><select className="admin-input" value={Number(captcha.enabled)?'1':'0'} onChange={e=>setCaptcha({enabled:Number(e.target.value)})}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
            <div><label className="admin-label">CAPTCHA Type</label><select className="admin-input" value={captcha.captcha_type||'math'} onChange={e=>setCaptcha({captcha_type:e.target.value})}><option value="math">Math Challenge</option><option value="text">Text/Accessibility Challenge</option></select></div>
            <div><label className="admin-label">Expiry (seconds)</label><input type="number" min="60" max="3600" className="admin-input" value={captcha.expiry_seconds ?? 300} onChange={e=>setCaptcha({expiry_seconds:Number(e.target.value)})} /></div>
            <div><label className="admin-label">Max Verification Attempts</label><input type="number" min="1" max="20" className="admin-input" value={captcha.max_attempts ?? 5} onChange={e=>setCaptcha({max_attempts:Number(e.target.value)})} /></div>
            <div><label className="admin-label">Rate Limit Window (seconds)</label><input type="number" min="60" max="86400" className="admin-input" value={captcha.rate_limit_window_seconds ?? 600} onChange={e=>setCaptcha({rate_limit_window_seconds:Number(e.target.value)})} /></div>
            <div><label className="admin-label">Max Requests/Submissions per Window (per IP)</label><input type="number" min="1" max="500" className="admin-input" value={captcha.rate_limit_max ?? 20} onChange={e=>setCaptcha({rate_limit_max:Number(e.target.value)})} /></div>
            <div><label className="admin-label">Refresh Behaviour</label><select className="admin-input" value={Number(captcha.refresh_enabled)?'1':'0'} onChange={e=>setCaptcha({refresh_enabled:Number(e.target.value)})}><option value="1">Allow refresh</option><option value="0">Disable refresh</option></select></div>
            <div><label className="admin-label">Enable CAPTCHA for Publisher Enquiry</label><select className="admin-input" value={Number(captcha.enable_for_enquiry)?'1':'0'} onChange={e=>setCaptcha({enable_for_enquiry:Number(e.target.value)})}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
            <div><label className="admin-label">Publisher Enquiry Form</label><select className="admin-input" value={Number(captcha.form_enabled)?'1':'0'} onChange={e=>setCaptcha({form_enabled:Number(e.target.value)})}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
            <div><label className="admin-label">Accessibility Option</label><select className="admin-input" value={Number(captcha.accessibility_enabled)?'1':'0'} onChange={e=>setCaptcha({accessibility_enabled:Number(e.target.value)})}><option value="1">Show accessibility note/text challenge support</option><option value="0">Hide accessibility note</option></select></div>
            <div className="md:col-span-2"><label className="admin-label">CAPTCHA Instruction Text</label><input className="admin-input" value={captcha.instruction_text||''} onChange={e=>setCaptcha({instruction_text:e.target.value})} /></div>
            <div><label className="admin-label">Validation Success Message</label><input className="admin-input" value={captcha.success_message||''} onChange={e=>setCaptcha({success_message:e.target.value})} /></div>
            <div><label className="admin-label">Validation Error Message</label><input className="admin-input" value={captcha.error_message||''} onChange={e=>setCaptcha({error_message:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Expired CAPTCHA Message</label><input className="admin-input" value={captcha.expired_message||''} onChange={e=>setCaptcha({expired_message:e.target.value})} /></div>
          </div>
          <div className="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-md p-3">Security note: CAPTCHA answers are generated and validated on the server. The answer is never exposed to the browser. Used/expired challenges are rejected and attempts are rate-limited.</div>
        </div>
      )}

      {tab === 'form' && (
        <div className="space-y-4">
          <div className="admin-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-gray-900">Enquiry Form Settings</h2><button className="btn-primary" onClick={saveForm} disabled={saving}><Save size={16} /> Save Form Settings</button></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><label className="admin-label">Enable Enquiry Form</label><select className="admin-input" value={Number(form.enabled)?'1':'0'} onChange={e=>setForm({enabled:Number(e.target.value)})}><option value="1">Enabled</option><option value="0">Disabled</option></select></div>
              <div><label className="admin-label">Notification Email</label><input className="admin-input" value={form.notification_email||''} onChange={e=>setForm({notification_email:e.target.value})} placeholder="editor@s3publications.com" /></div>
              <div className="md:col-span-2"><label className="admin-label">Form Heading</label><input className="admin-input" value={form.heading||''} onChange={e=>setForm({heading:e.target.value})} /></div>
              <div className="md:col-span-2"><label className="admin-label">Form Description</label><textarea className="admin-input min-h-[90px]" value={form.description||''} onChange={e=>setForm({description:e.target.value})} /></div>
              <div><label className="admin-label">Submit Button Text</label><input className="admin-input" value={form.submit_text||''} onChange={e=>setForm({submit_text:e.target.value})} /></div>
              <div><label className="admin-label">Success Message</label><input className="admin-input" value={form.success_message||''} onChange={e=>setForm({success_message:e.target.value})} /></div>
              <div className="md:col-span-2"><label className="admin-label">Error Message</label><input className="admin-input" value={form.error_message||''} onChange={e=>setForm({error_message:e.target.value})} /></div>
            </div>
          </div>

          <div className="admin-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div><h2 className="text-lg font-semibold text-gray-900">Form Fields</h2><p className="text-sm text-gray-500 mt-1">Configure labels, placeholders, order, required status, and custom fields.</p></div>
              <button className="btn-primary" onClick={openNewField}><Plus size={16} /> Add Field</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr><th className="th">Order</th><th className="th">Label</th><th className="th">Key</th><th className="th">Type</th><th className="th">Required</th><th className="th">Active</th><th className="th">Actions</th></tr></thead>
                <tbody>
                  {fields.map((f, idx) => (
                    <tr key={f.id}>
                      <td className="td">{f.sort_order}</td>
                      <td className="td font-medium text-gray-900">{f.label}{Number(f.is_system)===1 && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">System</span>}</td>
                      <td className="td font-mono text-xs">{f.field_key}</td>
                      <td className="td">{f.field_type}</td>
                      <td className="td">{Number(f.required) ? 'Yes' : 'No'}</td>
                      <td className="td">{Number(f.is_active) ? 'Yes' : 'No'}</td>
                      <td className="td">
                        <div className="flex flex-wrap gap-2">
                          <button onClick={()=>moveField(idx,-1)} className="px-2 py-1.5 text-xs rounded border border-gray-300 hover:border-brand-300"><ArrowUp size={14} /></button>
                          <button onClick={()=>moveField(idx,1)} className="px-2 py-1.5 text-xs rounded border border-gray-300 hover:border-brand-300"><ArrowDown size={14} /></button>
                          <button onClick={()=>openEditField(f)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">Edit</button>
                          {!Number(f.is_system) && <button onClick={()=>deleteField(f)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {fields.length === 0 && <tr><td className="td text-gray-500" colSpan={7}>No fields found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'enquiries' && (
        <div className="space-y-4">
          <div className="admin-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 className="text-lg font-semibold text-gray-900">Publisher Enquiries</h2>
              <div className="flex gap-2"><button className="btn-secondary" onClick={loadEnquiries}>Refresh</button><button className="btn-secondary" onClick={exportEnquiries}>Export CSV</button></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input className="admin-input" placeholder="Search name/email/subject..." value={enquiryFilter.q} onChange={e=>setEnquiryFilter({...enquiryFilter,q:e.target.value})} />
              <select className="admin-input" value={enquiryFilter.status} onChange={e=>setEnquiryFilter({...enquiryFilter,status:e.target.value})}><option value="">All statuses</option><option>New</option><option>Read</option><option>Replied</option><option>Closed</option></select>
              <input type="date" className="admin-input" value={enquiryFilter.from} onChange={e=>setEnquiryFilter({...enquiryFilter,from:e.target.value})} />
              <div className="flex gap-2"><input type="date" className="admin-input" value={enquiryFilter.to} onChange={e=>setEnquiryFilter({...enquiryFilter,to:e.target.value})} /><button className="btn-primary" onClick={loadEnquiries}>Filter</button></div>
            </div>
          </div>
          <div className="admin-card overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className="th">Date</th><th className="th">Name</th><th className="th">Email</th><th className="th">Subject</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
              <tbody>
                {enquiryLoading ? <tr><td className="td text-gray-500" colSpan={6}>Loading enquiries...</td></tr> : enquiries.map((enq) => (
                  <tr key={enq.id} className={!Number(enq.is_read) ? 'bg-orange-50/30' : ''}>
                    <td className="td text-xs text-gray-500 whitespace-nowrap">{fmtDate(enq.created_at)}</td>
                    <td className="td font-medium text-gray-900">{enq.name}</td>
                    <td className="td">{enq.email}</td>
                    <td className="td">{enq.subject || '-'}</td>
                    <td className="td"><span className={`inline-flex px-2 py-1 rounded text-xs font-semibold border ${enq.status==='New'?'bg-blue-50 text-blue-700 border-blue-200':enq.status==='Replied'?'bg-green-50 text-green-700 border-green-200':enq.status==='Closed'?'bg-gray-100 text-gray-700 border-gray-200':'bg-amber-50 text-amber-700 border-amber-200'}`}>{enq.status}</span></td>
                    <td className="td">
                      <div className="flex flex-wrap gap-2">
                        <button onClick={async ()=>{ setSelectedEnquiry(enq); if (!Number(enq.is_read)) await updateEnquiry(enq.id,{is_read:1,status:enq.status==='New'?'Read':enq.status}); }} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">View</button>
                        <button onClick={()=>updateEnquiry(enq.id,{status:'Replied',is_read:1})} className="px-3 py-1.5 text-xs font-semibold rounded border border-green-200 text-green-700 hover:bg-green-50">Mark Replied</button>
                        <button onClick={()=>deleteEnquiry(enq.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!enquiryLoading && enquiries.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>No enquiries found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={sectionOpen} title={editingSection ? 'Edit Policy Section' : 'Add Policy Section'} onClose={()=>setSectionOpen(false)} maxWidth="max-w-5xl">
        <form onSubmit={saveSection} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Section Title</label><input className="admin-input" value={sectionForm.title} onChange={e=>setSectionForm({...sectionForm,title:e.target.value})} required /></div>
            <div><label className="admin-label">Slug</label><input className="admin-input" value={sectionForm.slug||''} onChange={e=>setSectionForm({...sectionForm,slug:e.target.value})} placeholder="auto from title if blank" /></div>
            <div className="md:col-span-2"><label className="admin-label">Short Description</label><textarea className="admin-input min-h-[70px]" value={sectionForm.short_description||''} onChange={e=>setSectionForm({...sectionForm,short_description:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Content</label><RichTextEditor value={sectionForm.content||''} onChange={v=>setSectionForm({...sectionForm,content:v})} minHeight={260} /></div>
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={sectionForm.sort_order ?? 0} onChange={e=>setSectionForm({...sectionForm,sort_order:Number(e.target.value)})} /></div>
            <div><label className="admin-label">Status</label><select className="admin-input" value={sectionForm.status||'draft'} onChange={e=>setSectionForm({...sectionForm,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option></select></div>
          </div>
          <div className="flex justify-between gap-3 flex-wrap">
            <button type="button" className="btn-secondary" onClick={()=>setPreviewSection(sectionForm)}>Preview</button>
            <div className="flex gap-3"><button type="button" className="btn-secondary" onClick={()=>setSectionOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save Section</button></div>
          </div>
        </form>
      </Modal>

      <Modal open={!!previewSection} title={`Preview: ${previewSection?.title || 'Policy Section'}`} onClose={()=>setPreviewSection(null)} maxWidth="max-w-4xl">
        <div className="space-y-3">
          {previewSection?.short_description && <p className="text-gray-600">{previewSection.short_description}</p>}
          <div className="prose-content border border-gray-200 rounded-lg p-5 bg-white" dangerouslySetInnerHTML={{ __html: previewSection?.content || '<p>No content yet.</p>' }} />
        </div>
      </Modal>

      <Modal open={fieldOpen} title={editingField ? 'Edit Form Field' : 'Add Form Field'} onClose={()=>setFieldOpen(false)} maxWidth="max-w-2xl">
        <form onSubmit={saveField} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Label</label><input className="admin-input" value={fieldForm.label} onChange={e=>setFieldForm({...fieldForm,label:e.target.value})} required /></div>
            <div><label className="admin-label">Field Key</label><input className="admin-input" value={fieldForm.field_key||''} onChange={e=>setFieldForm({...fieldForm,field_key:e.target.value})} placeholder="auto from label" disabled={Number(editingField?.is_system)===1} /></div>
            <div><label className="admin-label">Type</label><select className="admin-input" value={fieldForm.field_type} onChange={e=>setFieldForm({...fieldForm,field_type:e.target.value})} disabled={Number(editingField?.is_system)===1}><option value="text">Text</option><option value="email">Email</option><option value="textarea">Textarea</option><option value="dropdown">Dropdown</option></select></div>
            <div><label className="admin-label">Width</label><select className="admin-input" value={fieldForm.width||'full'} onChange={e=>setFieldForm({...fieldForm,width:e.target.value})}><option value="full">Full width</option><option value="half">Half width</option></select></div>
            <div className="md:col-span-2"><label className="admin-label">Placeholder</label><input className="admin-input" value={fieldForm.placeholder||''} onChange={e=>setFieldForm({...fieldForm,placeholder:e.target.value})} /></div>
            {fieldForm.field_type === 'dropdown' && <div className="md:col-span-2"><label className="admin-label">Dropdown Options (one per line)</label><textarea className="admin-input min-h-[120px]" value={fieldOptionsText} onChange={e=>setFieldOptionsText(e.target.value)} /></div>}
            <div><label className="admin-label">Sort Order</label><input type="number" className="admin-input" value={fieldForm.sort_order ?? 0} onChange={e=>setFieldForm({...fieldForm,sort_order:Number(e.target.value)})} /></div>
            <div className="flex items-center gap-6 pt-6">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(fieldForm.required)} onChange={e=>setFieldForm({...fieldForm,required:e.target.checked?1:0})} /> Required</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!Number(fieldForm.is_active)} onChange={e=>setFieldForm({...fieldForm,is_active:e.target.checked?1:0})} /> Active</label>
            </div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setFieldOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save Field</button></div>
        </form>
      </Modal>

      <Modal open={!!selectedEnquiry} title="Enquiry Details" onClose={()=>setSelectedEnquiry(null)} maxWidth="max-w-3xl">
        {selectedEnquiry && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div><p className="text-gray-500">Name</p><p className="font-medium text-gray-900">{selectedEnquiry.name}</p></div>
              <div><p className="text-gray-500">Email</p><p className="font-medium text-gray-900">{selectedEnquiry.email}</p></div>
              <div><p className="text-gray-500">Subject</p><p className="font-medium text-gray-900">{selectedEnquiry.subject || '-'}</p></div>
              <div><p className="text-gray-500">Submitted</p><p className="font-medium text-gray-900">{fmtDate(selectedEnquiry.created_at)}</p></div>
              <div><p className="text-gray-500">Status</p>
                <select className="admin-input mt-1" value={selectedEnquiry.status} onChange={e=>updateEnquiry(selectedEnquiry.id,{status:e.target.value,is_read:1})}>
                  <option>New</option><option>Read</option><option>Replied</option><option>Closed</option>
                </select>
              </div>
              <div><p className="text-gray-500">Read</p><p className="font-medium text-gray-900">{Number(selectedEnquiry.is_read) ? 'Yes' : 'No'}</p></div>
            </div>
            <div><p className="text-gray-500 text-sm mb-1">Message</p><div className="border border-gray-200 rounded-md p-3 bg-gray-50 whitespace-pre-wrap text-sm text-gray-800">{selectedEnquiry.message || '-'}</div></div>
            <div><p className="text-gray-500 text-sm mb-1">Submitted Form Data</p><div className="border border-gray-200 rounded-md p-3 bg-gray-50 text-sm text-gray-800 space-y-1">
              {Object.entries(selectedEnquiry.form_data || {}).length === 0 ? <p className="text-gray-500">-</p> : Object.entries(selectedEnquiry.form_data || {}).map(([k,v]) => (
                <div key={k} className="flex gap-2"><span className="font-medium min-w-[140px]">{k}:</span><span className="break-words">{String(v || '')}</span></div>
              ))}
            </div></div>
            <div><label className="admin-label">Admin Notes</label><textarea className="admin-input min-h-[90px]" defaultValue={selectedEnquiry.admin_notes || ''} onBlur={e=>{ if (e.target.value !== (selectedEnquiry.admin_notes||'')) updateEnquiry(selectedEnquiry.id,{admin_notes:e.target.value}); }} /></div>
            <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={()=>updateEnquiry(selectedEnquiry.id,{is_read:1,status:selectedEnquiry.status==='New'?'Read':selectedEnquiry.status})}>Mark Read</button><button className="btn-secondary" onClick={()=>setSelectedEnquiry(null)}>Close</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}

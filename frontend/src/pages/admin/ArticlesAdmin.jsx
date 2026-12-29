import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';
import RichTextEditor from '../../components/RichTextEditor';

const empty = { journal_id:'', volume_id:'', issue_id:'', title:'', slug:'', article_type:'Research Article', abstract:'', keywords:'', doi:'', pages:'', received_date:'', accepted_date:'', published_date:'', status:'published', is_featured:0, allow_export:0, pdf_path:'' };

export default function ArticlesAdmin() {
  const [articles, setArticles] = useState([]);
  const [journals, setJournals] = useState([]);
  const [volumes, setVolumes] = useState([]);
  const [issues, setIssues] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [authors, setAuthors] = useState([{ name:'', affiliation:'', is_corresponding:false, email:'' }]);
  const [pdf, setPdf] = useState(null);
  const [filterJournal, setFilterJournal] = useState('');

  const load = async () => {
    const [aRes, jRes] = await Promise.all([api.get('/admin/articles', { params: filterJournal ? { journal_id: filterJournal } : {} }), api.get('/admin/journals')]);
    setArticles(aRes.data.articles || []);
    setJournals(jRes.data.journals || []);
  };
  useEffect(()=>{ load().catch(()=>{}); }, [filterJournal]);

  const loadVolumesIssues = async (journalId) => {
    if (!journalId) { setVolumes([]); setIssues([]); return; }
    const vRes = await api.get(`/admin/journals/${journalId}/volumes`);
    const vols = vRes.data.volumes || [];
    setVolumes(vols);
    // load all issues for all volumes
    let all = [];
    for (const v of vols) {
      const iRes = await api.get(`/admin/journals/${journalId}/volumes/${v.id}/issues`);
      all = all.concat((iRes.data.issues || []).map(i => ({ ...i, volume_number: v.volume_number })));
    }
    setIssues(all);
  };

  const openNew = () => { setEditing(null); setForm(empty); setAuthors([{ name:'', affiliation:'', is_corresponding:false, email:'' }]); setPdf(null); setVolumes([]); setIssues([]); setOpen(true); };
  const edit = async (a) => {
    setEditing(a);
    setForm({ ...empty, ...a, journal_id: a.journal_id || '', volume_id: a.volume_id || '', issue_id: a.issue_id || '', received_date: a.received_date?.slice(0,10)||'', revised_date: a.revised_date?.slice(0,10)||'', accepted_date: a.accepted_date?.slice(0,10)||'', published_date: a.published_date?.slice(0,10)||'' });
    setAuthors(a.authors?.length ? a.authors.map(x=>({name:x.name||'', affiliation:x.affiliation||'', is_corresponding:!!x.is_corresponding, email:x.email||''})) : [{ name:'', affiliation:'', is_corresponding:false, email:'' }]);
    setPdf(null);
    await loadVolumesIssues(a.journal_id);
    setOpen(true);
  };

  const set = (k,v) => setForm(f => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => {
        if (k === 'authors' || v === null || typeof v === 'object') return;
        fd.append(k, v ?? '');
      });
      fd.append('authors', JSON.stringify(authors.filter(a=>a.name.trim())));
      if (pdf) fd.append('pdf_file', pdf);
      if (editing) await api.put(`/admin/articles/${editing.id}`, fd, { headers: { 'Content-Type':'multipart/form-data' } });
      else await api.post('/admin/articles', fd, { headers: { 'Content-Type':'multipart/form-data' } });
      toast.success('Article saved.'); setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };

  const del = async (id) => { if (!confirm('Delete this article?')) return; await api.delete(`/admin/articles/${id}`); toast.success('Deleted.'); load(); };

  const updateAuthor = (i, key, val) => setAuthors(prev => prev.map((a, idx) => idx === i ? { ...a, [key]: val } : a));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Article Management</h1>
          <p className="text-gray-500 mt-1">Publish and manage articles across all journals.</p>
        </div>
        <div className="flex gap-3">
          <select className="admin-input !w-auto" value={filterJournal} onChange={e=>setFilterJournal(e.target.value)}>
            <option value="">All Journals</option>
            {journals.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
          </select>
          <button className="btn-primary" onClick={openNew}>Add Article</button>
        </div>
      </div>

      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Title</th><th className="th">Journal</th><th className="th">Issue</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {articles.map(a => (
              <tr key={a.id}>
                <td className="td"><div className="font-medium text-gray-900 line-clamp-2">{a.title}</div><div className="text-xs text-gray-500 mt-0.5">{a.article_type} {a.doi ? `· DOI: ${a.doi}` : ''}</div></td>
                <td className="td">{a.journal_name}</td>
                <td className="td">{a.volume_number ? `Vol ${a.volume_number}` : '-'}{a.issue_number ? `, Issue ${a.issue_number}` : ''}</td>
                <td className="td"><span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${a.status==='published'?'bg-green-50 text-green-700':'bg-gray-100 text-gray-700'}`}>{a.status}</span></td>
                <td className="td">
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={()=>edit(a)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">Edit</button>
                    {a.pdf_path && <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">PDF</a>}
                    <button onClick={()=>del(a.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {articles.length === 0 && <tr><td className="td text-gray-500" colSpan={5}>No articles found.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={open} title={editing ? 'Edit Article' : 'Add Article'} onClose={()=>setOpen(false)} maxWidth="max-w-5xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2"><label className="admin-label">Title *</label><input className="admin-input" value={form.title} onChange={e=>set('title',e.target.value)} required /></div>
            <div>
              <label className="admin-label">Journal *</label>
              <select className="admin-input" value={form.journal_id} onChange={async e=>{ const v=e.target.value; set('journal_id', v); set('volume_id',''); set('issue_id',''); await loadVolumesIssues(v); }} required>
                <option value="">Select journal</option>
                {journals.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label">Article Type</label>
              <select className="admin-input" value={form.article_type} onChange={e=>set('article_type',e.target.value)}>
                <option>Research Article</option><option>Review Article</option><option>Short Communication</option><option>Case Study</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Volume</label>
              <select className="admin-input" value={form.volume_id} onChange={e=>{ set('volume_id', e.target.value); set('issue_id',''); }}>
                <option value="">Select volume</option>
                {volumes.map(v => <option key={v.id} value={v.id}>{v.display_name || `Volume ${v.volume_number} ${v.year?`(${v.year})`:''}`}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label">Issue</label>
              <select className="admin-input" value={form.issue_id} onChange={e=>{ const iid = e.target.value; const iss = issues.find(i => String(i.id) === String(iid)); setForm(f => ({ ...f, issue_id: iid, volume_id: iss ? String(iss.volume_id) : f.volume_id })); }}>
                <option value="">Select issue</option>
                {issues.filter(i => !form.volume_id || String(i.volume_id) === String(form.volume_id)).map(i => <option key={i.id} value={i.id}>Issue {i.issue_number} (Vol {i.volume_number})</option>)}
              </select>
            </div>
            <div><label className="admin-label">DOI</label><input className="admin-input" value={form.doi||''} onChange={e=>set('doi',e.target.value)} placeholder="10.xxxx/..." /></div>
            <div><label className="admin-label">Pages</label><input className="admin-input" value={form.pages||''} onChange={e=>set('pages',e.target.value)} placeholder="1-10" /></div>
            <div><label className="admin-label">Received Date</label><input type="date" className="admin-input" value={form.received_date||''} onChange={e=>set('received_date',e.target.value)} /></div>
            <div><label className="admin-label">Accepted Date</label><input type="date" className="admin-input" value={form.accepted_date||''} onChange={e=>set('accepted_date',e.target.value)} /></div>
            <div><label className="admin-label">Published Date</label><input type="date" className="admin-input" value={form.published_date||''} onChange={e=>set('published_date',e.target.value)} /></div>
            <div><label className="admin-label">Status</label><select className="admin-input" value={form.status} onChange={e=>set('status',e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
            <div className="flex items-center gap-2 pt-6">
              <input
                id="allow_export"
                type="checkbox"
                checked={Boolean(form.allow_export)}
                onChange={e=>set('allow_export', e.target.checked ? 1 : 0)}
                className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <label htmlFor="allow_export" className="text-sm font-medium text-gray-700 cursor-pointer">
                Allow Export (Enable article PDF export)
              </label>
            </div>
            <div className="md:col-span-2"><label className="admin-label">Keywords</label><input className="admin-input" value={form.keywords||''} onChange={e=>set('keywords',e.target.value)} placeholder="keyword1, keyword2" /></div>
            <div className="md:col-span-2"><label className="admin-label">Abstract</label><RichTextEditor value={form.abstract||''} onChange={v=>set('abstract',v)} /></div>
            <div className="md:col-span-2">
              <label className="admin-label">PDF File</label>
              {form.pdf_path && !pdf && <p className="text-sm mb-2"><a href={assetUrl(form.pdf_path)} target="_blank" rel="noreferrer" className="text-brand-600 underline">Current PDF</a></p>}
              <input type="file" accept="application/pdf" onChange={e=>setPdf(e.target.files?.[0]||null)} className="block w-full text-sm" />
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between mb-3">
              <label className="admin-label !mb-0">Authors</label>
              <button type="button" onClick={()=>setAuthors(a=>[...a,{name:'',affiliation:'',is_corresponding:false,email:''}])} className="text-sm text-brand-600 font-semibold">+ Add Author</button>
            </div>
            <div className="space-y-3">
              {authors.map((a, i) => (
                <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start border border-gray-200 rounded-lg p-3">
                  <div className="md:col-span-3"><input className="admin-input" placeholder="Name *" value={a.name} onChange={e=>updateAuthor(i,'name',e.target.value)} /></div>
                  <div className="md:col-span-4"><input className="admin-input" placeholder="Affiliation" value={a.affiliation} onChange={e=>updateAuthor(i,'affiliation',e.target.value)} /></div>
                  <div className="md:col-span-3"><input className="admin-input" placeholder="Email" value={a.email} onChange={e=>updateAuthor(i,'email',e.target.value)} /></div>
                  <div className="md:col-span-2 flex items-center gap-2 pt-2">
                    <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={!!a.is_corresponding} onChange={e=>updateAuthor(i,'is_corresponding',e.target.checked)} /> Corr.</label>
                    {authors.length > 1 && <button type="button" onClick={()=>setAuthors(prev=>prev.filter((_,idx)=>idx!==i))} className="text-xs text-red-600 ml-auto">Remove</button>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save Article</button></div>
        </form>
      </Modal>
    </div>
  );
}

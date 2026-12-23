import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';

export default function EditorApplicationsAdmin() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('Pending');
  const [notes, setNotes] = useState('');
  const load = async () => { const res = await api.get('/admin/editor-applications'); setItems(res.data.applications || []); };
  useEffect(() => {
    const openedAt = new Date().toISOString();
    load().catch(() => {});
    api.put('/admin/editor-applications/mark-read', { before: openedAt })
      .then(() => window.dispatchEvent(new Event('s3-notifications-updated')))
      .catch(() => {});
  }, []);
  const open = (a) => { setSelected(a); setStatus(a.status); setNotes(a.admin_notes || ''); };
  const save = async () => { await api.put(`/admin/editor-applications/${selected.id}`, { status, admin_notes: notes }); toast.success('Updated.'); setSelected(null); load(); };
  const del = async (id) => { if(!confirm('Delete this application?')) return; await api.delete(`/admin/editor-applications/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-gray-900">Editor Applications</h1><p className="text-gray-500 mt-1">Review applications from prospective editors.</p></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Institution</th><th className="th">Status</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(a => (
              <tr key={a.id}>
                <td className="td font-medium text-gray-900">{a.full_name}</td>
                <td className="td">{a.email}</td>
                <td className="td">{a.institution || '-'}</td>
                <td className="td"><span className="px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 text-xs font-semibold border border-orange-100">{a.status}</span></td>
                <td className="td"><div className="flex gap-2"><button onClick={()=>open(a)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">View</button><button onClick={()=>del(a.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td>
              </tr>
            ))}
            {items.length===0 && <tr><td className="td text-gray-500" colSpan={5}>No applications yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={!!selected} title="Editor Application" onClose={()=>setSelected(null)} maxWidth="max-w-3xl">
        {selected && <div className="space-y-4 text-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><span className="text-gray-500 block">Name</span><span className="font-medium text-gray-900">{selected.full_name}</span></div>
            <div><span className="text-gray-500 block">Email</span><span className="text-gray-900">{selected.email}</span></div>
            <div><span className="text-gray-500 block">Phone</span><span className="text-gray-900">{selected.phone || '-'}</span></div>
            <div><span className="text-gray-500 block">Qualification</span><span className="text-gray-900">{selected.qualification || '-'}</span></div>
            <div><span className="text-gray-500 block">Institution</span><span className="text-gray-900">{selected.institution || '-'}</span></div>
            <div><span className="text-gray-500 block">Designation</span><span className="text-gray-900">{selected.designation || '-'}</span></div>
            <div className="md:col-span-2"><span className="text-gray-500 block">Research Interests</span><p className="text-gray-900 whitespace-pre-wrap">{selected.research_interests || '-'}</p></div>
            <div className="md:col-span-2"><span className="text-gray-500 block">Experience</span><p className="text-gray-900 whitespace-pre-wrap">{selected.experience || '-'}</p></div>
            <div className="md:col-span-2"><span className="text-gray-500 block">CV</span>{selected.cv_file ? <a className="text-brand-600 underline" href={assetUrl(selected.cv_file)} target="_blank" rel="noreferrer">Download CV</a> : <span className="text-gray-900">Not provided</span>}</div>
          </div>
          <div className="border-t pt-4 space-y-3">
            <div><label className="admin-label">Status</label><select className="admin-input" value={status} onChange={e=>setStatus(e.target.value)}><option>Pending</option><option>Under Review</option><option>Approved</option><option>Rejected</option></select></div>
            <div><label className="admin-label">Admin Notes</label><textarea className="admin-input min-h-[90px]" value={notes} onChange={e=>setNotes(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-3"><button className="btn-secondary" onClick={()=>setSelected(null)}>Close</button><button className="btn-primary" onClick={save}>Save</button></div>
        </div>}
      </Modal>
    </div>
  );
}

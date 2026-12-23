import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';

const statuses = ['Submitted','Under Initial Review','Under Peer Review','Revision Required','Accepted','Rejected','Published'];

export default function SubmissionsAdmin() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');

  const load = async () => { const res = await api.get('/admin/submissions'); setItems(res.data.submissions || []); };
  useEffect(() => {
    const openedAt = new Date().toISOString();
    load().catch(() => {});
    api.put('/admin/submissions/mark-read', { before: openedAt })
      .then(() => {
        window.dispatchEvent(new Event('s3-submissions-updated'));
        window.dispatchEvent(new Event('s3-notifications-updated'));
      })
      .catch(() => {});
  }, []);

  const open = (s) => { setSelected(s); setStatus(s.status); setNotes(s.admin_notes || ''); };
  const save = async () => {
    try {
      await api.put(`/admin/submissions/${selected.id}`, { status, admin_notes: notes });
      toast.success('Submission updated.'); setSelected(null); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Update failed.'); }
  };
  const del = async (id) => { if(!confirm('Delete this submission?')) return; await api.delete(`/admin/submissions/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Article Submissions</h1>
        <p className="text-gray-500 mt-1">Review and manage manuscript submissions from authors.</p>
      </div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Reference</th><th className="th">Manuscript</th><th className="th">Journal</th><th className="th">Status</th><th className="th">Date</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(s => (
              <tr key={s.id}>
                <td className="td font-medium text-gray-900 whitespace-nowrap">{s.reference_id}</td>
                <td className="td"><div className="font-medium text-gray-900 line-clamp-2">{s.manuscript_title}</div><div className="text-xs text-gray-500">{s.author_name} · {s.author_email}</div></td>
                <td className="td">{s.journal_name || '-'}</td>
                <td className="td"><span className="px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 text-xs font-semibold border border-orange-100">{s.status}</span></td>
                <td className="td whitespace-nowrap">{s.submitted_at ? new Date(s.submitted_at).toLocaleDateString() : '-'}</td>
                <td className="td">
                  <div className="flex gap-2">
                    <button onClick={()=>open(s)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 hover:border-brand-300">View</button>
                    <button onClick={()=>del(s.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td className="td text-gray-500" colSpan={6}>No submissions yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={!!selected} title="Submission Details" onClose={()=>setSelected(null)} maxWidth="max-w-4xl">
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500 block">Reference ID</span><span className="font-semibold text-gray-900">{selected.reference_id}</span></div>
              <div><span className="text-gray-500 block">Status</span><span className="font-semibold text-brand-700">{selected.status}</span></div>
              <div className="md:col-span-2"><span className="text-gray-500 block">Title</span><span className="font-medium text-gray-900">{selected.manuscript_title}</span></div>
              <div><span className="text-gray-500 block">Journal</span><span className="text-gray-900">{selected.journal_name || '-'}</span></div>
              <div><span className="text-gray-500 block">Article Type</span><span className="text-gray-900">{selected.article_type}</span></div>
              <div><span className="text-gray-500 block">Author</span><span className="text-gray-900">{selected.author_name}</span></div>
              <div><span className="text-gray-500 block">Email</span><span className="text-gray-900">{selected.author_email}</span></div>
              <div><span className="text-gray-500 block">Phone</span><span className="text-gray-900">{selected.author_phone || '-'}</span></div>
              <div><span className="text-gray-500 block">Institution</span><span className="text-gray-900">{selected.institution || '-'}</span></div>
              <div className="md:col-span-2"><span className="text-gray-500 block">Co-Authors</span><span className="text-gray-900">{selected.co_authors || '-'}</span></div>
              <div className="md:col-span-2"><span className="text-gray-500 block">Keywords</span><span className="text-gray-900">{selected.keywords || '-'}</span></div>
              <div className="md:col-span-2"><span className="text-gray-500 block">Abstract</span><p className="text-gray-800 whitespace-pre-wrap mt-1">{selected.abstract || '-'}</p></div>
              <div className="md:col-span-2">
                <span className="text-gray-500 block">Manuscript File</span>
                {selected.manuscript_file ? <a href={assetUrl(selected.manuscript_file)} target="_blank" rel="noreferrer" className="text-brand-600 underline font-medium">Download Manuscript</a> : <span className="text-gray-700">No file</span>}
              </div>
            </div>
            <div className="border-t border-gray-200 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Update Status</label>
                <select className="admin-input" value={status} onChange={e=>setStatus(e.target.value)}>
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="admin-label">Admin Notes</label>
                <textarea className="admin-input min-h-[100px]" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Internal notes..." />
              </div>
            </div>
            <div className="flex justify-end gap-3"><button onClick={()=>setSelected(null)} className="btn-secondary">Close</button><button onClick={save} className="btn-primary">Save Changes</button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';

export default function ContactAdmin() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('New');
  const [notes, setNotes] = useState('');
  const load = async () => { const res = await api.get('/admin/contact'); setItems(res.data.enquiries || []); };
  useEffect(() => {
    const openedAt = new Date().toISOString();
    load().catch(() => {});
    api.put('/admin/contact/mark-read', { before: openedAt })
      .then(() => window.dispatchEvent(new Event('s3-notifications-updated')))
      .catch(() => {});
  }, []);
  const open = (e) => { setSelected(e); setStatus(e.status); setNotes(e.admin_notes || ''); };
  const save = async () => { await api.put(`/admin/contact/${selected.id}`, { status, admin_notes: notes }); toast.success('Updated.'); setSelected(null); load(); };
  const del = async (id) => { if(!confirm('Delete this enquiry?')) return; await api.delete(`/admin/contact/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-gray-900">Contact Enquiries</h1><p className="text-gray-500 mt-1">View and manage messages from the contact form.</p></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className="th">Name</th><th className="th">Email</th><th className="th">Subject</th><th className="th">Status</th><th className="th">Date</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(e => (
              <tr key={e.id}>
                <td className="td font-medium text-gray-900">{e.name}</td>
                <td className="td">{e.email}</td>
                <td className="td">{e.subject || '-'}</td>
                <td className="td"><span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">{e.status}</span></td>
                <td className="td whitespace-nowrap">{e.created_at ? new Date(e.created_at).toLocaleDateString() : '-'}</td>
                <td className="td"><div className="flex gap-2"><button onClick={()=>open(e)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">View</button><button onClick={()=>del(e.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td>
              </tr>
            ))}
            {items.length===0 && <tr><td className="td text-gray-500" colSpan={6}>No enquiries yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={!!selected} title="Enquiry Details" onClose={()=>setSelected(null)}>
        {selected && <div className="space-y-4 text-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><span className="text-gray-500 block">Name</span><span className="font-medium text-gray-900">{selected.name}</span></div>
            <div><span className="text-gray-500 block">Email</span><span className="text-gray-900">{selected.email}</span></div>
            <div><span className="text-gray-500 block">Phone</span><span className="text-gray-900">{selected.phone || '-'}</span></div>
            <div><span className="text-gray-500 block">Subject</span><span className="text-gray-900">{selected.subject || '-'}</span></div>
            <div className="md:col-span-2"><span className="text-gray-500 block">Message</span><p className="text-gray-900 whitespace-pre-wrap mt-1">{selected.message}</p></div>
          </div>
          <div className="border-t pt-4 space-y-3">
            <div><label className="admin-label">Status</label><select className="admin-input" value={status} onChange={e=>setStatus(e.target.value)}><option>New</option><option>Read</option><option>Replied</option><option>Closed</option></select></div>
            <div><label className="admin-label">Admin Notes</label><textarea className="admin-input min-h-[90px]" value={notes} onChange={e=>setNotes(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-3"><button className="btn-secondary" onClick={()=>setSelected(null)}>Close</button><button className="btn-primary" onClick={save}>Save</button></div>
        </div>}
      </Modal>
    </div>
  );
}

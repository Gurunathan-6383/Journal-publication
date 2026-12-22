import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';

const empty = { submission_id:'', reviewer_id:'', status:'Assigned', assigned_date:'', due_date:'', decision:'', comments_to_editor:'', comments_to_author:'' };

export default function ReviewAssignmentsAdmin() {
  const [items, setItems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = async () => {
    const [aRes, sRes, rRes] = await Promise.all([api.get('/admin/review-assignments'), api.get('/admin/submissions'), api.get('/admin/reviewers')]);
    setItems(aRes.data.assignments || []);
    setSubmissions(sRes.data.submissions || []);
    setReviewers(rRes.data.reviewers || []);
  };
  useEffect(()=>{ load().catch(()=>{}); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/admin/review-assignments/${editing.id}`, form);
      else await api.post('/admin/review-assignments', form);
      toast.success('Assignment saved.'); setOpen(false); load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
  };
  const del = async (id) => { if(!confirm('Delete assignment?')) return; await api.delete(`/admin/review-assignments/${id}`); toast.success('Deleted.'); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">Review Assignments</h1><p className="text-gray-500 mt-1">Assign reviewers to submissions and track decisions.</p></div><button className="btn-primary" onClick={()=>{ setEditing(null); setForm(empty); setOpen(true); }}>Assign Reviewer</button></div>
      <div className="admin-card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">Manuscript</th><th className="th">Reviewer</th><th className="th">Status</th><th className="th">Decision</th><th className="th">Actions</th></tr></thead>
          <tbody>
            {items.map(a => (
              <tr key={a.id}>
                <td className="td"><div className="font-medium text-gray-900 line-clamp-2">{a.manuscript_title}</div><div className="text-xs text-gray-500">{a.reference_id}</div></td>
                <td className="td">{a.reviewer_name}<div className="text-xs text-gray-500">{a.reviewer_email}</div></td>
                <td className="td">{a.status}</td>
                <td className="td">{a.decision || '-'}</td>
                <td className="td"><div className="flex gap-2"><button onClick={()=>{ setEditing(a); setForm({ ...empty, ...a, assigned_date: a.assigned_date ? String(a.assigned_date).slice(0,10):'', due_date: a.due_date ? String(a.due_date).slice(0,10):'' }); setOpen(true); }} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300">Edit</button><button onClick={()=>del(a.id)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600">Delete</button></div></td>
              </tr>
            ))}
            {items.length===0 && <tr><td className="td text-gray-500" colSpan={5}>No assignments yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={open} title={editing ? 'Edit Assignment' : 'Assign Reviewer'} onClose={()=>setOpen(false)} maxWidth="max-w-3xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Submission</label><select className="admin-input" value={form.submission_id} onChange={e=>setForm({...form,submission_id:e.target.value})} required><option value="">Select submission</option>{submissions.map(s=><option key={s.id} value={s.id}>{s.reference_id} - {s.manuscript_title.slice(0,60)}</option>)}</select></div>
            <div><label className="admin-label">Reviewer</label><select className="admin-input" value={form.reviewer_id} onChange={e=>setForm({...form,reviewer_id:e.target.value})} required><option value="">Select reviewer</option>{reviewers.map(r=><option key={r.id} value={r.id}>{r.name} ({r.email})</option>)}</select></div>
            <div><label className="admin-label">Status</label><select className="admin-input" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Assigned</option><option>In Progress</option><option>Completed</option><option>Declined</option></select></div>
            <div><label className="admin-label">Decision</label><select className="admin-input" value={form.decision||''} onChange={e=>setForm({...form,decision:e.target.value})}><option value="">Pending</option><option>Accept</option><option>Minor Revision</option><option>Major Revision</option><option>Reject</option></select></div>
            <div><label className="admin-label">Assigned Date</label><input type="date" className="admin-input" value={form.assigned_date||''} onChange={e=>setForm({...form,assigned_date:e.target.value})} /></div>
            <div><label className="admin-label">Due Date</label><input type="date" className="admin-input" value={form.due_date||''} onChange={e=>setForm({...form,due_date:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Comments to Editor</label><textarea className="admin-input min-h-[90px]" value={form.comments_to_editor||''} onChange={e=>setForm({...form,comments_to_editor:e.target.value})} /></div>
            <div className="md:col-span-2"><label className="admin-label">Comments to Author</label><textarea className="admin-input min-h-[90px]" value={form.comments_to_author||''} onChange={e=>setForm({...form,comments_to_author:e.target.value})} /></div>
          </div>
          <div className="flex justify-end gap-3"><button type="button" className="btn-secondary" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

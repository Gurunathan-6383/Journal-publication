import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import VolumeManager from '../../components/VolumeManager';

export default function JournalVolumesAdmin() {
  const [journals, setJournals] = useState([]);
  const [journalId, setJournalId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    api.get('/admin/journals')
      .then((res) => {
        if (!mounted) return;
        const list = res.data.journals || [];
        setJournals(list);
        if (list.length) setJournalId(String(list[0].id));
      })
      .catch(() => { if (mounted) toast.error('Failed to load journals.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Journal Volume Management</h1>
        <p className="text-gray-500 mt-1">Create, edit, activate/deactivate, and order journal volumes shown on the public Archives page.</p>
      </div>

      {loading ? (
        <div className="p-8 text-gray-500">Loading journals...</div>
      ) : journals.length === 0 ? (
        <div className="admin-card p-8 text-center text-gray-500">No journals found. Create a journal first.</div>
      ) : (
        <>
          <div className="admin-card p-5 flex items-center gap-4 flex-wrap">
            <label className="admin-label mb-0" htmlFor="volume-journal">Journal</label>
            <select
              id="volume-journal"
              className="admin-input max-w-md"
              value={journalId}
              onChange={(e) => setJournalId(e.target.value)}
            >
              {journals.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
          </div>
          {journalId && <VolumeManager key={journalId} journalId={journalId} />}
        </>
      )}
    </div>
  );
}

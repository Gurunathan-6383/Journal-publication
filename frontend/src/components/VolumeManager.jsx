import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import Modal from './ui/Modal';

const emptyForm = () => ({
  volume_number: '',
  year: new Date().getFullYear(),
  display_name: '',
  title: '',
  description: '',
  is_published: 1,
  sort_order: 0,
});

function defaultDisplayName(number, year) {
  return `Volume ${number}${year ? ` (${year})` : ''}`;
}

export default function VolumeManager({ journalId, onChanged }) {
  const [volumes, setVolumes] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!journalId) return;
    const res = await api.get(`/admin/journals/${journalId}/volumes`);
    setVolumes(res.data.volumes || []);
    if (onChanged) onChanged(res.data.volumes || []);
  }, [journalId, onChanged]);

  useEffect(() => { load().catch(() => toast.error('Failed to load volumes.')); }, [load]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm(), sort_order: volumes.length });
    setOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      volume_number: v.volume_number || '',
      year: v.year || '',
      display_name: v.display_name || defaultDisplayName(v.volume_number, v.year),
      title: v.title || '',
      description: v.description || '',
      is_published: Number(v.is_published) ? 1 : 0,
      sort_order: Number(v.sort_order || 0),
    });
    setOpen(true);
  };

  const saveVolume = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        display_name: form.display_name || defaultDisplayName(form.volume_number, form.year),
        year: form.year === '' ? null : Number(form.year),
      };
      if (editing) await api.put(`/admin/journals/${journalId}/volumes/${editing.id}`, payload);
      else await api.post(`/admin/journals/${journalId}/volumes`, payload);
      toast.success('Volume saved.');
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (v) => {
    try {
      await api.put(`/admin/journals/${journalId}/volumes/${v.id}`, { is_published: Number(v.is_published) ? 0 : 1 });
      toast.success(Number(v.is_published) ? 'Volume deactivated.' : 'Volume activated.');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Update failed.');
    }
  };

  const move = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= volumes.length) return;
    const reordered = [...volumes];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    try {
      await api.put(`/admin/journals/${journalId}/volumes/reorder`, {
        order: reordered.map((v) => v.id),
      });
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Reorder failed.');
    }
  };

  const delVolume = async (v) => {
    if (!confirm(`Delete ${v.display_name || `Volume ${v.volume_number}`} and its issues? Articles will be kept.`)) return;
    try {
      await api.delete(`/admin/journals/${journalId}/volumes/${v.id}`);
      toast.success('Volume deleted.');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed.');
    }
  };

  const years = [];
  const currentYear = new Date().getFullYear();
  for (let y = currentYear + 5; y >= 1990; y--) years.push(y);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h3 className="font-semibold text-gray-900">Journal Volumes</h3>
          <p className="text-sm text-gray-500 mt-0.5">Active volumes appear on the public Archives page.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={openNew}>Add Volume</button>
      </div>

      {volumes.length === 0 ? (
        <div className="admin-card p-8 text-center text-gray-500">No volumes yet. Create a volume to get started.</div>
      ) : (
        <div className="space-y-2">
          {volumes.map((v, index) => (
            <div key={v.id} className="admin-card px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-semibold text-gray-900">
                  {v.display_name || defaultDisplayName(v.volume_number, v.year)}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Volume Number: {v.volume_number}
                  {v.year ? ` · Year: ${v.year}` : ''}
                  {` · Order: ${v.sort_order}`}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${Number(v.is_published) ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  {Number(v.is_published) ? 'Active' : 'Inactive'}
                </span>
                <button type="button" onClick={() => toggleActive(v)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white hover:bg-gray-50">
                  {Number(v.is_published) ? 'Deactivate' : 'Activate'}
                </button>
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} title="Move up" className="px-2.5 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white disabled:opacity-40">↑</button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === volumes.length - 1} title="Move down" className="px-2.5 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white disabled:opacity-40">↓</button>
                <button type="button" onClick={() => openEdit(v)} className="px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white">Edit</button>
                <button type="button" onClick={() => delVolume(v)} className="px-3 py-1.5 text-xs font-semibold rounded border border-red-200 text-red-600 bg-white">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} title={editing ? 'Edit Volume' : 'Add Volume'} onClose={() => setOpen(false)}>
        <form onSubmit={saveVolume} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">Volume Number *</label>
              <input
                className="admin-input"
                value={form.volume_number}
                onChange={(e) => {
                  const volume_number = e.target.value;
                  setForm((f) => ({ ...f, volume_number, display_name: f.display_name ? f.display_name : defaultDisplayName(volume_number, f.year) }));
                }}
                required
              />
            </div>
            <div>
              <label className="admin-label">Publication Year</label>
              <select
                className="admin-input"
                value={form.year}
                onChange={(e) => {
                  const year = e.target.value;
                  setForm((f) => ({ ...f, year, display_name: f.display_name ? f.display_name : defaultDisplayName(f.volume_number, year) }));
                }}
              >
                <option value="">Select year</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="admin-label">Display Name</label>
              <input
                className="admin-input"
                placeholder={defaultDisplayName(form.volume_number, form.year)}
                value={form.display_name}
                onChange={(e) => set('display_name', e.target.value)}
              />
            </div>
            <div>
              <label className="admin-label">Display Order</label>
              <input type="number" className="admin-input" value={form.sort_order} onChange={(e) => set('sort_order', Number(e.target.value))} />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm pb-2">
                <input type="checkbox" checked={!!Number(form.is_published)} onChange={(e) => set('is_published', e.target.checked ? 1 : 0)} />
                Active (show on public Archives page)
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Volume'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

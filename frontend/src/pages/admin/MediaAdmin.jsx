import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';

export default function MediaAdmin() {
  const [items, setItems] = useState([]);
  const [uploading, setUploading] = useState(false);

  const load = async () => { const res = await api.get('/admin/media'); setItems(res.data.media || []); };
  useEffect(()=>{ load().catch(()=>{}); }, []);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post('/admin/media', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('File uploaded.');
      e.target.value = '';
      load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Upload failed.'); }
    finally { setUploading(false); }
  };

  const del = async (id) => { if(!confirm('Delete this file?')) return; await api.delete(`/admin/media/${id}`); toast.success('Deleted.'); load(); };
  const copy = async (url) => { try { await navigator.clipboard.writeText(url); toast.success('URL copied.'); } catch { toast.error('Copy failed.'); } };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div><h1 className="text-2xl font-bold text-gray-900">Media & Gallery</h1><p className="text-gray-500 mt-1">Upload and manage images and documents.</p></div>
        <label className="btn-primary cursor-pointer">
          {uploading ? 'Uploading...' : 'Upload File'}
          <input type="file" className="hidden" onChange={upload} disabled={uploading} />
        </label>
      </div>
      <div className="admin-card p-5">
        {items.length === 0 ? <p className="text-gray-500">No media uploaded yet.</p> : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {items.map(m => {
              const url = assetUrl(m.file_path);
              const isImage = (m.mime_type || '').startsWith('image/');
              return (
                <div key={m.id} className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                  <div className="h-32 bg-gray-50 flex items-center justify-center overflow-hidden">
                    {isImage ? <img src={url} alt={m.alt_text || m.file_name} className="w-full h-full object-cover" /> : <div className="text-xs text-gray-500 p-3 text-center break-all">{m.file_name}</div>}
                  </div>
                  <div className="p-2">
                    <p className="text-xs text-gray-700 line-clamp-2 min-h-[2rem]">{m.file_name}</p>
                    <div className="flex gap-2 mt-2">
                      <button onClick={()=>copy(url)} className="text-[11px] text-brand-600 font-semibold">Copy URL</button>
                      <a href={url} target="_blank" rel="noreferrer" className="text-[11px] text-gray-600 font-semibold">Open</a>
                      <button onClick={()=>del(m.id)} className="text-[11px] text-red-600 font-semibold ml-auto">Delete</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

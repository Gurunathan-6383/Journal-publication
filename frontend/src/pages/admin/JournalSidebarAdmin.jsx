import { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown, Eye, Edit2, Trash2, Plus, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import Modal from '../../components/ui/Modal';
import Loading from '../../components/ui/Loading';
import RichTextEditor from '../../components/RichTextEditor';

const emptyForm = {
  label: '',
  slug: '',
  menu_type: 'page',
  page_title: '',
  page_heading: '',
  page_description: '',
  content: '',
  seo_title: '',
  seo_description: '',
  link_url: '',
  sort_order: 1,
  is_active: 1,
  status: 'published',
  show_in_sidebar: 1,
};

export default function JournalSidebarAdmin() {
  const [journals, setJournals] = useState([]);
  const [selectedJournalId, setSelectedJournalId] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    api.get('/admin/journals')
      .then((res) => {
        const list = res.data.journals || [];
        setJournals(list);
        if (list.length > 0) setSelectedJournalId(String(list[0].id));
      })
      .catch(() => toast.error('Failed to load journals.'))
      .finally(() => setLoading(false));
  }, []);

  const loadMenu = async (jid) => {
    if (!jid) return;
    setMenuLoading(true);
    try {
      const res = await api.get(`/admin/journals/${jid}/menu`);
      setItems(res.data.menu || []);
    } catch {
      toast.error('Failed to load sidebar menu items.');
    } finally {
      setMenuLoading(false);
    }
  };

  useEffect(() => {
    if (selectedJournalId) loadMenu(selectedJournalId);
  }, [selectedJournalId]);

  const selectedJournal = journals.find((j) => String(j.id) === String(selectedJournalId));

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, sort_order: items.length + 1 });
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      ...emptyForm,
      ...item,
      page_title: item.page_title || item.label || '',
      page_heading: item.page_heading || item.page_title || item.label || '',
      page_description: item.page_description || '',
      content: item.content || '',
      seo_title: item.seo_title || '',
      seo_description: item.seo_description || '',
      link_url: item.link_url || '',
      status: item.status || (Number(item.is_active) ? 'published' : 'draft'),
    });
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!selectedJournalId) return;
    try {
      if (editing) {
        await api.put(`/admin/journals/${selectedJournalId}/menu/${editing.id}`, form);
        toast.success('Sidebar menu item updated.');
      } else {
        await api.post(`/admin/journals/${selectedJournalId}/menu`, form);
        toast.success('Sidebar menu item created.');
      }
      setOpen(false);
      loadMenu(selectedJournalId);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save menu item.');
    }
  };

  const toggleActive = async (item) => {
    const next = Number(item.is_active) === 1 ? 0 : 1;
    try {
      await api.put(`/admin/journals/${selectedJournalId}/menu/${item.id}`, { ...item, is_active: next });
      toast.success(next ? 'Menu item enabled.' : 'Menu item disabled.');
      loadMenu(selectedJournalId);
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const toggleStatus = async (item) => {
    const next = item.status === 'draft' ? 'published' : 'draft';
    try {
      await api.put(`/admin/journals/${selectedJournalId}/menu/${item.id}`, { ...item, status: next });
      toast.success(next === 'published' ? 'Menu item published.' : 'Moved to draft.');
      loadMenu(selectedJournalId);
    } catch {
      toast.error('Failed to update publish status.');
    }
  };

  const move = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    const payload = copy.map((it, i) => ({ id: it.id, sort_order: i + 1 }));
    setItems(copy.map((it, i) => ({ ...it, sort_order: i + 1 })));
    try {
      await api.put(`/admin/journals/${selectedJournalId}/menu/reorder`, { items: payload });
      toast.success('Order updated.');
    } catch {
      toast.error('Failed to save order.');
      loadMenu(selectedJournalId);
    }
  };

  const remove = async (item) => {
    if (!confirm(`Delete sidebar item "${item.label}"?`)) return;
    try {
      await api.delete(`/admin/journals/${selectedJournalId}/menu/${item.id}`);
      toast.success('Menu item deleted.');
      loadMenu(selectedJournalId);
    } catch {
      toast.error('Failed to delete menu item.');
    }
  };

  const previewHref = (item) => {
    if (!selectedJournal) return '#';
    if (item.menu_type === 'link' && item.link_url) return item.link_url;
    if (item.slug === 'journal-home') return `/journals/${selectedJournal.slug}`;
    if (item.slug === 'submit-article') return `/submit-article?journal=${selectedJournal.id}`;
    if (item.slug === 'join-as-editor') return '/join-as-editor';
    return `/journals/${selectedJournal.slug}/page/${item.slug}`;
  };

  if (loading) return <Loading text="Loading journals..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Journal Sidebar Management</h1>
          <p className="text-gray-500 mt-1">Manage right-side menu items, ordering, visibility, and page content for each journal.</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedJournal && (
            <a href={`/journals/${selectedJournal.slug}`} target="_blank" rel="noreferrer" className="btn-secondary flex items-center gap-2">
              <ExternalLink size={16} /> Preview Journal
            </a>
          )}
          <button className="btn-primary flex items-center gap-2" onClick={openNew} disabled={!selectedJournalId}>
            <Plus size={16} /> Add Menu Item
          </button>
        </div>
      </div>

      <div className="card p-4 flex flex-wrap items-center gap-4">
        <label className="text-sm font-semibold text-gray-700">Select Journal:</label>
        <select
          className="admin-input max-w-md"
          value={selectedJournalId}
          onChange={(e) => setSelectedJournalId(e.target.value)}
        >
          {journals.map((j) => (
            <option key={j.id} value={j.id}>{j.name} ({j.short_name || j.slug})</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {menuLoading ? (
          <div className="p-8"><Loading text="Loading sidebar items..." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr>
                  <th className="th w-24">Order</th>
                  <th className="th">Menu Label</th>
                  <th className="th">Slug</th>
                  <th className="th">Type</th>
                  <th className="th">Status</th>
                  <th className="th">Active</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={it.id} className="hover:bg-gray-50">
                    <td className="td">
                      <div className="flex items-center gap-1">
                        <button type="button" className="p-1 rounded hover:bg-gray-200 disabled:opacity-30" onClick={() => move(idx, -1)} disabled={idx === 0} title="Move Up"><ArrowUp size={14} /></button>
                        <button type="button" className="p-1 rounded hover:bg-gray-200 disabled:opacity-30" onClick={() => move(idx, 1)} disabled={idx === items.length - 1} title="Move Down"><ArrowDown size={14} /></button>
                      </div>
                    </td>
                    <td className="td font-medium text-gray-900">{it.label}</td>
                    <td className="td text-xs text-gray-500">{it.slug}</td>
                    <td className="td text-xs uppercase text-gray-600">{it.menu_type}</td>
                    <td className="td">
                      <button
                        type="button"
                        onClick={() => toggleStatus(it)}
                        className={`badge cursor-pointer ${it.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}
                      >
                        {it.status === 'draft' ? 'Draft' : 'Published'}
                      </button>
                    </td>
                    <td className="td">
                      <button
                        type="button"
                        onClick={() => toggleActive(it)}
                        className={`badge cursor-pointer ${Number(it.is_active) ? 'bg-blue-100 text-blue-800' : 'bg-gray-200 text-gray-600'}`}
                      >
                        {Number(it.is_active) ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="td text-right space-x-2 whitespace-nowrap">
                      <a href={previewHref(it)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-gray-600 hover:text-brand-600 text-sm" title="Preview">
                        <Eye size={14} /> Preview
                      </a>
                      <button type="button" className="inline-flex items-center gap-1 text-brand-600 hover:underline text-sm" onClick={() => openEdit(it)}>
                        <Edit2 size={14} /> Edit
                      </button>
                      <button type="button" className="inline-flex items-center gap-1 text-red-600 hover:underline text-sm" onClick={() => remove(it)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr><td className="td text-center text-gray-500 py-8" colSpan={7}>No sidebar menu items found for this journal.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={open} title={editing ? `Edit Sidebar Item: ${editing.label}` : 'Add Sidebar Menu Item'} onClose={() => setOpen(false)} maxWidth="max-w-4xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">Menu Label *</label>
              <input className="admin-input" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
            </div>
            <div>
              <label className="admin-label">Slug</label>
              <input className="admin-input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated from label" />
            </div>
            <div>
              <label className="admin-label">Menu Type</label>
              <select className="admin-input" value={form.menu_type} onChange={(e) => setForm({ ...form, menu_type: e.target.value })}>
                <option value="page">Page (custom content)</option>
                <option value="builtin">Built-in</option>
                <option value="link">External Link</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Status</label>
              <select className="admin-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            {form.menu_type === 'link' && (
              <div className="md:col-span-2">
                <label className="admin-label">Link URL</label>
                <input className="admin-input" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} placeholder="https://..." />
              </div>
            )}
            <div>
              <label className="admin-label">Page Title</label>
              <input className="admin-input" value={form.page_title} onChange={(e) => setForm({ ...form, page_title: e.target.value })} placeholder="Browser/Page title" />
            </div>
            <div>
              <label className="admin-label">Page Heading</label>
              <input className="admin-input" value={form.page_heading} onChange={(e) => setForm({ ...form, page_heading: e.target.value })} placeholder="Main H1 heading" />
            </div>
            <div className="md:col-span-2">
              <label className="admin-label">Page Description</label>
              <textarea className="admin-input min-h-[70px]" value={form.page_description} onChange={(e) => setForm({ ...form, page_description: e.target.value })} placeholder="Short intro description shown below heading" />
            </div>
            <div className="md:col-span-2">
              <label className="admin-label">Page Content</label>
              <RichTextEditor value={form.content || ''} onChange={(v) => setForm({ ...form, content: v })} minHeight={240} />
            </div>
            <div>
              <label className="admin-label">SEO Title</label>
              <input className="admin-input" value={form.seo_title} onChange={(e) => setForm({ ...form, seo_title: e.target.value })} />
            </div>
            <div>
              <label className="admin-label">SEO Description</label>
              <input className="admin-input" value={form.seo_description} onChange={(e) => setForm({ ...form, seo_description: e.target.value })} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!Number(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked ? 1 : 0 })} />
              Enabled
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!Number(form.show_in_sidebar)} onChange={(e) => setForm({ ...form, show_in_sidebar: e.target.checked ? 1 : 0 })} />
              Show in Sidebar
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Save Menu Item</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { assetUrl } from '../../api/client';
import RichTextEditor from '../../components/RichTextEditor';

// Existing plain-text About the Journal values are wrapped into paragraphs so
// the rich text editor loads them without losing a single character.
function toRichText(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (/<[a-z][\s\S]*>/i.test(text)) return text;
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return escaped.split(/\r?\n\s*\r?\n/).map((p) => `<p>${p.replace(/\r?\n/g, '<br>')}</p>`).join('');
}

const fields = [
  ['site_name','Site Name'], ['tagline','Tagline'], ['contact_email','Contact Email'], ['contact_phone','Contact Phone'],
  ['contact_address','Contact Address'], ['contact_map_embed','Google Maps Embed URL'], ['footer_about','Footer About Text'],
  ['footer_copyright','Footer Copyright'], ['social_facebook','Facebook URL'], ['social_twitter','Twitter/X URL'],
  ['social_linkedin','LinkedIn URL'], ['social_instagram','Instagram URL'],
  ['hero_title','Hero Title (default)'], ['hero_subtitle','Hero Subtitle (default)'], ['hero_button_text','Hero Button Text'],
  ['hero_button_link','Hero Button Link'], ['hero_secondary_button_text','Hero Secondary Button Text'], ['hero_secondary_button_link','Hero Secondary Button Link'],
];

export default function SettingsAdmin() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState(null);
  const [favicon, setFavicon] = useState(null);

  const load = async () => {
    const res = await api.get('/admin/settings');
    const next = res.data.settings || {};
    next.about_content = toRichText(next.about_content);
    setSettings(next);
  };
  useEffect(()=>{ load().finally(()=>setLoading(false)); }, []);

  const set = (k,v) => setSettings(s => ({ ...s, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(settings).forEach(([k,v]) => { if (typeof v !== 'object') fd.append(k, v ?? ''); });
      if (logo) fd.append('logo_path', logo);
      if (favicon) fd.append('favicon_path', favicon);
      await api.put('/admin/settings', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Settings saved.');
      setLogo(null); setFavicon(null);
      load();
    } catch (err) { toast.error(err?.response?.data?.message || 'Save failed.'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="p-8 text-gray-500">Loading settings...</div>;

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-gray-900">Website Settings</h1><p className="text-gray-500 mt-1">Manage global site settings, branding, contact details, and footer content.</p></div>
      <form onSubmit={save} className="space-y-5">
        <div className="admin-card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Branding</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="admin-label">Logo</label>{settings.logo_path && !logo && <img src={assetUrl(settings.logo_path)} alt="Logo" className="h-14 mb-2 object-contain" />}<input type="file" accept="image/*" onChange={e=>setLogo(e.target.files?.[0]||null)} className="block w-full text-sm" /></div>
            <div><label className="admin-label">Favicon</label>{settings.favicon_path && !favicon && <img src={assetUrl(settings.favicon_path)} alt="Favicon" className="h-10 mb-2 object-contain" />}<input type="file" accept="image/*" onChange={e=>setFavicon(e.target.files?.[0]||null)} className="block w-full text-sm" /></div>
          </div>
        </div>
        <div className="admin-card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Site & Contact Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map(([key,label]) => (
              <div key={key} className={key.includes('address') || key.includes('footer_about') || key.includes('subtitle') || key.includes('map_embed') ? 'md:col-span-2' : ''}>
                <label className="admin-label">{label}</label>
                {key.includes('address') || key.includes('footer_about') || key.includes('subtitle') ? (
                  <textarea className="admin-input min-h-[90px]" value={settings[key] || ''} onChange={e=>set(key,e.target.value)} />
                ) : (
                  <input className="admin-input" value={settings[key] || ''} onChange={e=>set(key,e.target.value)} />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="admin-card p-6">
          <h2 className="font-semibold text-gray-900 mb-1">About the Journal</h2>
          <p className="text-sm text-gray-500 mb-4">Edit the complete About the Journal content displayed on the public Home Page.</p>
          <label className="admin-label">About the Journal Content</label>
          <RichTextEditor
            value={settings.about_content || ''}
            onChange={(v) => set('about_content', v)}
            minHeight={260}
          />
        </div>
        <div className="admin-card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Article Export</h2>
          <div className="flex items-center gap-3">
            <input
              id="allow_export"
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              checked={settings.allow_export === 'true' || settings.allow_export === '1' || settings.allow_export === true}
              onChange={e => set('allow_export', e.target.checked ? 'true' : 'false')}
            />
            <label htmlFor="allow_export" className="text-sm font-medium text-gray-700 cursor-pointer">
              Allow Export (Enable Export option on all published articles)
            </label>
          </div>
        </div>
        <div className="flex justify-end"><button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button></div>
      </form>
    </div>
  );
}

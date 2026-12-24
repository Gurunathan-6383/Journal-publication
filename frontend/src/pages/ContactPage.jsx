import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';

export default function ContactPage() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => { api.get('/public/settings').then(r => setSettings(r.data.settings || {})).catch(() => {}); }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/public/contact', form);
      toast.success('Message sent successfully.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send message.');
    } finally { setLoading(false); }
  };

  const mapEmbed = settings.contact_map_embed || 'https://www.google.com/maps?q=New+York&output=embed';

  return (
    <div>
      <Seo title="Contact Us" description="Contact S3 Publications for enquiries and support." />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8 md:py-10">
        <div className="container-page">
          <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Get In Touch</p>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">Contact Us</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl">Have questions about journals, submissions, or policies? We're here to help.</p>
        </div>
      </section>
      <section className="py-10 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-10">
          <div className="space-y-5">
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-5">Contact Information</h2>
              <div className="space-y-4 text-sm">
                <div className="flex gap-3"><MapPin className="text-brand-500 shrink-0 mt-0.5" size={18} /><div><p className="font-semibold text-gray-900">Address</p><p className="text-gray-600 mt-1">{settings.contact_address || 'S3 Publications, Academic Publishing House, City, Country'}</p></div></div>
                <div className="flex gap-3"><Mail className="text-brand-500 shrink-0 mt-0.5" size={18} /><div><p className="font-semibold text-gray-900">Email</p><p className="text-gray-600 mt-1">{settings.contact_email || 'info@s3publications.com'}</p></div></div>
                <div className="flex gap-3"><Phone className="text-brand-500 shrink-0 mt-0.5" size={18} /><div><p className="font-semibold text-gray-900">Phone</p><p className="text-gray-600 mt-1">{settings.contact_phone || '+1 (000) 000-0000'}</p></div></div>
              </div>
            </div>
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-6">
              <h3 className="font-semibold text-gray-900">Editorial Office Hours</h3>
              <p className="text-sm text-gray-600 mt-2 leading-6">Monday - Saturday: 9:00 AM - 7:00 PM<br/>We aim to respond to all enquiries within 1-2 business days.</p>
            </div>
          </div>
          <div>
            <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-soft space-y-5">
              <h2 className="text-xl font-bold text-gray-900">Send Us a Message</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className="label">Full Name <span className="text-red-500">*</span></label><input className="input" value={form.name} onChange={e=>set('name',e.target.value)} required /></div>
                <div><label className="label">Email <span className="text-red-500">*</span></label><input type="email" className="input" value={form.email} onChange={e=>set('email',e.target.value)} required /></div>
                <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>set('phone',e.target.value)} /></div>
                <div><label className="label">Subject</label><input className="input" value={form.subject} onChange={e=>set('subject',e.target.value)} /></div>
                <div className="md:col-span-2"><label className="label">Message <span className="text-red-500">*</span></label><textarea className="input min-h-[160px]" value={form.message} onChange={e=>set('message',e.target.value)} required /></div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary"><Send size={16} /> {loading ? 'Sending...' : 'Send Message'}</button>
            </form>
          </div>
        </div>
        <div className="container-page mt-10">
          <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm">
            <iframe title="S3 Publications Location" src={mapEmbed} className="w-full h-[380px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </div>
      </section>
    </div>
  );
}

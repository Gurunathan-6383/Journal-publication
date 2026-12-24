import { useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';

export default function JoinEditorPage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', qualification: '', institution: '', designation: '', research_interests: '', experience: '' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      const cv = e.target.cv_file?.files?.[0];
      if (cv) fd.append('cv_file', cv);
      await api.post('/public/editor-applications', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSubmitted(true);
      toast.success('Application submitted successfully.');
      e.target.reset();
      setForm({ full_name: '', email: '', phone: '', qualification: '', institution: '', designation: '', research_interests: '', experience: '' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit application.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Seo title="Join as Editor" description="Apply to join the editorial board of S3 Publications journals." />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8 md:py-10">
        <div className="container-page">
          <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Editorial Community</p>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">Join as Editor</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl">Contribute to scholarly publishing by joining our editorial board. We welcome experienced researchers and academics.</p>
        </div>
      </section>
      <section className="py-10 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-10">
          <div>
            {submitted && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-5 flex gap-3">
                <CheckCircle2 className="text-green-600 mt-0.5" />
                <div>
                  <h3 className="font-bold text-green-900">Application Submitted</h3>
                  <p className="text-green-800 text-sm mt-1">Thank you for your interest. Our team will review your application and contact you.</p>
                </div>
              </div>
            )}
            <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-soft space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div><label className="label">Full Name <span className="text-red-500">*</span></label><input className="input" value={form.full_name} onChange={e=>set('full_name',e.target.value)} required /></div>
                <div><label className="label">Email <span className="text-red-500">*</span></label><input type="email" className="input" value={form.email} onChange={e=>set('email',e.target.value)} required /></div>
                <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e=>set('phone',e.target.value)} /></div>
                <div><label className="label">Qualification</label><input className="input" value={form.qualification} onChange={e=>set('qualification',e.target.value)} placeholder="e.g. PhD, MD" /></div>
                <div><label className="label">Institution / Organization</label><input className="input" value={form.institution} onChange={e=>set('institution',e.target.value)} /></div>
                <div><label className="label">Designation</label><input className="input" value={form.designation} onChange={e=>set('designation',e.target.value)} placeholder="Professor, Researcher, etc." /></div>
                <div className="md:col-span-2"><label className="label">Research Interests</label><textarea className="input min-h-[100px]" value={form.research_interests} onChange={e=>set('research_interests',e.target.value)} /></div>
                <div className="md:col-span-2"><label className="label">Publication / Editorial Experience</label><textarea className="input min-h-[120px]" value={form.experience} onChange={e=>set('experience',e.target.value)} /></div>
                <div className="md:col-span-2"><label className="label">Upload CV (PDF/DOC)</label><input type="file" name="cv_file" accept=".pdf,.doc,.docx" className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" /></div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Submitting...' : 'Submit Application'}</button>
            </form>
          </div>
          <aside className="bg-orange-50 border border-orange-100 rounded-xl p-6 h-fit">
            <h3 className="font-bold text-gray-900 text-lg">Why Join Us?</h3>
            <ul className="mt-4 space-y-3 text-sm text-gray-700">
              {['Contribute to quality scholarly publishing.', 'Collaborate with an international research community.', 'Gain editorial and peer review experience.', 'Support ethical and transparent research dissemination.'].map((t,i)=>(<li key={i} className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span>{t}</span></li>))}
            </ul>
          </aside>
        </div>
      </section>
    </div>
  );
}

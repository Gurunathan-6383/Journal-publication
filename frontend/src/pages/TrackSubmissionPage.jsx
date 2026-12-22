import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import Seo from '../components/Seo';

export default function TrackSubmissionPage() {
  const [form, setForm] = useState({ reference_id: '', email: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await api.get('/public/track-submission', { params: form });
      setResult(res.data.submission);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'No submission found.');
    } finally { setLoading(false); }
  };

  return (
    <div>
      <Seo title="Track Submission" description="Track your manuscript submission status." />
      <section className="bg-orange-50/60 border-b border-orange-100 py-14">
        <div className="container-page">
          <h1 className="text-4xl font-bold text-gray-900">Track Submission</h1>
          <p className="mt-3 text-gray-600">Enter your reference ID and email to check your manuscript status.</p>
        </div>
      </section>
      <section className="py-14 bg-white">
        <div className="container-page max-w-2xl">
          <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-xl p-6 shadow-soft space-y-4">
            <div>
              <label className="label">Manuscript Reference ID</label>
              <input className="input" value={form.reference_id} onChange={e=>setForm(f=>({...f, reference_id: e.target.value}))} required placeholder="e.g. S3P-12345678-1234" />
            </div>
            <div>
              <label className="label">Author Email</label>
              <input type="email" className="input" value={form.email} onChange={e=>setForm(f=>({...f, email: e.target.value}))} required placeholder="author@example.com" />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Checking...' : 'Track Status'}</button>
          </form>

          {result && (
            <div className="mt-6 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Submission Status</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Reference ID</span><span className="font-semibold text-gray-900">{result.reference_id}</span></div>
                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Title</span><span className="font-medium text-gray-900 text-right">{result.manuscript_title}</span></div>
                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Journal</span><span className="text-gray-900">{result.journal_name || '-'}</span></div>
                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Author</span><span className="text-gray-900">{result.author_name}</span></div>
                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Submitted</span><span className="text-gray-900">{result.submitted_at ? new Date(result.submitted_at).toLocaleString() : '-'}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Status</span><span className="inline-flex px-3 py-1 rounded-full bg-brand-50 text-brand-700 font-semibold border border-brand-100">{result.status}</span></div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

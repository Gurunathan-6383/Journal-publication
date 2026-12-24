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
      const res = await api.get('/public/track-submission', {
        params: {
          reference_id: form.reference_id.trim(),
          email: form.email.trim(),
        },
      });
      setResult(res.data.submission);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'No submission found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Seo title="Track Submission" description="Track your manuscript submission status with your reference ID and email." />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8 md:py-10">
        <div className="container-page">
          <h1 className="text-4xl font-bold text-gray-900">Track Submission</h1>
          <p className="mt-3 text-gray-600">Enter your reference ID and email to check your manuscript status.</p>
        </div>
      </section>
      <section className="py-10 bg-white">
        <div className="container-page">
          <div className="max-w-[600px] mx-auto">
            <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-xl p-6 md:p-7 shadow-soft space-y-5">
              <div>
                <label className="label" htmlFor="reference_id">Manuscript Reference ID</label>
                <input
                  id="reference_id"
                  className="input"
                  value={form.reference_id}
                  onChange={e => setForm(f => ({ ...f, reference_id: e.target.value }))}
                  required
                  placeholder="e.g. S3P-12345678-1234"
                />
              </div>
              <div>
                <label className="label" htmlFor="email">Author Email</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                  placeholder="author@example.com"
                />
              </div>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Checking...' : 'Track Status'}
              </button>
            </form>

            {result && (
              <div className="mt-6 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Submission Status</h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Reference ID</span><span className="font-semibold text-gray-900">{result.reference_id}</span></div>
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Title</span><span className="font-medium text-gray-900 text-right">{result.manuscript_title}</span></div>
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Journal</span><span className="text-gray-900 text-right">{result.journal_name || '-'}</span></div>
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Author</span><span className="text-gray-900 text-right">{result.author_name}</span></div>
                  <div className="flex justify-between gap-4 border-b border-gray-100 pb-2"><span className="text-gray-500">Submitted</span><span className="text-gray-900 text-right">{result.submitted_at ? new Date(result.submitted_at).toLocaleString() : '-'}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-gray-500">Status</span><span className="inline-flex px-3 py-1 rounded-full bg-brand-50 text-brand-700 font-semibold border border-brand-100">{result.status}</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

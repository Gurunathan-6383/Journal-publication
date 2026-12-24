import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, Upload } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';

export default function SubmitArticlePage() {
  const [searchParams] = useSearchParams();
  const preselectedJournal = searchParams.get('journal') || '';
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [fileName, setFileName] = useState('');
  const [form, setForm] = useState({
    journal_id: preselectedJournal,
    manuscript_title: '',
    article_type: 'Research Article',
    author_name: '',
    author_email: '',
    author_phone: '',
    institution: '',
    co_authors: '',
    abstract: '',
    keywords: '',
    cover_letter: '',
    declaration: false,
  });

  useEffect(() => {
    api.get('/public/journals').then(res => setJournals(res.data.journals || [])).catch(() => {});
  }, []);
  useEffect(() => { if (preselectedJournal) setForm(f => ({ ...f, journal_id: preselectedJournal })); }, [preselectedJournal]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.journal_id) return toast.error('Please select a journal.');
    if (!form.declaration) return toast.error('Please confirm the declaration.');
    const file = e.target.manuscript_file?.files?.[0];
    if (!file) return toast.error('Please upload your manuscript file (PDF).');

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('manuscript_file', file);
      const res = await api.post('/public/submissions', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(res.data);
      toast.success('Submission received successfully.');
      e.target.reset();
      setFileName('');
      setForm({ journal_id: preselectedJournal, manuscript_title: '', article_type: 'Research Article', author_name: '', author_email: '', author_phone: '', institution: '', co_authors: '', abstract: '', keywords: '', cover_letter: '', declaration: false });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Submission failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Seo title="Article Submission" description="Submit your manuscript to S3 Publications journals." />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8 md:py-10">
        <div className="container-page">
          <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Author Portal</p>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">Submit Your Article</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl">Submit your manuscript for consideration. Complete the form below and our editorial team will review your submission.</p>
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-10 items-start">
          <div>
            {result && (
              <div className="mb-8 bg-green-50 border border-green-200 rounded-xl p-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="text-green-600 mt-0.5" size={24} />
                  <div>
                    <h2 className="text-lg font-bold text-green-900">Submission Received Successfully</h2>
                    <p className="text-green-800 mt-1">Thank you for submitting your manuscript to S3 Publications.</p>
                    <p className="mt-3 text-sm text-green-900">Your Manuscript Reference ID: <span className="font-bold text-base">{result.reference_id}</span></p>
                    <p className="text-sm text-green-700 mt-1">Please save this reference ID to track your submission status.</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-soft space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className="label">Select Journal <span className="text-red-500">*</span></label>
                  <select className="input" value={form.journal_id} onChange={(e) => set('journal_id', e.target.value)} required>
                    <option value="">-- Select a Journal --</option>
                    {journals.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="label">Manuscript Title <span className="text-red-500">*</span></label>
                  <input className="input" value={form.manuscript_title} onChange={(e) => set('manuscript_title', e.target.value)} required placeholder="Enter the full manuscript title" />
                </div>
                <div>
                  <label className="label">Article Type <span className="text-red-500">*</span></label>
                  <select className="input" value={form.article_type} onChange={(e) => set('article_type', e.target.value)}>
                    <option>Research Article</option>
                    <option>Review Article</option>
                    <option>Short Communication</option>
                    <option>Case Study</option>
                  </select>
                </div>
                <div>
                  <label className="label">Corresponding Author Name <span className="text-red-500">*</span></label>
                  <input className="input" value={form.author_name} onChange={(e) => set('author_name', e.target.value)} required placeholder="Full name" />
                </div>
                <div>
                  <label className="label">Author Email <span className="text-red-500">*</span></label>
                  <input type="email" className="input" value={form.author_email} onChange={(e) => set('author_email', e.target.value)} required placeholder="author@example.com" />
                </div>
                <div>
                  <label className="label">Phone Number</label>
                  <input className="input" value={form.author_phone} onChange={(e) => set('author_phone', e.target.value)} placeholder="Optional" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Institution / Affiliation</label>
                  <input className="input" value={form.institution} onChange={(e) => set('institution', e.target.value)} placeholder="University / Organization" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Co-Authors (names, separated by commas)</label>
                  <input className="input" value={form.co_authors} onChange={(e) => set('co_authors', e.target.value)} placeholder="e.g. Jane Doe, John Smith" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Abstract</label>
                  <textarea className="input min-h-[140px]" value={form.abstract} onChange={(e) => set('abstract', e.target.value)} placeholder="Enter manuscript abstract" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Keywords</label>
                  <input className="input" value={form.keywords} onChange={(e) => set('keywords', e.target.value)} placeholder="Comma-separated keywords" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Cover Letter / Message (optional)</label>
                  <textarea className="input min-h-[100px]" value={form.cover_letter} onChange={(e) => set('cover_letter', e.target.value)} placeholder="Any message for the editorial team" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Manuscript File (PDF/DOC/DOCX) <span className="text-red-500">*</span></label>
                  <div className="border border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
                    <input type="file" name="manuscript_file" accept=".pdf,.doc,.docx" onChange={(e) => setFileName(e.target.files?.[0]?.name || '')} className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold hover:file:bg-brand-100" required />
                    {fileName && <p className="mt-2 text-sm text-gray-600 flex items-center gap-2"><Upload size={14} /> {fileName}</p>}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="flex items-start gap-3 text-sm text-gray-700">
                    <input type="checkbox" checked={form.declaration} onChange={(e) => set('declaration', e.target.checked)} className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
                    <span>I confirm that this manuscript is original, has not been published elsewhere, and is not under consideration by another journal. I agree to the publisher policies. <span className="text-red-500">*</span></span>
                  </label>
                </div>
              </div>
              <div className="pt-2">
                <button type="submit" disabled={loading} className="btn-primary w-full md:w-auto">
                  {loading ? 'Submitting...' : 'Submit Manuscript'}
                </button>
              </div>
            </form>
          </div>

          <aside className="space-y-6">
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-6">
              <h3 className="font-bold text-gray-900 text-lg">Submission Guidelines</h3>
              <ul className="mt-4 space-y-3 text-sm text-gray-700">
                {['Ensure your manuscript is original and unpublished.', 'Prepare your file in PDF or Word format.', 'Include a clear abstract and keywords.', 'Provide accurate author and affiliation details.', 'Check the journal\'s author guidelines before submitting.'].map((t, i) => (
                  <li key={i} className="flex gap-2"><span className="text-brand-500 font-bold">•</span><span>{t}</span></li>
                ))}
              </ul>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h3 className="font-bold text-gray-900">Need Help?</h3>
              <p className="text-sm text-gray-600 mt-2 leading-6">If you have questions about the submission process, please contact our editorial office.</p>
              <a href="/contact" className="text-brand-600 font-semibold text-sm mt-3 inline-block hover:text-brand-700">Contact Support →</a>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, FileText, AlertCircle, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

const JOURNAL_INTRO = 'International Journal of Computational Techniques and Methods (IJCTM) is an international peer-reviewed, multidisciplinary open-access journal dedicated to publishing high-quality research in Science, Engineering, Information Technology and allied disciplines.';
const JOURNAL_INTRO_2 = 'We provide a global platform for researchers, academicians, scholars and professionals to disseminate innovative research that contributes to academic and technological advancement.';
const JOURNAL_DESCRIPTION = 'The International Journal of Computational Techniques and Methods (IJCTM), published by S3-PRZ Publications, is a peer-reviewed, open-access academic journal dedicated to advancing theoretical, algorithmic, and applied research across computational sciences and engineering.';
const JOURNAL_DESCRIPTION_2 = 'The journal provides an international platform for researchers, mathematicians, computer scientists, and engineers to disseminate original research articles, review papers, and methodological breakthroughs that solve complex real-world problems through computational modeling, simulation, and data-driven approaches.';
const JOURNAL_DESCRIPTION_3 = 'IJCTM aims to bridge the gap between foundational mathematical theory and practical technological implementation, encouraging interdisciplinary collaboration across academia and industry.';

const SCOPE_SECTIONS = [
  {
    title: '1. Numerical & Mathematical Computation',
    items: [
      'Numerical Linear Algebra and Matrix Computations',
      'Numerical Solutions of Ordinary and Partial Differential Equations (ODEs/PDEs)',
      'Finite Element Method (FEM), Finite Volume Method (FVM), and Boundary Element Method (BEM)',
      'Computational Fluid Dynamics (CFD) and Continuum Mechanics',
      'Optimization Techniques, Linear/Non-Linear Programming, and Metaheuristics',
      'Symbolic Computation, Approximation Theory, and Stochastic Modeling',
    ],
  },
  {
    title: '2. Algorithms & High-Performance Computing',
    items: [
      'Design and Analysis of Algorithms',
      'Parallel, Distributed, and Cloud Computing Architectures',
      'GPU Computing and Heterogeneous Systems',
      'Quantum Computing Algorithms and Simulations',
      'Computational Complexity and Graph Theory',
      'Scientific Visualization and Grid/Mesh Generation',
    ],
  },
  {
    title: '3. Artificial Intelligence & Data-Driven Methods',
    items: [
      'Machine Learning, Deep Learning, and Neural Network Architectures',
      'Evolutionary Computation, Swarm Intelligence, and Fuzzy Logic',
      'Computational Intelligence in Control and Automation',
      'Big Data Analytics, Data Mining, and Predictive Modeling',
      'Natural Language Processing (NLP) and Computer Vision Techniques',
    ],
  },
  {
    title: '4. Computational Science & Engineering Applications',
    items: [
      'Computational Physics, Chemistry, and Materials Science',
      'Bioinformatics, Computational Biology, and Medical Imaging',
      'Computational Electromagnetics and Signal Processing',
      'Structural Mechanics, Civil, and Mechanical Engineering Simulations',
      'Financial Mathematics, Risk Analysis, and Operations Research',
      'Cyber-Physical Systems, IoT Modeling, and Network Security',
    ],
  },
];

const POLICY_SECTIONS = [
  {
    id: 'peer-review',
    title: 'Peer Review Policy',
    body: 'IJCTM follows a rigorous peer-review process to ensure the quality, originality, and relevance of published work. Submitted manuscripts are initially screened by the editorial team for scope and basic quality, and suitable manuscripts are evaluated by independent reviewers with subject expertise. Editorial decisions are based on reviewer recommendations and the journal\'s academic standards.',
  },
  {
    id: 'open-access',
    title: 'Open Access Policy',
    body: 'IJCTM is an open-access journal. Published articles are made freely available online to support the wide dissemination of research and to enable researchers, academicians, and professionals to read and benefit from published work without subscription barriers.',
  },
  {
    id: 'publication-ethics',
    title: 'Publication Ethics',
    body: 'IJCTM is committed to ethical publishing practices. Authors, reviewers, and editors are expected to uphold integrity, transparency, and fairness throughout the publication process. Manuscripts must be original, properly cited, and free from data fabrication, falsification, or unethical research practices.',
  },
  {
    id: 'plagiarism',
    title: 'Plagiarism Policy',
    body: 'IJCTM does not accept plagiarized content. All submissions should be the original work of the authors and must appropriately acknowledge sources and prior work. Manuscripts found to contain plagiarism or improper citation may be rejected or returned to the authors for correction, depending on the severity of the issue.',
  },
  {
    id: 'corrections-retractions',
    title: 'Corrections and Retractions',
    body: 'IJCTM takes accuracy in the scholarly record seriously. When significant errors are identified in a published article, the journal may issue a correction, update, or retraction as appropriate. Authors are encouraged to notify the editorial office promptly if they discover an error in their published work.',
  },
];

export default function PoliciesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formValues, setFormValues] = useState({});
  const [submitMsg, setSubmitMsg] = useState({ type: '', text: '' });
  const [captcha, setCaptcha] = useState({ prompt: '', challengeId: '', loadError: '', type: 'math' });
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get('/public/publisher-policies');
        if (!mounted) return;
        setData(res.data);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load policies.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const page = data?.page;
  const form = data?.enquiryForm;
  const fields = form?.fields || [];
  const captchaSettings = data?.captchaSettings || { enabled: false, enable_for_enquiry: true };
  const enquiryEnabled = Number(form?.enabled) === 1;
  const lastUpdated = formatDate(page?.updated_at);

  const loadCaptcha = async () => {
    if (!captchaSettings?.enabled || !captchaSettings?.enable_for_enquiry) return;
    setCaptchaLoading(true);
    try {
      const res = await api.get('/public/publisher-policies/captcha');
      const challenge = res.data?.challenge || {};
      setCaptcha({
        prompt: challenge.prompt || 'Solve the challenge',
        challengeId: challenge.challengeId || '',
        type: challenge.type || 'math',
        instructionText: challenge.instructionText || '',
        loadError: '',
      });
      setCaptchaAnswer('');
    } catch (err) {
      setCaptcha((prev) => ({ ...prev, challengeId: '', prompt: '', loadError: err?.response?.data?.message || 'Failed to load captcha challenge.' }));
    } finally {
      setCaptchaLoading(false);
    }
  };

  useEffect(() => {
    if (!loading && data && captchaSettings?.enabled && captchaSettings?.enable_for_enquiry) {
      loadCaptcha();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, data?.captchaSettings?.enabled, data?.captchaSettings?.enable_for_enquiry]);

  const onFieldChange = (key, value) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitMsg({ type: '', text: '' });
    const payload = {
      ...formValues,
      captcha_challenge_id: captcha.challengeId,
      captcha_answer: captchaAnswer,
    };
    setSubmitting(true);
    try {
      const res = await api.post('/public/publisher-policies/enquiry', payload);
      setSubmitMsg({ type: 'success', text: res.data?.message || 'Enquiry submitted successfully.' });
      const reset = {};
      fields.forEach((f) => { reset[f.field_key] = ''; });
      setFormValues(reset);
      setCaptchaAnswer('');
      await loadCaptcha();
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.errors?.[0]?.msg || 'Failed to submit enquiry.';
      setSubmitMsg({ type: 'error', text: msg });
      await loadCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const navItems = [
    { id: 'about-ijctm', title: 'About IJCTM' },
    { id: 'journal-description', title: 'Journal Description' },
    { id: 'aims-scope', title: 'Aims and Scope' },
    ...POLICY_SECTIONS.map((s) => ({ id: s.id, title: s.title })),
  ];

  return (
    <div>
      <Seo title="Policies" description="Policies of the International Journal of Computational Techniques and Methods (IJCTM), including peer review, open access, publication ethics, plagiarism, and corrections/retractions." />
      <section className="bg-brand-50/60 border-b border-brand-100 py-8 md:py-10">
        <div className="container-page">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Link to="/" className="hover:text-brand-600">Home</Link><ChevronRight size={14} />
            <span className="text-gray-700 font-medium">Policies</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">Policies</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-4xl leading-8">
            International Journal of Computational Techniques and Methods (IJCTM) is committed to transparent, ethical, and high-quality academic publishing.
          </p>
         
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-24 bg-gray-50 border border-gray-200 rounded-xl p-5">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">On This Page</h2>
              <nav className="mt-4 space-y-1">
                {navItems.map((s) => (
                  <a key={s.id} href={`#${s.id}`} className="block text-sm text-gray-600 hover:text-brand-600 hover:bg-brand-50 rounded-md px-2 py-2 transition-colors">
                    {s.title}
                  </a>
                ))}
                {enquiryEnabled && (
                  <a href="#journal-enquiry" className="block text-sm text-gray-600 hover:text-brand-600 hover:bg-brand-50 rounded-md px-2 py-2 transition-colors">Journal Enquiry</a>
                )}
              </nav>
              <div className="mt-6 pt-5 border-t border-gray-200 space-y-3 text-sm text-gray-600">
                <p className="font-semibold text-gray-900">Journal Contact</p>
                <p className="font-medium text-gray-700">International Journal of Computational Techniques and Methods (IJCTM)</p>
                <p className="flex items-start gap-2"><Mail size={15} className="mt-0.5 text-brand-600 shrink-0" /><a className="hover:text-brand-600 break-all" href="mailto:editor@ijctm.com">editor@ijctm.com</a></p>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            <article id="about-ijctm" className="bg-white border border-brand-100 rounded-xl p-6 md:p-8 shadow-sm scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900">About IJCTM</h2>
              <p className="mt-4 text-gray-600 leading-7">{JOURNAL_INTRO}</p>
              <p className="mt-4 text-gray-600 leading-7">{JOURNAL_INTRO_2}</p>
            </article>

            <article id="journal-description" className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900">Journal Description</h2>
              <p className="mt-4 text-gray-600 leading-7">{JOURNAL_DESCRIPTION}</p>
              <p className="mt-4 text-gray-600 leading-7">{JOURNAL_DESCRIPTION_2}</p>
              <p className="mt-4 text-gray-600 leading-7">{JOURNAL_DESCRIPTION_3}</p>
            </article>

            <article id="aims-scope" className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm scroll-mt-24">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 font-bold text-sm">
                  <FileText size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-bold text-gray-900">Aims and Scope</h2>
                  <p className="mt-3 text-gray-600 leading-7">
                    IJCTM welcomes high-quality, unpublished manuscripts covering a broad spectrum of computational techniques, numerical methods, and intelligent systems. Areas of interest include, but are not limited to:
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-6">
                {SCOPE_SECTIONS.map((group) => (
                  <div key={group.title} className="rounded-xl border border-brand-100 bg-brand-50/40 p-5 md:p-6">
                    <h3 className="text-lg font-semibold text-gray-900">{group.title}</h3>
                    <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 list-disc pl-5 text-gray-700">
                      {group.items.map((item) => (
                        <li key={item} className="leading-7">{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </article>

            {POLICY_SECTIONS.map((s, idx) => (
              <article key={s.id} id={s.id} className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm scroll-mt-24">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 font-bold text-sm">{idx + 1}</div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-bold text-gray-900">{s.title}</h2>
                    <p className="mt-3 text-gray-600 leading-7">{s.body}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {enquiryEnabled && (
        <section id="journal-enquiry" className="py-14 bg-gray-50 border-t border-gray-200 scroll-mt-24">
          <div className="container-page max-w-5xl">
            <div className="max-w-3xl">
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Enquiry</p>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Journal Enquiry</h2>
              <p className="mt-3 text-lg text-gray-600 leading-8">For questions about IJCTM policies, submissions, or journal information, please send us a message.</p>
            </div>

            <div className="mt-8 bg-white border border-gray-200 rounded-2xl shadow-sm p-6 md:p-8">
              {submitMsg.text && (
                <div className={`mb-6 rounded-lg border px-4 py-3 text-sm flex items-start gap-3 ${submitMsg.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
                  {submitMsg.type === 'success' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
                  <span>{submitMsg.text}</span>
                </div>
              )}

              <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {fields.map((field) => {
                  const value = formValues[field.field_key] ?? '';
                  const common = {
                    id: `ppf-${field.field_key}`,
                    value,
                    onChange: (e) => onFieldChange(field.field_key, e.target.value),
                    placeholder: field.placeholder || '',
                    required: !!Number(field.required),
                    className: 'input',
                  };
                  return (
                    <div key={field.id || field.field_key} className={field.width === 'half' ? 'md:col-span-1' : 'md:col-span-2'}>
                      <label htmlFor={common.id} className="label">{field.label}{Number(field.required) === 1 && <span className="text-red-500"> *</span>}</label>
                      {field.field_type === 'textarea' ? (
                        <textarea {...common} rows={6} className="input min-h-[140px]" />
                      ) : field.field_type === 'dropdown' ? (
                        <select {...common}>
                          <option value="">{field.placeholder || 'Select an option'}</option>
                          {(field.options || []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                        <input {...common} type={field.field_type === 'email' ? 'email' : 'text'} />
                      )}
                    </div>
                  );
                })}

                {/* Honeypot (hidden) */}
                <div className="hidden" aria-hidden="true">
                  <label>Website</label>
                  <input tabIndex={-1} autoComplete="off" value={formValues.website_url_hp || ''} onChange={(e) => onFieldChange('website_url_hp', e.target.value)} />
                </div>

                {captchaSettings?.enabled && captchaSettings?.enable_for_enquiry && (
                  <div className="md:col-span-2 border border-gray-200 rounded-xl p-4 bg-gray-50">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <p className="font-semibold text-gray-900">Verification</p>
                        <p className="text-sm text-gray-600 mt-1">{captcha?.instructionText || captchaSettings?.instruction_text || 'Please solve the verification challenge before submitting the form.'}</p>
                      </div>
                      {captchaSettings?.refresh_enabled && (
                        <button type="button" onClick={loadCaptcha} disabled={captchaLoading} className="btn-secondary !px-3 !py-2 text-sm">
                          <RefreshCw size={15} className={captchaLoading ? 'animate-spin' : ''} /> Refresh
                        </button>
                      )}
                    </div>
                    {captcha?.loadError ? (
                      <p className="mt-3 text-sm text-red-600">{captcha.loadError}</p>
                    ) : (
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1.5">Challenge</p>
                          <div className="min-h-[46px] flex items-center px-4 py-2.5 rounded-md border border-brand-200 bg-white text-gray-900 font-medium">
                            {captchaLoading ? 'Loading challenge...' : (captcha?.prompt || 'Verification challenge unavailable.')}
                          </div>
                          {captcha?.type === 'text' && captchaSettings?.accessibility_enabled && (
                            <p className="mt-2 text-xs text-gray-500">Accessibility note: this is a text challenge. You can refresh to get a new challenge.</p>
                          )}
                        </div>
                        <div>
                          <label className="label" htmlFor="captcha_answer">Your Answer <span className="text-red-500">*</span></label>
                          <input id="captcha_answer" className="input" value={captchaAnswer} onChange={(e) => setCaptchaAnswer(e.target.value)} required placeholder="Enter your answer" autoComplete="off" />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="md:col-span-2 flex items-center gap-4 pt-2">
                  <button type="submit" disabled={submitting || (captchaSettings?.enabled && captchaSettings?.enable_for_enquiry && !captcha?.challengeId)} className="btn-primary">
                    {submitting ? 'Submitting...' : 'Submit Enquiry'}
                  </button>
                  <p className="text-sm text-gray-500">Your information is used only to respond to this enquiry.</p>
                </div>
              </form>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

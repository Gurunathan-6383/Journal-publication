import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronRight, FileText, Mail, MapPin, RefreshCw, ShieldCheck } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

const EMPTY_FORM = {};

export default function PoliciesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [captcha, setCaptcha] = useState(null);
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState({ type: '', text: '' });

  const loadPage = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/public/publisher-policies');
      setData(res.data);
      const values = {};
      (res.data?.fields || []).forEach((f) => { values[f.field_key] = ''; });
      setFormValues(values);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load publisher policies.');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadCaptcha = async () => {
    setCaptchaLoading(true);
    try {
      const res = await api.get('/public/publisher-policies/captcha');
      setCaptcha(res.data?.captcha || null);
      setCaptchaAnswer('');
    } catch (err) {
      setCaptcha({ required: true, loadError: err?.response?.data?.message || 'Unable to load verification challenge.' });
    } finally {
      setCaptchaLoading(false);
    }
  };

  useEffect(() => { loadPage(); }, []);

  useEffect(() => {
    if (data?.page?.page_enabled && data?.form?.enabled && data?.captcha?.enabled && data?.captcha?.enable_for_enquiry) {
      loadCaptcha();
    } else {
      setCaptcha(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.page?.page_enabled, data?.form?.enabled, data?.captcha?.enabled, data?.captcha?.enable_for_enquiry]);

  const page = data?.page;
  const sections = data?.sections || [];
  const form = data?.form;
  const fields = data?.fields || [];
  const captchaSettings = data?.captcha;

  const lastUpdated = useMemo(() => {
    const dates = [page?.last_updated_at, ...sections.map((s) => s.updated_at)].filter(Boolean).map((d) => new Date(d)).filter((d) => !Number.isNaN(d.getTime()));
    if (!dates.length) return null;
    return new Date(Math.max(...dates.map((d) => d.getTime())));
  }, [page, sections]);

  const onFieldChange = (key, value) => setFormValues((prev) => ({ ...prev, [key]: value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitMsg({ type: '', text: '' });
    setSubmitting(true);
    try {
      const payload = {
        ...formValues,
        captcha_challenge_id: captcha?.challengeId || '',
        captcha_answer: captchaAnswer,
        website_url_hp: formValues.website_url_hp || '', // honeypot if configured
      };
      const res = await api.post('/public/publisher-policies/enquiry', payload);
      setSubmitMsg({ type: 'success', text: res.data?.message || form?.success_message || 'Your enquiry has been submitted.' });
      const reset = {};
      fields.forEach((f) => { reset[f.field_key] = ''; });
      setFormValues(reset);
      setCaptchaAnswer('');
      if (captchaSettings?.enabled && captchaSettings?.enable_for_enquiry) await loadCaptcha();
    } catch (err) {
      setSubmitMsg({ type: 'error', text: err?.response?.data?.message || form?.error_message || 'Unable to submit enquiry.' });
      if (captchaSettings?.enabled && captchaSettings?.enable_for_enquiry) await loadCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;
  if (error) {
    return (
      <div className="container-page py-20">
        <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 shrink-0" />
            <div>
              <h1 className="text-lg font-semibold">Unable to load Publisher Policies</h1>
              <p className="mt-1 text-sm">{error}</p>
              <button onClick={loadPage} className="btn-primary mt-4">Try Again</button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (!page) return null;

  const seoTitle = page.seo_title || page.page_title || 'Publisher Policies';
  const seoDesc = page.seo_description || page.intro_description || 'Publisher policies of S3 Publications.';

  return (
    <div>
      <Seo title={seoTitle} description={seoDesc} />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8 md:py-10">
        <div className="container-page">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Link to="/" className="hover:text-brand-600">Home</Link><ChevronRight size={14} />
            <span className="text-gray-700 font-medium">{page.page_title || 'Publisher Policies'}</span>
          </div>
          <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">{page.publisher_name || 'S3 Publications'}</p>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">{page.page_title || 'Publisher Policies'}</h1>
          {page.page_subtitle && <p className="mt-4 text-xl text-gray-700 max-w-3xl">{page.page_subtitle}</p>}
          {page.intro_description && <p className="mt-4 text-lg text-gray-600 max-w-4xl leading-8">{page.intro_description}</p>}
          {lastUpdated && <p className="mt-5 text-sm text-gray-500">Last updated: {formatDate(lastUpdated)}</p>}
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-24 bg-gray-50 border border-gray-200 rounded-xl p-5">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">On This Page</h2>
              <nav className="mt-4 space-y-1">
                {sections.map((s) => (
                  <a key={s.id} href={`#policy-${s.slug || s.id}`} className="block text-sm text-gray-600 hover:text-brand-600 hover:bg-orange-50 rounded-md px-2 py-2 transition-colors">
                    {s.title}
                  </a>
                ))}
                {Number(form?.enabled) === 1 && (
                  <a href="#publisher-enquiry" className="block text-sm text-gray-600 hover:text-brand-600 hover:bg-orange-50 rounded-md px-2 py-2 transition-colors">Publisher Enquiry</a>
                )}
              </nav>
              {(page.contact_email || page.publisher_address || page.website_url) && (
                <div className="mt-6 pt-5 border-t border-gray-200 space-y-3 text-sm text-gray-600">
                  <p className="font-semibold text-gray-900">Publisher Contact</p>
                  {page.publisher_name && <p className="font-medium text-gray-700">{page.publisher_name}</p>}
                  {page.contact_email && <p className="flex items-start gap-2"><Mail size={15} className="mt-0.5 text-brand-600 shrink-0" /><a className="hover:text-brand-600 break-all" href={`mailto:${page.contact_email}`}>{page.contact_email}</a></p>}
                  {page.publisher_address && <p className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 text-brand-600 shrink-0" /><span>{page.publisher_address}</span></p>}
                  {page.website_url && <p className="flex items-start gap-2"><ShieldCheck size={15} className="mt-0.5 text-brand-600 shrink-0" /><a className="hover:text-brand-600 break-all" href={page.website_url} target="_blank" rel="noreferrer">{page.website_url}</a></p>}
                </div>
              )}
            </div>
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            {page.intro_heading && (
              <div className="bg-white border border-orange-100 rounded-xl p-6 md:p-7 shadow-sm">
                <h2 className="text-2xl font-bold text-gray-900">{page.intro_heading}</h2>
                {page.intro_description && <p className="mt-3 text-gray-600 leading-7">{page.intro_description}</p>}
              </div>
            )}

            {sections.length === 0 ? (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-8 text-gray-600">Publisher policy content is being updated. Please check back soon.</div>
            ) : sections.map((s, idx) => (
              <article key={s.id} id={`policy-${s.slug || s.id}`} className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm scroll-mt-24">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 font-bold text-sm">{idx + 1}</div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-bold text-gray-900">{s.title}</h2>
                    {s.short_description && <p className="mt-2 text-gray-600 leading-7">{s.short_description}</p>}
                  </div>
                </div>
                <div className="mt-5 prose-content" dangerouslySetInnerHTML={{ __html: s.content || '<p>Content will be available soon.</p>' }} />
              </article>
            ))}

            {page.footer_info && (
              <div className="bg-orange-50/60 border border-orange-100 rounded-xl p-6 text-gray-700 leading-7">
                <div className="flex items-start gap-3">
                  <FileText className="text-brand-600 mt-1 shrink-0" size={20} />
                  <div>
                    <h3 className="font-semibold text-gray-900">Publisher Information</h3>
                    <p className="mt-2 whitespace-pre-line">{page.footer_info}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {Number(form?.enabled) === 1 && (
        <section id="publisher-enquiry" className="py-14 bg-gray-50 border-t border-gray-200 scroll-mt-24">
          <div className="container-page max-w-5xl">
            <div className="max-w-3xl">
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Contact</p>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">{form.heading || 'Publisher Policy Enquiry'}</h2>
              {form.description && <p className="mt-3 text-lg text-gray-600 leading-8">{form.description}</p>}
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
                          <div className="min-h-[46px] flex items-center px-4 py-2.5 rounded-md border border-orange-200 bg-white text-gray-900 font-medium">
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
                    {submitting ? 'Submitting...' : (form.submit_text || 'Submit Enquiry')}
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

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, FileText, Users, Globe, ShieldCheck, Mail, MapPin, Phone, Calendar, Download, Search } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';

function getSection(sections, key) {
  return sections.find((s) => s.section_key === key) || null;
}
function parseMaybe(v) {
  if (!v) return null;
  if (typeof v === 'object') return v;
  try { return JSON.parse(v); } catch { return null; }
}

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/public/home')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Loading homepage..." />;

  const sections = data?.sections || [];
  const settings = data?.settings || {};
  const journals = data?.journals || [];
  const latestArticles = data?.latestArticles || [];
  const announcements = data?.announcements || [];

  const hero = getSection(sections, 'hero');
  const about = getSection(sections, 'about');
  const journalsSection = getSection(sections, 'journals');
  const latestSection = getSection(sections, 'latest_articles');
  const why = getSection(sections, 'why_publish');
  const process = getSection(sections, 'process');
  const joinEditor = getSection(sections, 'join_editor');
  const annSection = getSection(sections, 'announcements');
  const contactSection = getSection(sections, 'contact');

  const whyItems = parseMaybe(why?.content)?.items || [
    { title: 'Rigorous Peer Review', description: 'Every submission undergoes a thorough and fair peer review process.' },
    { title: 'Global Visibility', description: 'Your research reaches a worldwide audience of scholars and practitioners.' },
    { title: 'Ethical Publishing', description: 'We uphold the highest standards of publication ethics and integrity.' },
    { title: 'Author Support', description: 'Our editorial team supports authors at every step of the publication journey.' },
  ];
  const whyIcons = [ShieldCheck, Globe, CheckCircle2, Users];

  const processSteps = parseMaybe(process?.content)?.steps || [
    { title: 'Submit Manuscript', description: 'Submit your manuscript through our online submission system.' },
    { title: 'Initial Review', description: 'Our editorial team checks the manuscript for scope and quality.' },
    { title: 'Peer Review', description: 'Experts in the field evaluate your work and provide feedback.' },
    { title: 'Publication', description: 'Accepted articles are published and made accessible to readers.' },
  ];
  const heroExtra = parseMaybe(hero?.content) || {};
  const logoPath = settings.logo_path;
  const siteName = settings.site_name || 'S3 Publications';
  // Use the admin-configured logo when present; otherwise fall back to the
  // existing bundled S3 Publications logo so it always renders (e.g. fresh local DB).
  const heroLogoSrc = logoPath ? assetUrl(logoPath) : '/s3-publications-logo.png';
  return (
    <div>
      <Seo title="Home" description={settings.tagline || 'S3 Publications - Academic Journal Publishing Platform'} />

      {/* Hero */}
      {(!hero || hero.is_active) && (
        <section className="bg-white border-b border-gray-100">
          <div className="container-page py-8 md:py-12 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex justify-center lg:mb-5">
                <img
                  src={heroLogoSrc}
                  alt={`${siteName} Logo`}
                  className="mx-auto block h-auto w-[min(320px,84vw)] object-contain sm:w-[min(400px,80vw)] lg:w-[min(430px,90%)] xl:w-[520px]"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight">
                {(hero?.title || settings.hero_title || 'Publish Your Research With Confidence').split(' ').map((word, i, arr) => (
                  <span key={i} className={i >= arr.length - 2 ? 'text-brand-600' : ''}>{word} </span>
                ))}
              </h1>
              <p className="mt-4 text-lg text-gray-600 leading-8 max-w-2xl">
                {hero?.subtitle || settings.hero_subtitle || 'S3 Publications provides a trusted platform for researchers, scholars, and professionals to publish impactful work through a transparent and rigorous editorial process.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <Link to={hero?.button_link || settings.hero_button_link || '/journals'} className="btn-primary">
                  {hero?.button_text || settings.hero_button_text || 'Explore Journals'} <ArrowRight size={18} />
                </Link>
                <Link to={heroExtra.secondaryButtonLink || settings.hero_secondary_button_link || '/submit-article'} className="btn-outline">
                  {heroExtra.secondaryButtonText || settings.hero_secondary_button_text || 'Submit Article'}
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-gray-600">
                {(heroExtra.highlights || ['Peer-Reviewed Journals', 'Global Reach', 'Transparent Process']).map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-brand-500" />
                    <span className="font-medium">{h}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-orange-50 to-white border border-orange-100 rounded-2xl p-8 md:p-10 shadow-soft">
                <div className="grid grid-cols-2 gap-5">
                  {[
                    { icon: BookOpen, label: 'Quality Journals', value: `${journals.length || 'Multiple'}+` },
                    { icon: FileText, label: 'Published Articles', value: `${latestArticles.length ? latestArticles.length + '+' : 'Growing'}` },
                    { icon: Users, label: 'Editorial Experts', value: 'Dedicated' },
                    { icon: Globe, label: 'Global Access', value: 'Worldwide' },
                  ].map((item, i) => (
                    <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
                      <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
                        <item.icon size={20} />
                      </div>
                      <div className="text-2xl font-bold text-gray-900">{item.value}</div>
                      <div className="text-sm text-gray-500 mt-1">{item.label}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 bg-white border border-gray-100 rounded-xl p-5">
                  <p className="text-sm font-semibold text-gray-900">Committed to Research Excellence</p>
                  <p className="text-sm text-gray-600 mt-1 leading-6">We support authors, editors, and reviewers with a professional publishing workflow.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
      {/* About */}
      {(!about || about.is_active) && (
        <section className="py-20 bg-white">
          <div className="container-page grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">About Us</p>
              <h2 className="section-title">{about?.title || 'About S3 Publications'}</h2>
              <p className="mt-5 text-gray-600 leading-8">
                {parseMaybe(about?.content)?.body || about?.subtitle || settings.about_content || 'S3 Publications is committed to advancing scholarly communication by providing an accessible, ethical, and high-quality publishing platform. We support researchers worldwide with a streamlined submission process, rigorous peer review, and broad visibility for published work.'}
              </p>
              <div className="mt-6 space-y-3">
                {['Transparent peer review process', 'Ethical and professional publishing standards', 'Dedicated support for authors and editors', 'Wide visibility for published research'].map((t, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="text-brand-500 mt-1 shrink-0" />
                    <span className="text-gray-700">{t}</span>
                  </div>
                ))}
              </div>
              <Link to={about?.button_link || '/journals'} className="btn-primary mt-8">
                {about?.button_text || 'Explore Our Journals'} <ArrowRight size={18} />
              </Link>
            </div>
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-8 md:p-10">
              <div className="space-y-5">
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                  <h3 className="font-semibold text-gray-900 text-lg">Our Mission</h3>
                  <p className="text-gray-600 mt-2 leading-7">To empower researchers by providing a credible platform for publishing impactful scholarly work.</p>
                </div>
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                  <h3 className="font-semibold text-gray-900 text-lg">Our Vision</h3>
                  <p className="text-gray-600 mt-2 leading-7">To become a trusted name in academic publishing known for quality, integrity, and accessibility.</p>
                </div>
                <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
                  <h3 className="font-semibold text-gray-900 text-lg">Our Values</h3>
                  <p className="text-gray-600 mt-2 leading-7">Integrity, transparency, excellence, and a commitment to advancing knowledge.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
      {/* Why Publish */}
      {(!why || why.is_active) && (
        <section className="py-20 bg-orange-50/50 border-y border-orange-100">
          <div className="container-page">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="section-title">{why?.title || 'Why Publish With Us'}</h2>
              <p className="section-subtitle mx-auto">{why?.subtitle || 'A publishing experience built around quality, integrity, and author support.'}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {whyItems.map((item, i) => {
                const Icon = whyIcons[i % whyIcons.length];
                return (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                    <div className="w-12 h-12 rounded-lg bg-brand-500 text-white flex items-center justify-center mb-4">
                      <Icon size={22} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">{item.title}</h3>
                    <p className="mt-2 text-gray-600 leading-7 text-sm">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      {/* Process */}
      {(!process || process.is_active) && (
        <section className="py-20 bg-white">
          <div className="container-page">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h2 className="section-title">{process?.title || 'Publication Process'}</h2>
              <p className="section-subtitle mx-auto">{process?.subtitle || 'A clear and transparent path from submission to publication.'}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {processSteps.map((step, i) => (
                <div key={i} className="relative bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                  <div className="text-brand-500 font-extrabold text-4xl mb-4">0{i + 1}</div>
                  <h3 className="text-lg font-bold text-gray-900">{step.title}</h3>
                  <p className="mt-2 text-gray-600 leading-7 text-sm">{step.description}</p>
                </div>
              ))}
            </div>
            <div className="text-center mt-10">
              <Link to={process?.button_link || '/submit-article'} className="btn-primary">{process?.button_text || 'Submit Your Article'} <ArrowRight size={18} /></Link>
            </div>
          </div>
        </section>
      )}
      {/* Contact CTA */}
      {(!contactSection || contactSection.is_active) && (
        <section className="py-20 bg-gray-50 border-t border-gray-100">
          <div className="container-page grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div>
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Contact</p>
              <h2 className="section-title">{contactSection?.title || 'Get In Touch'}</h2>
              <p className="section-subtitle">{parseMaybe(contactSection?.content)?.body || contactSection?.subtitle || 'Have a question about submissions, journals, or publishing? Our team is here to help.'}</p>
              <div className="mt-8 space-y-4">
                <div className="flex gap-4"><div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"><Mail size={20} /></div><div><p className="font-semibold text-gray-900">Email</p><p className="text-gray-600">{settings.contact_email || 'info@s3publications.com'}</p></div></div>
                <div className="flex gap-4"><div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"><Phone size={20} /></div><div><p className="font-semibold text-gray-900">Phone</p><p className="text-gray-600">{settings.contact_phone || '+1 (000) 000-0000'}</p></div></div>
                <div className="flex gap-4"><div className="w-11 h-11 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"><MapPin size={20} /></div><div><p className="font-semibold text-gray-900">Address</p><p className="text-gray-600">{settings.contact_address || 'S3 Publications, Academic Publishing House, City, Country'}</p></div></div>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-soft">
              <h3 className="text-xl font-bold text-gray-900">Ready to publish your research?</h3>
              <p className="mt-2 text-gray-600 leading-7">Submit your manuscript or reach out to our team for guidance on the right journal for your work.</p>
              <div className="mt-6 flex flex-wrap gap-4">
                <Link to="/submit-article" className="btn-primary">Submit Article</Link>
                <Link to="/contact" className="btn-outline">Contact Us</Link>
              </div>
              <div className="mt-8 pt-6 border-t border-gray-100">
                <Link to="/track-submission" className="inline-flex items-center gap-2 text-brand-600 font-semibold hover:text-brand-700">
                  <Search size={18} /> Track your submission status
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
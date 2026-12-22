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

  return (
    <div>
      <Seo title="Home" description={settings.tagline || 'S3 Publications - Academic Journal Publishing Platform'} />

      {/* Hero */}
      {(!hero || hero.is_active) && (
        <section className="bg-white border-b border-gray-100">
          <div className="container-page py-16 md:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 px-4 py-2 rounded-full text-sm font-semibold mb-6 border border-brand-100">
                <BookOpen size={16} /> Trusted Academic Publishing Platform
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight">
                {(hero?.title || settings.hero_title || 'Publish Your Research With Confidence').split(' ').map((word, i, arr) => (
                  <span key={i} className={i >= arr.length - 2 ? 'text-brand-600' : ''}>{word} </span>
                ))}
              </h1>
              <p className="mt-6 text-lg text-gray-600 leading-8 max-w-2xl">
                {hero?.subtitle || settings.hero_subtitle || 'S3 Publications provides a trusted platform for researchers, scholars, and professionals to publish impactful work through a transparent and rigorous editorial process.'}
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to={hero?.button_link || settings.hero_button_link || '/journals'} className="btn-primary">
                  {hero?.button_text || settings.hero_button_text || 'Explore Journals'} <ArrowRight size={18} />
                </Link>
                <Link to={heroExtra.secondaryButtonLink || settings.hero_secondary_button_link || '/submit-article'} className="btn-outline">
                  {heroExtra.secondaryButtonText || settings.hero_secondary_button_text || 'Submit Article'}
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-6 text-sm text-gray-600">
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

      {/* Journals */}
      {(!journalsSection || journalsSection.is_active) && (
        <section className="py-20 bg-gray-50 border-y border-gray-100">
          <div className="container-page">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
              <div>
                <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Our Journals</p>
                <h2 className="section-title">{journalsSection?.title || 'Explore Our Journals'}</h2>
                <p className="section-subtitle">{journalsSection?.subtitle || 'Discover peer-reviewed journals across diverse research disciplines.'}</p>
              </div>
              <Link to="/journals" className="btn-outline shrink-0">View All Journals</Link>
            </div>
            {journals.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                Journals will appear here once added from the Admin Panel.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {journals.slice(0, 6).map((j) => (
                  <div key={j.id} className="bg-white rounded-xl border border-gray-200 shadow-soft overflow-hidden hover:shadow-md transition-shadow">
                    <div className="h-52 bg-orange-50 border-b border-gray-100 flex items-center justify-center overflow-hidden">
                      {j.cover_image ? (
                        <img src={assetUrl(j.cover_image)} alt={j.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-6">
                          <BookOpen size={42} className="text-brand-400 mx-auto mb-3" />
                          <p className="font-semibold text-gray-700 line-clamp-2">{j.name}</p>
                        </div>
                      )}
                    </div>
                    <div className="p-6">
                      <p className="text-xs font-semibold text-brand-600 uppercase tracking-wider mb-2">{j.subject_area || 'Academic Journal'}</p>
                      <h3 className="text-xl font-bold text-gray-900 line-clamp-2 min-h-[3.5rem]">{j.name}</h3>
                      <div className="mt-3 space-y-1 text-sm text-gray-600">
                        {j.issn_print && <p><span className="font-medium text-gray-700">ISSN (Print):</span> {j.issn_print}</p>}
                        {j.issn_online && <p><span className="font-medium text-gray-700">ISSN (Online):</span> {j.issn_online}</p>}
                      </div>
                      <p className="mt-3 text-sm text-gray-600 line-clamp-3 leading-6">{j.short_description || 'Explore this journal for more details about scope, editorial board, and published articles.'}</p>
                      <Link to={`/journals/${j.slug}`} className="inline-flex items-center gap-2 mt-5 text-brand-600 font-semibold hover:text-brand-700">
                        View Journal Details <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Latest Articles */}
      {(!latestSection || latestSection.is_active) && (
        <section className="py-20 bg-white">
          <div className="container-page">
            <div className="max-w-3xl mb-10">
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Latest Research</p>
              <h2 className="section-title">{latestSection?.title || 'Latest Published Articles'}</h2>
              <p className="section-subtitle">{latestSection?.subtitle || 'Recent peer-reviewed articles from our journals.'}</p>
            </div>
            {latestArticles.length === 0 ? (
              <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">
                Published articles will appear here once added from the Admin Panel.
              </div>
            ) : (
              <div className="space-y-5">
                {latestArticles.map((a) => (
                  <article key={a.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      <span className="inline-flex px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold border border-brand-100">
                        {a.article_type || 'Research Article'}
                      </span>
                      <span className="text-sm text-gray-500">{a.journal_name}</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 leading-snug">
                      <Link to={`/journals/${a.journal_slug}/article/${a.slug}`} className="hover:text-brand-600 transition-colors">{a.title}</Link>
                    </h3>
                    <p className="mt-2 text-sm text-gray-600">
                      {a.authors && a.authors.length ? a.authors.map(x => x.name).join(', ') : 'Author details available in article'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                      {a.volume_number && <span>Volume {a.volume_number}{a.issue_number ? `, Issue ${a.issue_number}` : ''}</span>}
                      {a.published_date && <span className="inline-flex items-center gap-1"><Calendar size={14} /> Published: {new Date(a.published_date).toLocaleDateString()}</span>}
                      {a.doi && <span>DOI: <a className="text-brand-600 hover:underline" href={a.doi.startsWith('http') ? a.doi : `https://doi.org/${a.doi}`} target="_blank" rel="noreferrer">{a.doi}</a></span>}
                    </div>
                    {a.abstract && <p className="mt-4 text-gray-600 leading-7 line-clamp-2">{a.abstract.replace(/<[^>]+>/g, '')}</p>}
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Link to={`/journals/${a.journal_slug}/article/${a.slug}`} className="btn-secondary !py-2 !px-4 text-sm">Read More</Link>
                      {a.pdf_path && <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700 px-2"><Download size={16} /> Download PDF</a>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Why Publish */}
      {(!why || why.is_active) && (
        <section className="py-20 bg-orange-50/50 border-y border-orange-100">
          <div className="container-page">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">Why Choose Us</p>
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
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">How It Works</p>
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

      {/* Join as Editor */}
      {(!joinEditor || joinEditor.is_active) && (
        <section className="py-20 bg-gray-900 text-white">
          <div className="container-page grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-brand-400 font-semibold uppercase tracking-wider text-sm mb-3">Editorial Community</p>
              <h2 className="text-3xl md:text-4xl font-bold text-white">{joinEditor?.title || 'Join Our Editorial Community'}</h2>
              <p className="mt-5 text-gray-300 leading-8 text-lg">
                {parseMaybe(joinEditor?.content)?.body || joinEditor?.subtitle || 'We welcome experienced researchers and academics to join our editorial boards and contribute to shaping quality scholarly publishing.'}
              </p>
            </div>
            <div className="lg:text-right">
              <Link to={joinEditor?.button_link || '/join-as-editor'} className="btn-primary">
                {joinEditor?.button_text || 'Join as Editor'} <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Announcements */}
      {(!annSection || annSection.is_active) && (
        <section className="py-20 bg-white">
          <div className="container-page">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
              <div>
                <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">News & Updates</p>
                <h2 className="section-title">{annSection?.title || 'Latest News & Announcements'}</h2>
                <p className="section-subtitle">{annSection?.subtitle || 'Updates, calls for papers, and important announcements from S3 Publications.'}</p>
              </div>
            </div>
            {announcements.length === 0 ? (
              <div className="bg-gray-50 border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-500">Announcements will appear here once published.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {announcements.slice(0, 3).map((a) => (
                  <div key={a.id} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                    <p className="text-xs font-semibold text-brand-600 uppercase tracking-wider">{a.publish_date ? new Date(a.publish_date).toLocaleDateString() : 'Announcement'}</p>
                    <h3 className="mt-3 text-lg font-bold text-gray-900">{a.title}</h3>
                    <p className="mt-2 text-gray-600 text-sm leading-7 line-clamp-4">{a.excerpt || (a.content || '').replace(/<[^>]+>/g, '').slice(0, 160)}</p>
                  </div>
                ))}
              </div>
            )}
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

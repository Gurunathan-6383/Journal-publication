import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Download, ArrowRight } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';
import JournalSidebar from '../components/JournalSidebar';

export default function JournalPageView() {
  const { slug, pageSlug } = useParams();
  const [journalData, setJournalData] = useState(null);
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/public/journals/${slug}`),
      api.get(`/public/journals/${slug}/page/${pageSlug}`).catch(() => ({ data: null })),
    ])
      .then(([jRes, pRes]) => {
        setJournalData(jRes.data);
        setPageData(pRes.data);
      })
      .catch((err) => setError(err?.response?.data?.message || 'Page not found.'))
      .finally(() => setLoading(false));
  }, [slug, pageSlug]);

  if (loading) return <Loading text="Loading page..." />;
  if (error || !journalData?.journal) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Page not found</h1>
        <p className="text-gray-600 mt-2">{error}</p>
        <Link to={`/journals/${slug}`} className="btn-primary mt-6">Back to Journal</Link>
      </div>
    );
  }

  const { journal, menu, volumes, issues, articles, editorialBoard } = journalData;
  const page = pageData?.page;
  const menuItem = pageData?.menuItem;
  const title = page?.title || menuItem?.label || pageSlug.replace(/-/g, ' ');
  const content = page?.content || menuItem?.content || '';

  const renderBuiltIn = () => {
    if (pageSlug === 'editorial-board') {
      return (
        <div>
          {content && <div className="prose-content mb-8" dangerouslySetInnerHTML={{ __html: content }} />}
          {(!editorialBoard || editorialBoard.length === 0) ? (
            <div className="border border-dashed border-gray-300 rounded-xl p-8 text-center text-gray-500 bg-gray-50">Editorial board members will be listed here.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {editorialBoard.map((m) => (
                <div key={m.id} className="border border-gray-200 rounded-xl p-5 bg-white flex gap-4">
                  <div className="w-20 h-20 rounded-lg bg-orange-50 border border-orange-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {m.photo ? <img src={assetUrl(m.photo)} alt={m.name} className="w-full h-full object-cover" /> : <span className="text-brand-500 font-bold text-xl">{m.name?.charAt(0)}</span>}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{m.name}</h3>
                    {m.member_role && <p className="text-sm text-brand-600 font-medium">{m.member_role}</p>}
                    {m.designation && <p className="text-sm text-gray-700 mt-1">{m.designation}</p>}
                    {m.department && <p className="text-sm text-gray-600">{m.department}</p>}
                    {m.institution && <p className="text-sm text-gray-600">{m.institution}</p>}
                    {m.country && <p className="text-sm text-gray-500">{m.country}</p>}
                    {m.email && <p className="text-sm text-gray-500 mt-1">{m.email}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (pageSlug === 'archives') {
      const volumeIssues = (volumes || []).map(v => ({ ...v, issues: (issues || []).filter(i => i.volume_id === v.id) }));
      return (
        <div>
          {content && <div className="prose-content mb-8" dangerouslySetInnerHTML={{ __html: content }} />}
          {volumeIssues.length === 0 ? (
            <div className="border border-dashed border-gray-300 rounded-xl p-8 text-center text-gray-500 bg-gray-50">No archives available yet.</div>
          ) : (
            <div className="space-y-6">
              {volumeIssues.map(v => (
                <div key={v.id} className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="bg-orange-50 px-5 py-4 border-b border-orange-100">
                    <h3 className="font-bold text-gray-900">Volume {v.volume_number}{v.year ? ` (${v.year})` : ''}</h3>
                    {v.description && <p className="text-sm text-gray-600 mt-1">{v.description}</p>}
                  </div>
                  <div className="p-5 space-y-4">
                    {v.issues.length === 0 ? <p className="text-sm text-gray-500">No issues in this volume.</p> : v.issues.map(iss => {
                      const issueArticles = (articles || []).filter(a => a.issue_id === iss.id);
                      return (
                        <div key={iss.id} className="border border-gray-100 rounded-lg p-4">
                          <h4 className="font-semibold text-gray-900">Issue {iss.issue_number}{iss.title ? ` - ${iss.title}` : ''}</h4>
                          {iss.publish_date && <p className="text-xs text-gray-500 mt-1">Published: {new Date(iss.publish_date).toLocaleDateString()}</p>}
                          {issueArticles.length > 0 && (
                            <ul className="mt-3 space-y-3">
                              {issueArticles.map(a => (
                                <li key={a.id} className="text-sm border-t border-gray-100 pt-3">
                                  <Link to={`/journals/${journal.slug}/article/${a.slug}`} className="font-medium text-gray-900 hover:text-brand-600">{a.title}</Link>
                                  <p className="text-gray-500 mt-0.5">{a.authors?.map(x => x.name).join(', ')}</p>
                                  <div className="mt-1 flex gap-3">
                                    <Link to={`/journals/${journal.slug}/article/${a.slug}`} className="text-brand-600 hover:underline">Read More</Link>
                                    {a.pdf_path && <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline inline-flex items-center gap-1"><Download size={13} /> PDF</a>}
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // default: render stored HTML content, with fallback to journal field for known pages
    const fieldMap = {
      'aims-and-scope': journal.aims_scope,
      'author-guidelines': journal.author_guidelines,
      'reviewer-guidelines': journal.reviewer_guidelines,
      'editor-guidelines': journal.editor_guidelines,
      'ethical-principles-and-publication-policy': journal.publication_ethics,
      'open-access-policy': journal.open_access_policy,
      'article-processing-charges': journal.publication_charges,
      'indexing': journal.indexing_info,
      'plagiarism-policy': journal.plagiarism_policy,
      'journal-home': journal.description,
    };
    const finalContent = content || fieldMap[pageSlug] || '';

    if (!finalContent) {
      return (
        <div className="border border-dashed border-gray-300 rounded-xl p-8 text-center text-gray-500 bg-gray-50">
          Content for this page will be available soon. The administrator can add content from the Admin Panel.
        </div>
      );
    }
    return <div className="prose-content" dangerouslySetInnerHTML={{ __html: finalContent }} />;
  };

  return (
    <div>
      <Seo title={`${title} - ${journal.name}`} description={`${title} for ${journal.name} by S3 Publications.`} />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8">
        <div className="container-page">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-3 flex-wrap">
            <Link to="/" className="hover:text-brand-600">Home</Link>
            <ChevronRight size={14} />
            <Link to="/journals" className="hover:text-brand-600">Journals</Link>
            <ChevronRight size={14} />
            <Link to={`/journals/${journal.slug}`} className="hover:text-brand-600">{journal.name}</Link>
            <ChevronRight size={14} />
            <span className="text-gray-700 font-medium">{title}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{title}</h1>
          <p className="mt-2 text-gray-600">{journal.name}</p>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div className="min-w-0">
            {renderBuiltIn()}
            {pageSlug !== 'submit-article' && pageSlug !== 'join-as-editor' && (
              <div className="mt-10 pt-6 border-t border-gray-200 flex flex-wrap gap-4">
                <Link to={`/submit-article?journal=${journal.id}`} className="btn-primary">Submit Article <ArrowRight size={16} /></Link>
                <Link to={`/journals/${journal.slug}`} className="btn-outline">Back to Journal Home</Link>
              </div>
            )}
          </div>
          <JournalSidebar journal={journal} menu={menu} />
        </div>
      </section>
    </div>
  );
}

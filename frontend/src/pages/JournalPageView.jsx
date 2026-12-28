import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, ArrowRight } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';
import JournalSidebar from '../components/JournalSidebar';
import ArchivesView from '../components/ArchivesView';
import SafeHtml from '../components/SafeHtml';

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
          {content && <SafeHtml html={content} className="prose-content mb-8" />}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {editorialBoard.map((m) => (
                <div key={m.id} className="border border-gray-200 rounded-xl p-5 bg-white flex gap-4">
                  <div className="w-20 h-20 rounded-lg bg-brand-50 border border-brand-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {m.photo ? <img src={assetUrl(m.photo)} alt={m.name} className="w-full h-full object-cover" /> : <span className="text-brand-500 font-bold text-xl">{m.name?.charAt(0)}</span>}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{m.name}</h3>
                    {m.member_role && <p className="text-sm text-brand-600 font-medium">{m.member_role}</p>}
                    {m.designation && <p className="text-sm text-gray-700 mt-1">{m.designation}</p>}
                    {m.department && <p className="text-sm text-gray-600">{m.department}</p>}
                    {m.institution && <p className="text-sm text-gray-600">{m.institution}</p>}
                    {m.country && <p className="text-sm text-gray-500">{m.country}</p>}
                    {m.email && <p className="text-sm text-gray-700 mt-1">{m.email}</p>}
                  </div>
                </div>
              ))}
            </div>
        </div>
      );
    }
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
    return <SafeHtml html={finalContent} className="prose-content" />;
  };
  if (pageSlug === 'archives') {
    return (
      <div>
        <Seo title={`${title} - ${journal.name}`} description={`Journal archives for ${journal.name} by S3 Publications.`} />
        <ArchivesView journal={journal} menu={menu} volumes={volumes} issues={issues} articles={articles} />
      </div>
    );
  }

  return (
    <div>
      <Seo title={`${title} - ${journal.name}`} description={`${title} for ${journal.name} by S3 Publications.`} />
      <section className="bg-brand-50/60 border-b border-brand-100 py-8">
        <div className="container-page">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{title}</h1>
        </div>
      </section>
      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div className="min-w-0">
            {renderBuiltIn()}
            {pageSlug === 'author-guidelines' && (
              <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center gap-4">
                <span className="font-bold text-gray-900">WORD Template Download here:</span>
                <a
                  href="/IJCTM-Word-Template.docx"
                  download="IJCTM-Word-Template.docx"
                  className="btn-primary inline-flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  <Download size={18} />
                  Download Word Template
                </a>
              </div>
            )}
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
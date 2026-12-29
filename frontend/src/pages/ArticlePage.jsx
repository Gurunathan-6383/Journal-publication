import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Download, ArrowLeft, FileText, Tag } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';
import SafeHtml from '../components/SafeHtml';
import { formatArchiveDate, resolveDoiUrl } from '../utils/archiveFormat';

export default function ArticlePage() {
  const { slug, articleSlug } = useParams();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [allowExport, setAllowExport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/public/articles/${articleSlug}`),
      api.get('/public/settings').catch(() => ({ data: { settings: {} } })),
    ])
      .then(([res, settingsRes]) => {
        setArticle(res.data.article);
        setRelated(res.data.related || []);
        const val = settingsRes.data?.settings?.allow_export;
        setAllowExport(val === 'true' || val === '1' || val === true);
      })
      .catch((err) => setError(err?.response?.data?.message || 'Article not found.'))
      .finally(() => setLoading(false));
  }, [articleSlug]);

  if (loading) return <Loading text="Loading article..." />;
  if (error || !article) {
    return <div className="container-page py-20 text-center"><h1 className="text-2xl font-bold">Article not found</h1><p className="text-gray-600 mt-2">{error}</p><Link to={`/journals/${slug}`} className="btn-primary mt-6">Back to Journal</Link></div>;
  }

  const doiUrl = article.doi || article.doi_url ? resolveDoiUrl(article) : null;
  const archivesBackUrl = `/journals/${article.journal_slug || slug}/page/archives${article.volume_id ? `?volume=${article.volume_id}${article.issue_id ? `&issue=${article.issue_id}` : ''}` : ''}`;

  return (
    <div>
      <Seo title={article.title} description={(article.abstract || '').replace(/<[^>]+>/g, '').slice(0, 160)} />
      <section className="bg-brand-50/60 border-b border-brand-100 py-10">
        <div className="container-page">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <Link to={`/journals/${article.journal_slug || slug}`} className="inline-flex items-center gap-2 text-sm text-brand-600 font-medium hover:text-brand-700">
              <ArrowLeft size={16} /> Back to {article.journal_name || 'Journal'}
            </Link>
            <Link to={archivesBackUrl} className="text-sm text-brand-600 font-medium hover:text-brand-700 hover:underline">
              Back to Archives
            </Link>
          </div>
          <div className="flex flex-wrap gap-3 mb-4">
            <span className="inline-flex px-3 py-1 rounded-full bg-brand-500 text-white text-xs font-semibold">{article.article_type || 'Research Article'}</span>
            <span className="inline-flex px-3 py-1 rounded-full bg-white border border-gray-200 text-gray-700 text-xs font-semibold">{article.journal_name}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight max-w-5xl">{article.title}</h1>
          <div className="mt-5 text-gray-700">
            {article.authors?.length > 0 ? (
              <div className="space-y-1">
                <p className="font-medium">{article.authors.map(a => a.name).join(', ')}</p>
                <div className="text-sm text-gray-600 space-y-1">
                  {article.authors.filter(a => a.affiliation).map((a, i) => <p key={i}><span className="font-medium">{a.name}:</span> {a.affiliation}</p>)}
                </div>
              </div>
            ) : <p className="text-gray-600">Author information not available.</p>}
          </div>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div>
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Article Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {article.volume_number && <div><span className="text-gray-500 block">Volume</span><span className="font-medium text-gray-900">{article.volume_number}{article.volume_year ? ` (${article.volume_year})` : ''}</span></div>}
                {article.issue_number && <div><span className="text-gray-500 block">Issue</span><span className="font-medium text-gray-900">{article.issue_number}{article.issue_period ? ` (${article.issue_period})` : ''}</span></div>}
                {article.pages && <div><span className="text-gray-500 block">Pages</span><span className="font-medium text-gray-900">{article.pages}</span></div>}
                {doiUrl && <div><span className="text-gray-500 block">DOI</span><a href={doiUrl} target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline break-all">{article.doi || doiUrl}</a></div>}
                {article.received_date && <div><span className="text-gray-500 block">Received</span><span className="font-medium text-gray-900">{formatArchiveDate(article.received_date)}</span></div>}
                {article.revised_date && <div><span className="text-gray-500 block">Revised</span><span className="font-medium text-gray-900">{formatArchiveDate(article.revised_date)}</span></div>}
                {article.accepted_date && <div><span className="text-gray-500 block">Accepted</span><span className="font-medium text-gray-900">{formatArchiveDate(article.accepted_date)}</span></div>}
                {article.published_date && <div><span className="text-gray-500 block">Published</span><span className="font-medium text-gray-900">{formatArchiveDate(article.published_date)}</span></div>}
              </div>
            </div>

            <div className="mt-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Abstract</h2>
              {article.abstract ? (
                <div className="prose-content text-gray-700 leading-8" dangerouslySetInnerHTML={{ __html: article.abstract }} />
              ) : (
                <p className="text-gray-500">Abstract not available.</p>
              )}
            </div>

            {article.keywords && (
              <div className="mt-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2"><Tag size={18} className="text-brand-500" /> Keywords</h3>
                <div className="flex flex-wrap gap-2">
                  {article.keywords.split(',').map((k, i) => k.trim()).filter(Boolean).map((k, i) => (
                    <span key={i} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-sm border border-gray-200">{k}</span>
                  ))}
                </div>
              </div>
            )}

            {article.content && (
              <div className="mt-8 pt-8 border-t border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Full Article</h2>
                <SafeHtml html={article.content} className="prose-content text-gray-700 leading-8" />
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-4">
              {article.pdf_path && (Number(article.allow_export) === 1 || allowExport) && (
                <a href={assetUrl(article.pdf_path)} target="_blank" rel="noreferrer" className="btn-primary">
                  <Download size={18} /> Download PDF
                </a>
              )}
              {allowExport && (!article.status || article.status === 'published') && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.get(`/public/articles/${article.id}/export/pdf`, { responseType: 'blob' });
                      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${(article.slug || `article-${article.id}`).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      window.URL.revokeObjectURL(url);
                    } catch {
                      alert('Export is not available for this article.');
                    }
                  }}
                  className="btn-outline"
                >
                  <Download size={18} /> Export
                </button>
              )}
              {doiUrl && (
                <a href={doiUrl} target="_blank" rel="noreferrer" className="btn-outline">
                  <FileText size={18} /> View DOI
                </a>
              )}
            </div>
          </div>

          <aside className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
              <h3 className="font-bold text-gray-900 mb-3">Journal</h3>
              <p className="text-gray-700 font-medium">{article.journal_name}</p>
              {article.issn_print && <p className="text-sm text-gray-500 mt-2">ISSN (Print): {article.issn_print}</p>}
              {article.issn_online && <p className="text-sm text-gray-500">ISSN (Online): {article.issn_online}</p>}
              <Link to={`/journals/${article.journal_slug || slug}`} className="inline-flex items-center gap-2 text-brand-600 font-semibold text-sm mt-4 hover:text-brand-700">View Journal <ArrowLeft size={14} className="rotate-180" /></Link>
            </div>
            {related.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-3">Related Articles</h3>
                <ul className="space-y-3">
                  {related.map(r => (
                    <li key={r.id} className="text-sm">
                      <Link to={`/journals/${r.journal_slug}/article/${r.slug}`} className="text-gray-700 hover:text-brand-600 leading-6 block">{r.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

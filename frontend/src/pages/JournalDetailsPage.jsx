import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Mail, Calendar, Clock, Globe, FileText, ArrowRight, Download, ChevronRight } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';
import JournalSidebar from '../components/JournalSidebar';

export default function JournalDetailsPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportingType, setExportingType] = useState(null);
  const [exportError, setExportError] = useState('');

  const handleExport = async (type) => {
    if (!data?.journal) return;
    setExportOpen(false);
    setExportingType(type);
    setExportError('');
    const endpoint = type === 'pdf' ? 'pdf' : 'word';
    try {
      const res = await api.get(`/public/journals/${slug}/export/${endpoint}`, {
        responseType: 'blob',
      });
      const safeName = (data.journal.name || 'Journal_Details')
        .replace(/[^a-zA-Z0-9\s_-]/g, '')
        .trim()
        .replace(/\s+/g, '_') || 'Journal_Details';
      const blob = new Blob([res.data], {
        type: type === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.${type}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err?.response?.data?.message || `Failed to export ${type.toUpperCase()}. Please try again.`);
    } finally {
      setExportingType(null);
    }
  };

  useEffect(() => {
    setLoading(true);
    api.get(`/public/journals/${slug}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err?.response?.data?.message || 'Journal not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Loading text="Loading journal..." />;
  if (error || !data?.journal) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Journal not found</h1>
        <p className="text-gray-600 mt-2">{error || 'The journal you are looking for does not exist.'}</p>
        <Link to="/journals" className="btn-primary mt-6">Back to Journals</Link>
      </div>
    );
  }

  const { journal, menu, volumes, issues, latestArticles } = data;
  const articles = data.articles || [];

  // group issues by volume
  const volumeIssues = volumes.map(v => ({
    ...v,
    issues: issues.filter(i => i.volume_id === v.id),
  }));

  return (
    <div>
      <Seo title={journal.name} description={journal.short_description || journal.description?.replace(/<[^>]+>/g, '').slice(0, 160)} />

      {/* Header */}
      <section className="bg-orange-50/60 border-b border-orange-100 py-10">
        <div className="container-page">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Link to="/" className="hover:text-brand-600">Home</Link>
            <ChevronRight size={14} />
            <Link to="/journals" className="hover:text-brand-600">Journals</Link>
            <ChevronRight size={14} />
            <span className="text-gray-700 font-medium line-clamp-1">{journal.name}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 items-start">
            <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm">
              <div className="aspect-[3/4] bg-orange-50 rounded-lg overflow-hidden flex items-center justify-center">
                {journal.cover_image ? (
                  <img src={assetUrl(journal.cover_image)} alt={journal.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <BookOpen size={48} className="text-brand-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-700">{journal.name}</p>
                  </div>
                )}
              </div>
            </div>
            <div>
              <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-2">{journal.subject_area || 'Academic Journal'}</p>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{journal.name}</h1>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
                {journal.issn_print && <p><span className="font-medium text-gray-800">ISSN (Print):</span> {journal.issn_print}</p>}
                {journal.issn_online && <p><span className="font-medium text-gray-800">ISSN (Online):</span> {journal.issn_online}</p>}
              </div>
              <p className="mt-4 text-gray-600 leading-7 max-w-4xl">{journal.short_description}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to={`/submit-article?journal=${journal.id}`} className="btn-primary !py-2.5">Submit Article</Link>
                <Link to={`/journals/${journal.slug}/page/author-guidelines`} className="btn-outline !py-2.5">Author Guidelines</Link>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportOpen((prev) => !prev)}
                    disabled={Boolean(exportingType)}
                    className="btn-outline !py-2.5 inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    <Download size={16} />
                    {exportingType === 'pdf' ? 'Exporting PDF...' : exportingType === 'docx' ? 'Exporting Word...' : 'Export'}
                  </button>
                  {exportOpen && (
                    <div className="absolute left-0 mt-2 w-52 bg-white border border-orange-200 rounded-lg shadow-lg z-30 py-1">
                      <button
                        type="button"
                        onClick={() => handleExport('pdf')}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-800 hover:bg-orange-50 hover:text-brand-600 flex items-center gap-2"
                      >
                        <Download size={15} className="text-brand-500" />
                        Export as PDF (.pdf)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport('docx')}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-800 hover:bg-orange-50 hover:text-brand-600 flex items-center gap-2"
                      >
                        <FileText size={15} className="text-brand-500" />
                        Export as Word (.docx)
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {exportError && (
                <p className="mt-3 text-sm text-red-600">{exportError}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div>
            {/* About / Description */}
            <div className="bg-white">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About the Journal</h2>
              {journal.description ? (
                <div className="prose-content text-gray-700" dangerouslySetInnerHTML={{ __html: journal.description }} />
              ) : (
                <p className="text-gray-600 leading-7">{journal.short_description || 'Journal description will be available soon.'}</p>
              )}
            </div>

            {/* Key details */}
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: Calendar, label: 'Year Started', value: journal.year_started },
                { icon: Clock, label: 'Publication Frequency', value: journal.publication_frequency },
                { icon: FileText, label: 'Publication Format', value: journal.publication_format },
                { icon: Globe, label: 'Language', value: journal.language },
                { icon: BookOpen, label: 'Review Process', value: journal.review_process },
                { icon: Mail, label: 'Contact Email', value: journal.contact_email },
              ].filter(x => x.value).map((item, i) => (
                <div key={i} className="border border-gray-200 rounded-lg p-4 bg-gray-50/50">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-1">
                    <item.icon size={16} className="text-brand-500" /> {item.label}
                  </div>
                  <p className="text-sm text-gray-600">{item.value}</p>
                </div>
              ))}
            </div>

            {/* Aims and Scope */}
            {journal.aims_scope && (
              <div className="mt-10">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Aims and Scope</h2>
                <div className="prose-content" dangerouslySetInnerHTML={{ __html: journal.aims_scope }} />
              </div>
            )}

            {/* Volumes & Issues */}
            <div className="mt-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-5">Volumes & Issues</h2>
              {volumeIssues.length === 0 ? (
                <div className="border border-dashed border-gray-300 rounded-xl p-8 text-center text-gray-500 bg-gray-50">
                  Volumes and issues will appear here once published.
                </div>
              ) : (
                <div className="space-y-5">
                  {volumeIssues.map((v) => (
                    <div key={v.id} className="border border-gray-200 rounded-xl overflow-hidden">
                      <div className="bg-orange-50 px-5 py-4 border-b border-orange-100">
                        <h3 className="font-bold text-gray-900">
                          Volume {v.volume_number}{v.year ? ` (${v.year})` : ''}{v.title ? ` - ${v.title}` : ''}
                        </h3>
                      </div>
                      <div className="p-5">
                        {v.issues.length === 0 ? (
                          <p className="text-sm text-gray-500">Issues for this volume will be listed here.</p>
                        ) : (
                          <div className="flex flex-wrap gap-3">
                            {v.issues.map((iss) => (
                              <div key={iss.id} className="px-4 py-2 rounded-md border border-gray-200 bg-white text-sm">
                                <span className="font-medium text-gray-800">Issue {iss.issue_number}</span>
                                {iss.publish_date && <span className="text-gray-500 ml-2">({new Date(iss.publish_date).toLocaleDateString()})</span>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Latest Articles */}
            <div className="mt-12">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="text-2xl font-bold text-gray-900">Latest Articles</h2>
              </div>
              {latestArticles.length === 0 ? (
                <div className="border border-dashed border-gray-300 rounded-xl p-8 text-center text-gray-500 bg-gray-50">
                  Published articles will appear here.
                </div>
              ) : (
                <div className="space-y-5">
                  {latestArticles.map((a) => (
                    <article key={a.id} className="border border-gray-200 rounded-xl p-6 bg-white">
                      <span className="inline-flex px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold border border-brand-100 mb-3">
                        {a.article_type || 'Research Article'}
                      </span>
                      <h3 className="text-lg font-bold text-gray-900">
                        <Link to={`/journals/${journal.slug}/article/${a.slug}`} className="hover:text-brand-600">{a.title}</Link>
                      </h3>
                      <p className="mt-2 text-sm text-gray-600">{a.authors?.length ? a.authors.map(x => x.name).join(', ') : ''}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                        {a.volume_number && <span>Volume {a.volume_number}{a.issue_number ? `, Issue ${a.issue_number}` : ''}</span>}
                        {a.pages && <span>Pages: {a.pages}</span>}
                        {a.doi && <span>DOI: <a className="text-brand-600 hover:underline" href={a.doi.startsWith('http') ? a.doi : `https://doi.org/${a.doi}`} target="_blank" rel="noreferrer">{a.doi}</a></span>}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                        {a.received_date && <span>Received: {new Date(a.received_date).toLocaleDateString()}</span>}
                        {a.accepted_date && <span>Accepted: {new Date(a.accepted_date).toLocaleDateString()}</span>}
                        {a.published_date && <span>Published: {new Date(a.published_date).toLocaleDateString()}</span>}
                      </div>
                      {a.abstract && <p className="mt-3 text-sm text-gray-600 leading-7 line-clamp-3">{a.abstract.replace(/<[^>]+>/g, '')}</p>}
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link to={`/journals/${journal.slug}/article/${a.slug}`} className="text-brand-600 font-semibold text-sm inline-flex items-center gap-1 hover:text-brand-700">Read More <ArrowRight size={15} /></Link>
                        {a.pdf_path && <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="text-gray-700 font-semibold text-sm inline-flex items-center gap-1 hover:text-brand-600"><Download size={15} /> Download PDF</a>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          <JournalSidebar journal={journal} menu={menu} />
        </div>
      </section>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BookOpen, Mail, Calendar, Clock, Globe, FileText, ArrowRight, Download, ChevronRight, Search, X, Layers } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';
import JournalSidebar from '../components/JournalSidebar';

export default function JournalDetailsPage() {
  const { slug: paramSlug } = useParams();
  const slug = paramSlug || 'ijctm';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get(`/public/journals/${slug}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err?.response?.data?.message || 'Journal not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  // All published articles for the currently selected journal only.
  const allArticles = useMemo(() => {
    if (!data) return [];
    return (data.articles?.length ? data.articles : data.latestArticles) || [];
  }, [data]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allArticles;
    const terms = q.split(/\s+/).filter(Boolean);
    return allArticles.filter((a) => {
      const authors = (a.authors || []).map((x) => x.name || '').join(' ');
      const abstract = String(a.abstract || '').replace(/<[^>]+>/g, ' ');
      const haystack = [
        a.title,
        authors,
        a.keywords,
        abstract,
        a.doi,
        a.id,
        a.slug,
      ].filter(Boolean).join(' ').toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [allArticles, query]);

  const scrollToLatestArticles = () => {
    const target = document.getElementById('latest-articles');
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 112;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  if (loading) return <Loading text="Loading journal..." />;
  if (error || !data?.journal) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Journal not found</h1>
        <p className="text-gray-600 mt-2">{error || 'The journal you are looking for does not exist.'}</p>
        <Link to="/" className="btn-primary mt-6">Back to Home</Link>
      </div>
    );
  }

  const { journal, menu, volumes, issues } = data;

  // group issues by volume
  const volumeIssues = volumes.map(v => ({
    ...v,
    issues: issues.filter(i => i.volume_id === v.id),
  }));

  return (
    <div>
      <Seo title={journal.name} description={journal.short_description || journal.description?.replace(/<[^>]+>/g, '').slice(0, 160)} />

      {/* Header / Banner */}
      <section className="bg-orange-50/60 border-b border-orange-100 py-8">
        <div className="container-page">
          {paramSlug && (
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-4 flex-wrap">
              <Link to="/" className="hover:text-brand-600">Home</Link>
              <ChevronRight size={14} />
              <span className="text-gray-700 font-medium line-clamp-1">{journal.name}</span>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 items-start">
            <div className="bg-white border border-orange-200 rounded-xl p-3 shadow-sm">
              <div className="aspect-[3/4] bg-orange-50 rounded-lg overflow-hidden flex items-center justify-center">
                {journal.cover_image ? (
                  <img src={assetUrl(journal.cover_image)} alt={journal.name} className="w-full h-full object-contain" />
                ) : (
                  <div className="text-center p-4">
                    <BookOpen size={48} className="text-brand-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-gray-700">{journal.name}</p>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={scrollToLatestArticles}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-bold px-4 py-3.5 text-sm md:text-base shadow-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-300 focus:ring-offset-2"
              >
                <FileText size={19} />
                View Articles
              </button>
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
                <Link to="/article-submission" className="btn-primary !py-2.5">Submit Article</Link>
                <Link to={`/journals/${journal.slug}/page/author-guidelines`} className="btn-outline !py-2.5">Author Guidelines</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div className="min-w-0">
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
                { icon: Clock, label: 'Frequency', value: journal.publication_frequency },
                { icon: FileText, label: 'Format of Publication', value: journal.publication_format },
                { icon: Globe, label: 'Language', value: journal.language },
                { icon: Layers, label: 'Subject', value: journal.subject_area },
                { icon: BookOpen, label: 'Review Process', value: journal.review_process },
                { icon: Mail, label: 'Any Queries', value: journal.contact_email, mailto: true },
              ].filter(x => x.value).map((item, i) => (
                <div key={i} className="border border-gray-200 rounded-lg p-4 bg-gray-50/50">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-1">
                    <item.icon size={16} className="text-brand-500" /> {item.label}
                  </div>
                  {item.mailto ? (
                    <a href={`mailto:${item.value}`} className="text-sm text-brand-600 font-medium hover:underline break-all">{item.value}</a>
                  ) : (
                    <p className="text-sm text-gray-600">{item.value}</p>
                  )}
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

          </div>

          <JournalSidebar journal={journal} menu={menu} />
        </div>
      </section>
    </div>
  );
}

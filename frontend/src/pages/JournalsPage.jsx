import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, ArrowRight } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';

function journalInfoItems(j) {
  const fields = [
    { label: 'Year Started', key: 'year_started' },
    { label: 'Frequency', key: 'publication_frequency' },
    { label: 'Format of Publication', key: 'publication_format' },
    { label: 'Language', key: 'language' },
    { label: 'Subject', key: 'subject_area' },
    { label: 'Review Process', key: 'review_process' },
    { label: 'Any Queries', key: 'contact_email', mailto: true },
  ];
  return fields
    .map((f) => {
      const raw = j?.[f.key];
      const value = raw === undefined || raw === null ? '' : String(raw).trim();
      return { ...f, value };
    })
    .filter((f) => f.value !== '');
}

export default function JournalsPage() {
  const [journals, setJournals] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (query = '') => {
    setLoading(true);
    try {
      const res = await api.get('/public/journals', { params: query ? { q: query } : {} });
      setJournals(res.data.journals || []);
    } catch (e) {
      setJournals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onSearch = (e) => { e.preventDefault(); load(q.trim()); };

  return (
    <div>
      <Seo title="Journals" description="Browse peer-reviewed academic journals published by S3 Publications." />
      <section className="bg-orange-50/60 border-b border-orange-100 py-8 md:py-10">
        <div className="container-page">
          <p className="text-brand-600 font-semibold uppercase tracking-wider text-sm mb-3">S3 Publications</p>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">Our Journals</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl">Explore our collection of peer-reviewed journals and find the right platform for your research.</p>
          <form onSubmit={onSearch} className="mt-8 max-w-xl flex gap-3">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-10" placeholder="Search journals by name or subject..." />
            </div>
            <button type="submit" className="btn-primary !py-2.5">Search</button>
          </form>
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="container-page">
          {loading ? <Loading /> : journals.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-gray-300 rounded-xl bg-gray-50">
              <BookOpen size={40} className="mx-auto text-brand-400 mb-3" />
              <h3 className="text-xl font-semibold text-gray-800">No journals found</h3>
              <p className="text-gray-500 mt-2">Journals added from the admin panel will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {journals.map((j) => {
                const infoItems = journalInfoItems(j);
                return (
                  <div key={j.id} className="bg-white rounded-2xl border border-orange-100 shadow-soft hover:shadow-lg transition-shadow flex flex-col overflow-hidden">
                    <div className="h-1.5 w-full bg-gradient-to-r from-brand-400 to-brand-600" />
                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex items-start gap-3">
                        <div className="h-11 w-11 rounded-xl bg-orange-50 border border-orange-100 text-brand-600 flex items-center justify-center shrink-0">
                          <BookOpen size={22} />
                        </div>
                        <h2 className="text-lg md:text-xl font-bold text-gray-900 leading-snug">{j.name}</h2>
                      </div>

                      {infoItems.length > 0 ? (
                        <dl className="mt-4 space-y-2 text-sm">
                          {infoItems.map((item) => (
                            <div key={item.label} className="grid grid-cols-[128px_1fr] gap-2 items-start">
                              <dt className="font-semibold text-gray-600">{item.label}:</dt>
                              <dd className="text-gray-800 break-words">
                                {item.mailto ? (
                                  <a href={`mailto:${item.value}`} className="text-brand-600 font-medium hover:underline break-all">{item.value}</a>
                                ) : item.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <p className="mt-4 text-sm text-gray-500">Journal information will be available soon.</p>
                      )}

                      <div className="mt-5 pt-4 border-t border-gray-100 flex-1 flex items-end">
                        <Link to={`/journals/${j.slug}`} className="btn-primary w-full">
                          View Journal Details <ArrowRight size={16} />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

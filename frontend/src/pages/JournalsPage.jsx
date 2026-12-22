import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, ArrowRight } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';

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
      <section className="bg-orange-50/60 border-b border-orange-100 py-14">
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

      <section className="py-14 bg-white">
        <div className="container-page">
          {loading ? <Loading /> : journals.length === 0 ? (
            <div className="text-center py-16 border border-dashed border-gray-300 rounded-xl bg-gray-50">
              <BookOpen size={40} className="mx-auto text-brand-400 mb-3" />
              <h3 className="text-xl font-semibold text-gray-800">No journals found</h3>
              <p className="text-gray-500 mt-2">Journals added from the admin panel will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {journals.map((j) => (
                <div key={j.id} className="bg-white rounded-xl border border-gray-200 shadow-soft overflow-hidden hover:shadow-md transition-shadow flex flex-col">
                  <div className="h-56 bg-orange-50 border-b border-gray-100 flex items-center justify-center overflow-hidden">
                    {j.cover_image ? (
                      <img src={assetUrl(j.cover_image)} alt={j.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center p-6">
                        <BookOpen size={48} className="text-brand-400 mx-auto mb-3" />
                        <p className="font-semibold text-gray-700">{j.name}</p>
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex flex-col flex-1">
                    <p className="text-xs font-semibold text-brand-600 uppercase tracking-wider mb-2">{j.subject_area || 'Academic Journal'}</p>
                    <h2 className="text-xl font-bold text-gray-900">{j.name}</h2>
                    <div className="mt-3 text-sm text-gray-600 space-y-1">
                      {j.issn_print && <p><span className="font-medium text-gray-700">ISSN (Print):</span> {j.issn_print}</p>}
                      {j.issn_online && <p><span className="font-medium text-gray-700">ISSN (Online):</span> {j.issn_online}</p>}
                      {j.publication_frequency && <p><span className="font-medium text-gray-700">Frequency:</span> {j.publication_frequency}</p>}
                    </div>
                    <p className="mt-3 text-sm text-gray-600 leading-7 line-clamp-4 flex-1">{j.short_description || 'View journal details for scope, editorial board, author guidelines, and published articles.'}</p>
                    <Link to={`/journals/${j.slug}`} className="btn-primary mt-6 w-full">
                      View Journal Details <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

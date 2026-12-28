import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, ArrowLeft } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import JournalSidebar from './JournalSidebar';

function volumeLabel(v) {
  if (!v) return '';
  return v.display_label || v.display_name || `Volume ${v.volume_number}${v.year ? ` (${v.year})` : ''}`;
}

export default function ArchivesView({ journal, menu, volumes = [], issues = [], articles = [] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedVolumeId = searchParams.get('volume');
  const [archive, setArchive] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const publishedArticleVolumeIds = useMemo(() => {
    const ids = new Set();
    for (const a of articles || []) {
      if (a.status === 'published' && a.volume_id) ids.add(Number(a.volume_id));
    }
    return ids;
  }, [articles]);

  const visibleVolumes = useMemo(() => {
    return (volumes || []).filter(
      (v) => Number(v.is_published) === 1 && publishedArticleVolumeIds.has(Number(v.id))
    );
  }, [volumes, publishedArticleVolumeIds]);

  useEffect(() => {
    if (!selectedVolumeId) {
      setArchive(null);
      setError('');
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    setError('');
    api.get(`/public/journals/${journal.slug}/volumes/${selectedVolumeId}`)
      .then((res) => { if (mounted) setArchive(res.data); })
      .catch((err) => {
        if (mounted) setError(err?.response?.data?.message || 'Volume not found.');
      })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [journal.slug, selectedVolumeId]);

  const clearVolume = () => setSearchParams({});

  return (
    <div>
      {/* Full-width mint/turquoise banner */}
      <section className="w-full h-36 md:h-48 bg-[#CDEEE8]" aria-hidden="true" />

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div className="min-w-0">
            {!selectedVolumeId ? (
              <>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-8">Journal Volumes</h1>
                {visibleVolumes.length === 0 ? (
                  <p className="text-gray-500">No published volumes available yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {visibleVolumes.map((v) => (
                      <Link
                        key={v.id}
                        to={`/journals/${journal.slug}/page/archives?volume=${v.id}`}
                        className="inline-flex items-center justify-center rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold px-6 py-3 transition-colors shadow-sm"
                      >
                        {volumeLabel(v)}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={clearVolume}
                  className="inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700 mb-6"
                >
                  <ArrowLeft size={16} /> All Volumes
                </button>

                {loading ? (
                  <p className="text-gray-500">Loading volume...</p>
                ) : error || !archive?.volume ? (
                  <p className="text-gray-500">{error || 'Volume not found.'}</p>
                ) : (
                  <>
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                      {volumeLabel(archive.volume)}
                    </h1>
                    {archive.volume.year && (
                      <p className="mt-2 text-sm text-gray-500">Publication Year: {archive.volume.year}</p>
                    )}

                    {!archive.articles?.length ? (
                      <p className="mt-8 text-gray-500">No published articles in this volume yet.</p>
                    ) : (
                      <div className="mt-8 space-y-6">
                        {(archive.issues || []).map((iss) => {
                          const issueArticles = (archive.articles || []).filter((a) => Number(a.issue_id) === Number(iss.id));
                          if (!issueArticles.length) return null;
                          return (
                            <div key={iss.id} className="border border-gray-200 rounded-xl overflow-hidden">
                              <div className="bg-brand-50 px-5 py-4 border-b border-brand-100">
                                <h2 className="font-bold text-gray-900">
                                  Issue {iss.issue_number}{iss.title ? ` - ${iss.title}` : ''}
                                </h2>
                                {iss.publish_date && (
                                  <p className="text-sm text-gray-600 mt-1">
                                    Published: {new Date(iss.publish_date).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                              <ul className="divide-y divide-gray-100">
                                {issueArticles.map((a) => (
                                  <li key={a.id} className="p-5">
                                    <Link
                                      to={`/journals/${journal.slug}/article/${a.slug}`}
                                      className="font-semibold text-gray-900 hover:text-brand-600"
                                    >
                                      {a.title}
                                    </Link>
                                    {a.authors?.length > 0 && (
                                      <p className="text-sm text-gray-600 mt-1">
                                        {a.authors.map((x) => x.name).join(', ')}
                                      </p>
                                    )}
                                    <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-brand-600">
                                      <Link to={`/journals/${journal.slug}/article/${a.slug}`} className="hover:underline">Read More</Link>
                                      {a.pdf_path && (
                                        <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="hover:underline inline-flex items-center gap-1">
                                          <Download size={13} /> PDF
                                        </a>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}

                        {(() => {
                          const issueIds = new Set((archive.issues || []).map((i) => Number(i.id)));
                          const ungrouped = (archive.articles || []).filter((a) => !a.issue_id || !issueIds.has(Number(a.issue_id)));
                          if (!ungrouped.length) return null;
                          return (
                            <div className="border border-gray-200 rounded-xl overflow-hidden">
                              <div className="bg-brand-50 px-5 py-4 border-b border-brand-100">
                                <h2 className="font-bold text-gray-900">Articles</h2>
                              </div>
                              <ul className="divide-y divide-gray-100">
                                {ungrouped.map((a) => (
                                  <li key={a.id} className="p-5">
                                    <Link
                                      to={`/journals/${journal.slug}/article/${a.slug}`}
                                      className="font-semibold text-gray-900 hover:text-brand-600"
                                    >
                                      {a.title}
                                    </Link>
                                    {a.authors?.length > 0 && (
                                      <p className="text-sm text-gray-600 mt-1">{a.authors.map((x) => x.name).join(', ')}</p>
                                    )}
                                    <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-brand-600">
                                      <Link to={`/journals/${journal.slug}/article/${a.slug}`} className="hover:underline">Read More</Link>
                                      {a.pdf_path && (
                                        <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="hover:underline inline-flex items-center gap-1">
                                          <Download size={13} /> PDF
                                        </a>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          <JournalSidebar journal={journal} menu={menu} />
        </div>
      </section>
    </div>
  );
}

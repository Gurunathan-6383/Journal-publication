import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Download, FileText } from 'lucide-react';
import api, { assetUrl } from '../api/client';
import JournalSidebar from './JournalSidebar';
import SafeHtml from './SafeHtml';
import { formatArchiveDate as formatDate, getJournalDisplayName, volumeLabel as volumeTitle, issueLabel as issueTitle, resolveDoiUrl, displayText } from '../utils/archiveFormat';

function isExportAllowedBySettings(val) {
  return val === true || val === 1 || val === '1' || val === 'true';
}

function sortVolumes(list) {
  return [...(list || [])].sort((a, b) => {
    const so = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (so !== 0) return so;
    const ya = Number(a.year) || 0;
    const yb = Number(b.year) || 0;
    if (ya !== yb) return yb - ya;
    const na = Number(a.volume_number) || 0;
    const nb = Number(b.volume_number) || 0;
    if (na !== nb) return nb - na;
    return Number(b.id) - Number(a.id);
  });
}

function sortIssues(list) {
  return [...(list || [])].sort((a, b) => {
    const so = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (so !== 0) return so;
    const da = String(a.publish_date || '').slice(0, 10);
    const db = String(b.publish_date || '').slice(0, 10);
    if (da !== db) return db.localeCompare(da);
    return Number(a.id) - Number(b.id);
  });
}

function sortArticlesForIssue(list) {
  return [...(list || [])].sort((a, b) => {
    const so = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
    if (so !== 0) return so;
    const da = String(a.published_date || '').slice(0, 10);
    const db = String(b.published_date || '').slice(0, 10);
    if (da !== db) return da.localeCompare(db);
    return Number(a.id) - Number(b.id);
  });
}

export default function ArchivesView({ journal, menu, volumes = [], issues = [], articles = [] }) {
  const [searchParams] = useSearchParams();
  const selectedVolumeId = searchParams.get('volume');
  const selectedIssueId = searchParams.get('issue');
  const [globalAllowExport, setGlobalAllowExport] = useState(false);

  const basePath = `/journals/${journal.slug}/page/archives`;
  const journalFullName = getJournalDisplayName(journal);

  useEffect(() => {
    let mounted = true;
    api.get('/public/settings')
      .then((res) => {
        if (mounted) setGlobalAllowExport(isExportAllowedBySettings(res.data?.settings?.allow_export));
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [selectedVolumeId, selectedIssueId]);

  const publishedVolumes = useMemo(
    () => sortVolumes((volumes || []).filter((v) => Number(v.is_published) === 1)),
    [volumes]
  );

  const publishedIssues = useMemo(
    () => (issues || []).filter((i) => Number(i.is_published) === 1),
    [issues]
  );

  const publishedArticles = useMemo(
    () => (articles || []).filter((a) => !a.status || a.status === 'published'),
    [articles]
  );

  const selectedVolume = useMemo(() => {
    if (!selectedVolumeId) return null;
    return publishedVolumes.find((v) => String(v.id) === String(selectedVolumeId)) || null;
  }, [publishedVolumes, selectedVolumeId]);

  const volumeIssues = useMemo(() => {
    if (!selectedVolume) return [];
    return sortIssues(
      publishedIssues.filter(
        (i) => Number(i.volume_id) === Number(selectedVolume.id) && (!i.journal_id || Number(i.journal_id) === Number(journal.id))
      )
    );
  }, [publishedIssues, selectedVolume, journal.id]);

  const selectedIssue = useMemo(() => {
    if (!selectedIssueId || !selectedVolume) return null;
    return volumeIssues.find((i) => String(i.id) === String(selectedIssueId)) || null;
  }, [volumeIssues, selectedIssueId, selectedVolume]);

  const issueArticles = useMemo(() => {
    if (!selectedIssue || !selectedVolume) return [];
    const filtered = publishedArticles.filter(
      (a) =>
        Number(a.issue_id) === Number(selectedIssue.id) &&
        (!a.volume_id || Number(a.volume_id) === Number(selectedVolume.id))
    );
    return sortArticlesForIssue(filtered);
  }, [publishedArticles, selectedIssue, selectedVolume]);

  const canDownloadPdf = (a) =>
    Boolean(a.pdf_path) && (Number(a.allow_export) === 1 || a.allow_export === true || globalAllowExport);

  const level = selectedIssue ? 3 : selectedVolume ? 2 : selectedIssueId || selectedVolumeId ? 'missing' : 1;

  return (
    <div>
      <section className="bg-brand-50/60 border-b border-brand-100 py-8">
        <div className="container-page">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Archives</h1>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-start">
          <div className="min-w-0">
            {level === 1 && (
              <>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  Browse published volumes and issues of <span className="font-semibold text-gray-800">{journalFullName}</span>.
                </p>
                {publishedVolumes.length === 0 ? (
                  <div className="border border-gray-200 rounded-lg p-8 bg-brand-50/30 text-gray-600">
                    No published volumes are available yet. Please check back soon.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {publishedVolumes.map((v) => {
                      const issueCount = publishedIssues.filter((i) => Number(i.volume_id) === Number(v.id)).length;
                      return (
                        <Link
                          key={v.id}
                          to={`${basePath}?volume=${v.id}`}
                          className="group flex items-center gap-4 rounded-lg border border-brand-200 bg-white px-5 py-4 shadow-sm hover:border-brand-500 hover:bg-brand-50/50 transition-colors"
                        >
                          <div className="w-11 h-11 rounded-md bg-brand-800 text-white flex items-center justify-center shrink-0 group-hover:bg-brand-900">
                            <BookOpen size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-brand-900 text-base">{volumeTitle(v)}</p>
                            {v.title && <p className="text-xs text-gray-700 mt-0.5 line-clamp-1">{v.title}</p>}
                            <p className="text-xs text-gray-500 mt-0.5">
                              {issueCount} {issueCount === 1 ? 'Issue' : 'Issues'}
                            </p>
                          </div>
                          <ChevronRight size={18} className="ml-auto text-brand-700 shrink-0" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {level === 2 && (
              <div>
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-6">
                  <Link to={basePath} className="text-brand-700 hover:underline font-medium">Archives</Link>
                  <ChevronRight size={14} className="text-gray-400" />
                  <span className="text-gray-700 font-medium">{volumeTitle(selectedVolume)}</span>
                </nav>

                <p className="text-lg md:text-xl font-bold text-brand-800 leading-snug">{journalFullName}</p>
                <h2 className="mt-2 text-2xl md:text-3xl font-bold text-gray-900">{volumeTitle(selectedVolume)}</h2>
                {selectedVolume.title && <p className="mt-2 text-gray-700 font-medium">{selectedVolume.title}</p>}
                {selectedVolume.description && (
                  <div className="mt-2 text-sm text-gray-600 leading-relaxed">
                    <SafeHtml html={selectedVolume.description} className="prose-content" />
                  </div>
                )}

                <div className="mt-8">
                  {volumeIssues.length === 0 ? (
                    <div className="border border-gray-200 rounded-lg p-8 bg-brand-50/30 text-gray-600">
                      No published issues are available in this volume yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {volumeIssues.map((iss) => {
                        const count = publishedArticles.filter(
                          (a) => Number(a.issue_id) === Number(iss.id) && (!a.volume_id || Number(a.volume_id) === Number(selectedVolume.id))
                        ).length;
                        return (
                          <Link
                            key={iss.id}
                            to={`${basePath}?volume=${selectedVolume.id}&issue=${iss.id}`}
                            className="group flex items-center gap-4 rounded-lg border border-brand-200 bg-white px-5 py-4 shadow-sm hover:border-brand-500 hover:bg-brand-50/50 transition-colors"
                          >
                            <div className="w-11 h-11 rounded-md bg-brand-50 border border-brand-200 text-brand-800 flex items-center justify-center shrink-0 group-hover:bg-brand-800 group-hover:text-white transition-colors">
                              <FileText size={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-brand-900 text-base">{issueTitle(iss)}</p>
                              {displayText(iss.title) && <p className="text-xs text-gray-700 mt-0.5 line-clamp-1">{displayText(iss.title)}</p>}
                              <p className="text-xs text-gray-500 mt-0.5">
                                {count} {count === 1 ? 'Published Article' : 'Published Articles'}
                              </p>
                            </div>
                            <ChevronRight size={18} className="ml-auto text-brand-700 shrink-0" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t border-gray-200">
                  <Link to={basePath} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900 hover:underline">
                    <ArrowLeft size={16} /> Back to All Volumes
                  </Link>
                </div>
              </div>
            )}

            {level === 3 && (
              <div>
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-6">
                  <Link to={basePath} className="text-brand-700 hover:underline font-medium">Archives</Link>
                  <ChevronRight size={14} className="text-gray-400" />
                  <Link to={`${basePath}?volume=${selectedVolume.id}`} className="text-brand-700 hover:underline font-medium">
                    {volumeTitle(selectedVolume)}
                  </Link>
                  <ChevronRight size={14} className="text-gray-400" />
                  <span className="text-gray-700 font-medium">{issueTitle(selectedIssue)}</span>
                </nav>

                <p className="text-lg md:text-xl font-bold text-brand-800 leading-snug">{journalFullName}</p>
                <h2 className="mt-2 text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
                  {volumeTitle(selectedVolume)} &amp; {issueTitle(selectedIssue)}
                </h2>
                {displayText(selectedIssue.title) && <p className="mt-2 text-base font-medium text-gray-700">{displayText(selectedIssue.title)}</p>}
                {selectedIssue.publish_date && (
                  <p className="mt-1.5 text-sm text-gray-500">Issue Publication Date: {formatDate(selectedIssue.publish_date)}</p>
                )}

                {issueArticles.length === 0 ? (
                  <div className="mt-8 border border-gray-200 rounded-lg p-8 bg-brand-50/30 text-gray-600">
                    No published articles are available in this issue yet.
                  </div>
                ) : (
                  <div className="mt-8 border-t border-b border-gray-200 divide-y divide-gray-200">
                    {issueArticles.map((a) => {
                      const articleUrl = `/journals/${journal.slug}/article/${a.slug}`;
                      const doiUrl = a.doi || a.doi_url ? resolveDoiUrl(a) : '';
                      const authors = Array.isArray(a.authors) ? a.authors : [];
                      const hasAffiliation = authors.some((x) => x.affiliation);
                      return (
                        <article key={a.id} className="py-8 first:pt-6 last:pb-8">
                          <div>
                            <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wide bg-brand-50 text-brand-800 border border-brand-200">
                              {a.article_type || 'Research Article'}
                            </span>
                          </div>

                          <h3 className="mt-3 text-xl md:text-2xl font-bold text-gray-900 leading-snug">
                            <Link to={articleUrl} className="hover:text-brand-700 transition-colors">{a.title}</Link>
                          </h3>

                          {authors.length > 0 && (
                            <div className="mt-2.5">
                              <p className="text-[15px] font-medium text-gray-800">
                                {authors.map((author, idx) => (
                                  <span key={author.id || idx}>
                                    {idx > 0 && ', '}
                                    {author.name}
                                    {Number(author.is_corresponding) === 1 && (
                                      <sup className="text-brand-700 font-bold ml-0.5" title="Corresponding Author">*</sup>
                                    )}
                                  </span>
                                ))}
                              </p>
                              {hasAffiliation && (
                                <div className="mt-1 space-y-0.5 text-xs text-gray-500">
                                  {authors.filter((x) => x.affiliation).map((author, idx) => (
                                    <p key={author.id || idx}>
                                      {author.name}{author.affiliation ? ` — ${author.affiliation}` : ''}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="mt-3.5 space-y-1 text-sm text-gray-700 leading-relaxed">
                            <p>
                              <span className="font-semibold text-gray-800">{journalFullName}</span>
                              {a.volume_number || selectedVolume.volume_number ? (
                                <>, Volume {a.volume_number || selectedVolume.volume_number}{(a.volume_year || selectedVolume.year) ? ` (${a.volume_year || selectedVolume.year})` : ''}</>
                              ) : null}
                              {a.issue_number || selectedIssue.issue_number ? (
                                <>, Issue {a.issue_number || selectedIssue.issue_number}{(a.issue_period || selectedIssue.period) ? ` (${a.issue_period || selectedIssue.period})` : ''}</>
                              ) : null}
                              {a.pages ? <>, Pages: {a.pages}</> : null}
                            </p>
                            {a.published_date && (
                              <p>
                                <span className="font-medium text-gray-800">Published Date:</span> {formatDate(a.published_date)}
                              </p>
                            )}
                            {doiUrl && (
                              <p className="flex flex-wrap items-baseline gap-x-1.5">
                                <span className="font-medium text-gray-800">DOI:</span>
                                <a href={doiUrl} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:text-brand-900 hover:underline break-all font-medium">
                                  {a.doi || doiUrl}
                                </a>
                              </p>
                            )}
                          </div>

                          {(a.received_date || a.revised_date || a.accepted_date || a.published_date) && (
                            <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs sm:text-[13px] text-gray-600">
                              {a.received_date && <span><span className="font-semibold text-gray-700">Received:</span> {formatDate(a.received_date)}</span>}
                              {a.revised_date && <span><span className="font-semibold text-gray-700">Revised:</span> {formatDate(a.revised_date)}</span>}
                              {a.accepted_date && <span><span className="font-semibold text-gray-700">Accepted:</span> {formatDate(a.accepted_date)}</span>}
                              {a.published_date && <span><span className="font-semibold text-gray-700">Published:</span> {formatDate(a.published_date)}</span>}
                            </div>
                          )}

                          <div className="mt-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-brand-800 mb-1.5">Abstract</h4>
                            {a.abstract ? (
                              <SafeHtml html={a.abstract} className="prose-content text-sm md:text-[15px] text-gray-700 leading-7" />
                            ) : (
                              <p className="text-sm text-gray-500">Abstract not available.</p>
                            )}
                          </div>

                          {a.keywords && (
                            <p className="mt-3 text-xs text-gray-600">
                              <span className="font-semibold text-gray-700">Keywords:</span> {a.keywords}
                            </p>
                          )}

                          <div className="mt-5 flex flex-wrap items-center gap-3">
                            <Link
                              to={articleUrl}
                              className="inline-flex items-center gap-2 rounded-md border border-brand-800 px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 transition-colors"
                            >
                              Read More <ArrowRight size={15} />
                            </Link>
                            {canDownloadPdf(a) && (
                              <a
                                href={assetUrl(a.pdf_path)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-md bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-900 transition-colors"
                              >
                                <Download size={15} /> Download PDF
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className="mt-8 pt-6 border-t border-gray-200 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <Link
                    to={`${basePath}?volume=${selectedVolume.id}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-900 hover:underline"
                  >
                    <ArrowLeft size={16} /> Back to {volumeTitle(selectedVolume)} Issues
                  </Link>
                  <Link to={basePath} className="text-sm font-medium text-gray-600 hover:text-brand-700 hover:underline">
                    All Volumes
                  </Link>
                </div>
              </div>
            )}

            {level === 'missing' && (
              <div className="border border-gray-200 rounded-lg p-8 bg-brand-50/30">
                <h2 className="text-xl font-bold text-gray-900">Archive not available</h2>
                <p className="mt-2 text-gray-600 text-sm">
                  {selectedVolumeId && !selectedVolume
                    ? 'The requested volume could not be found or is not published.'
                    : 'The requested issue could not be found or is not published in this volume.'}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {selectedVolume && selectedIssueId && (
                    <Link to={`${basePath}?volume=${selectedVolume.id}`} className="btn-primary">
                      View {volumeTitle(selectedVolume)} Issues
                    </Link>
                  )}
                  <Link to={basePath} className="btn-outline">Back to Archives</Link>
                </div>
              </div>
            )}
          </div>

          <JournalSidebar journal={journal} menu={menu} />
        </div>
      </section>
    </div>
  );
}

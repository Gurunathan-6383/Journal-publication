import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Plus, Search, Edit, Trash2, Eye, Upload, Link2, ArrowUp, ArrowDown,
  ChevronRight, BookOpen, FileText, Layers, ExternalLink, X,
} from 'lucide-react';
import api, { assetUrl } from '../../api/client';
import Modal from '../../components/ui/Modal';
import RichTextEditor from '../../components/RichTextEditor';
import SafeHtml from '../../components/SafeHtml';
import {
  formatArchiveDate, getJournalDisplayName, volumeLabel, issueLabel, resolveDoiUrl, displayText,
} from '../../utils/archiveFormat';

const ISSUE_PERIODS = ['January–June', 'July–December'];
const ARTICLE_TYPES = ['Research Article', 'Review Article', 'Case Study', 'Short Communication'];

const btnAction = 'px-2.5 py-1.5 text-xs font-semibold rounded-md border bg-white transition-colors inline-flex items-center gap-1';
const btnNeutral = `${btnAction} border-gray-300 text-gray-700 hover:border-brand-300 hover:text-brand-700`;
const btnNavy = `${btnAction} border-brand-200 text-brand-800 hover:bg-brand-50`;
const btnDanger = `${btnAction} border-red-200 text-red-600 hover:bg-red-50`;
const btnToggle = `${btnAction} border-gray-300 text-gray-700 hover:bg-gray-50`;

function StatusBadge({ status, published }) {
  const isPublished = published !== undefined ? Boolean(Number(published)) : status === 'published';
  const label = published !== undefined
    ? (isPublished ? 'Published' : 'Draft')
    : (status === 'published' ? 'Published' : status === 'archived' ? 'Archived' : 'Draft');
  const cls = isPublished || status === 'published'
    ? 'bg-green-50 text-green-700 border-green-200'
    : (status === 'archived' && published === undefined ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-100 text-gray-700 border-gray-200');
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>{label}</span>;
}

function nextSortOrder(list) {
  return (list || []).reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), 0) + 1;
}

function emptyVolumeForm(sortOrder = 1) {
  return { volume_number: '', year: new Date().getFullYear(), title: '', is_published: 1, sort_order: sortOrder };
}

function emptyIssueForm(volumeId = '', year = '', sortOrder = 1) {
  return {
    volume_id: volumeId ? String(volumeId) : '',
    issue_number: '',
    title: '',
    periodSelect: 'January–June',
    periodCustom: '',
    year: year || new Date().getFullYear(),
    publish_date: '',
    is_published: 1,
    sort_order: sortOrder,
  };
}

function emptyArticleForm(volumeId = '', issueId = '', sortOrder = 1) {
  return {
    article_type: 'Research Article',
    title: '',
    volume_id: volumeId ? String(volumeId) : '',
    issue_id: issueId ? String(issueId) : '',
    start_page: '',
    end_page: '',
    doi: '',
    doi_url: '',
    received_date: '',
    revised_date: '',
    accepted_date: '',
    published_date: '',
    abstract: '',
    keywords: '',
    content: '',
    status: 'published',
    allow_export: 1,
    sort_order: sortOrder,
    pdf_path: '',
    word_path: '',
  };
}

function splitPages(pages) {
  if (!pages) return { start_page: '', end_page: '' };
  const parts = String(pages).split(/\s*[-–—]\s*/);
  if (parts.length >= 2) return { start_page: parts[0] || '', end_page: parts.slice(1).join('-') || '' };
  return { start_page: String(pages).trim(), end_page: '' };
}

export default function ArchivesAdmin() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = ['volumes', 'issues', 'articles'].includes(tabParam)
    ? tabParam
    : (searchParams.get('issue') ? 'articles' : (searchParams.get('volume') ? 'issues' : 'volumes'));
  const volumeFilter = searchParams.get('volume') || '';
  const issueFilter = searchParams.get('issue') || '';

  const [journals, setJournals] = useState([]);
  const [journalId, setJournalId] = useState('');
  const [volumes, setVolumes] = useState([]);
  const [issues, setIssues] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Volume modal
  const [volumeModal, setVolumeModal] = useState(false);
  const [editingVolume, setEditingVolume] = useState(null);
  const [volumeForm, setVolumeForm] = useState(emptyVolumeForm());

  // Issue modal
  const [issueModal, setIssueModal] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);
  const [issueForm, setIssueForm] = useState(emptyIssueForm());

  // Article modal + quick modals
  const [articleModal, setArticleModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [articleForm, setArticleForm] = useState(emptyArticleForm());
  const [authors, setAuthors] = useState([{ name: '', affiliation: '', email: '', is_corresponding: false }]);
  const [pdfFile, setPdfFile] = useState(null);
  const [removePdf, setRemovePdf] = useState(false);
  const [wordFile, setWordFile] = useState(null);
  const [removeWord, setRemoveWord] = useState(false);

  const [previewArticle, setPreviewArticle] = useState(null);
  const [pdfModalArticle, setPdfModalArticle] = useState(null);
  const [pdfModalFile, setPdfModalFile] = useState(null);
  const [pdfModalWordFile, setPdfModalWordFile] = useState(null);
  const [pdfModalAllowExport, setPdfModalAllowExport] = useState(false);
  const [pdfModalRemove, setPdfModalRemove] = useState(false);
  const [pdfModalRemoveWord, setPdfModalRemoveWord] = useState(false);
  const [doiModalArticle, setDoiModalArticle] = useState(null);
  const [doiForm, setDoiForm] = useState({ doi: '', doi_url: '' });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSearch('');
    setStatusFilter('');
  }, [activeTab, volumeFilter, issueFilter]);

  useEffect(() => {
    let mounted = true;
    api.get('/admin/journals')
      .then((res) => {
        if (!mounted) return;
        const list = res.data.journals || [];
        setJournals(list);
        if (!list.length) { setLoading(false); return; }
        const paramJournal = searchParams.get('journal');
        const fromParam = paramJournal ? list.find((j) => String(j.id) === String(paramJournal)) : null;
        const ijctm = list.find((j) => j.slug === 'ijctm' || /ijctm|computational techniques/i.test(`${j.name} ${j.slug || ''}`));
        const chosen = fromParam || ijctm || list[0];
        setJournalId(String(chosen.id));
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        toast.error('Failed to load journals.');
        setLoading(false);
      });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = useCallback(async (jid = journalId) => {
    if (!jid) return;
    setDataLoading(true);
    try {
      const [vRes, iRes, aRes] = await Promise.all([
        api.get(`/admin/journals/${jid}/volumes`),
        api.get(`/admin/journals/${jid}/issues`),
        api.get('/admin/articles', { params: { journal_id: jid } }),
      ]);
      setVolumes(vRes.data.volumes || []);
      setIssues(iRes.data.issues || []);
      setArticles(aRes.data.articles || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load archive data.');
    } finally {
      setDataLoading(false);
    }
  }, [journalId]);

  useEffect(() => {
    if (journalId) loadData(journalId);
  }, [journalId, loadData]);

  const currentJournal = useMemo(
    () => journals.find((j) => String(j.id) === String(journalId)) || null,
    [journals, journalId]
  );
  const journalFullName = getJournalDisplayName(currentJournal);

  const updateParams = useCallback((patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next);
  }, [searchParams, setSearchParams]);

  const switchTab = (tab, { volumeId, issueId } = {}) => {
    const next = new URLSearchParams();
    if (journalId) next.set('journal', journalId);
    next.set('tab', tab);
    if (volumeId) next.set('volume', String(volumeId));
    if (issueId) next.set('issue', String(issueId));
    setSearchParams(next);
  };

  const changeJournal = (jid) => {
    setJournalId(jid);
    const next = new URLSearchParams(searchParams);
    next.set('journal', jid);
    next.set('tab', activeTab);
    next.delete('volume');
    next.delete('issue');
    setSearchParams(next);
  };

  const volumeById = useCallback(
    (id) => volumes.find((v) => String(v.id) === String(id)) || null,
    [volumes]
  );
  const issueById = useCallback(
    (id) => issues.find((i) => String(i.id) === String(id)) || null,
    [issues]
  );

  const activeVolume = volumeFilter ? volumeById(volumeFilter) : null;
  const activeIssue = issueFilter ? issueById(issueFilter) : null;

  const filteredVolumes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return volumes.filter((v) => {
      if (statusFilter === 'published' && Number(v.is_published) !== 1) return false;
      if (statusFilter === 'draft' && Number(v.is_published) === 1) return false;
      if (!q) return true;
      return (
        String(v.volume_number || '').toLowerCase().includes(q) ||
        String(v.title || '').toLowerCase().includes(q) ||
        String(v.year || '').includes(q) ||
        String(v.display_name || '').toLowerCase().includes(q)
      );
    });
  }, [volumes, search, statusFilter]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return issues.filter((i) => {
      if (volumeFilter && String(i.volume_id) !== String(volumeFilter)) return false;
      if (statusFilter === 'published' && Number(i.is_published) !== 1) return false;
      if (statusFilter === 'draft' && Number(i.is_published) === 1) return false;
      if (!q) return true;
      return (
        String(i.issue_number || '').toLowerCase().includes(q) ||
        String(i.title || '').toLowerCase().includes(q) ||
        String(i.period || '').toLowerCase().includes(q) ||
        String(i.volume_number || '').toLowerCase().includes(q) ||
        String(i.year || i.volume_year || '').includes(q)
      );
    });
  }, [issues, volumeFilter, search, statusFilter]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (issueFilter) {
        if (String(a.issue_id || '') !== String(issueFilter)) return false;
      } else if (volumeFilter && String(a.volume_id || '') !== String(volumeFilter)) {
        return false;
      }
      if (statusFilter && a.status !== statusFilter) return false;
      if (!q) return true;
      const authorNames = (a.authors || []).map((x) => x.name || '').join(' ');
      return (
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.doi || '').toLowerCase().includes(q) ||
        String(a.keywords || '').toLowerCase().includes(q) ||
        authorNames.toLowerCase().includes(q)
      );
    });
  }, [articles, issueFilter, volumeFilter, search, statusFilter]);

  /* ---------- Volume actions ---------- */
  const openNewVolume = () => {
    setEditingVolume(null);
    setVolumeForm(emptyVolumeForm(nextSortOrder(volumes)));
    setVolumeModal(true);
  };

  const openEditVolume = (v) => {
    setEditingVolume(v);
    setVolumeForm({
      volume_number: v.volume_number || '',
      year: v.year || '',
      title: v.title || '',
      is_published: Number(v.is_published) ? 1 : 0,
      sort_order: Number(v.sort_order || 0),
    });
    setVolumeModal(true);
  };

  const saveVolume = async (e) => {
    e.preventDefault();
    if (!String(volumeForm.volume_number).trim()) return toast.error('Volume number is required.');
    setSaving(true);
    try {
      const payload = {
        volume_number: String(volumeForm.volume_number).trim(),
        year: volumeForm.year === '' ? null : Number(volumeForm.year),
        title: volumeForm.title || null,
        is_published: Number(volumeForm.is_published) ? 1 : 0,
        sort_order: Number(volumeForm.sort_order) || 0,
      };
      if (editingVolume) await api.put(`/admin/journals/${journalId}/volumes/${editingVolume.id}`, payload);
      else await api.post(`/admin/journals/${journalId}/volumes`, payload);
      toast.success('Volume saved.');
      setVolumeModal(false);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save volume.');
    } finally {
      setSaving(false);
    }
  };

  const toggleVolumePublish = async (v) => {
    try {
      const next = Number(v.is_published) ? 0 : 1;
      await api.put(`/admin/journals/${journalId}/volumes/${v.id}`, { is_published: next });
      toast.success(next ? 'Volume published.' : 'Volume unpublished (hidden from public website).');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Status update failed.');
    }
  };

  const deleteVolume = async (v) => {
    const confirmed = window.confirm(
      `Delete ${volumeLabel(v)}?\n\nIts issues will also be removed, but all existing articles and submission records will be preserved (unlinked from this volume). This cannot be undone.`
    );
    if (!confirmed) return;
    try {
      await api.delete(`/admin/journals/${journalId}/volumes/${v.id}`);
      toast.success('Volume deleted. Existing articles were preserved.');
      if (String(volumeFilter) === String(v.id)) switchTab('volumes');
      else await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed.');
    }
  };

  /* ---------- Issue actions ---------- */
  const openNewIssue = (presetVolumeId) => {
    const vid = presetVolumeId || volumeFilter || (volumes[0] ? String(volumes[0].id) : '');
    const vol = vid ? volumeById(vid) : null;
    const volIssues = issues.filter((i) => String(i.volume_id) === String(vid));
    setEditingIssue(null);
    setIssueForm(emptyIssueForm(vid, vol?.year || new Date().getFullYear(), nextSortOrder(volIssues)));
    setIssueModal(true);
  };

  const openEditIssue = (iss) => {
    setEditingIssue(iss);
    const period = iss.period || '';
    const isPreset = ISSUE_PERIODS.includes(period);
    setIssueForm({
      volume_id: String(iss.volume_id || ''),
      issue_number: iss.issue_number || '',
      title: displayText(iss.title),
      periodSelect: !period ? '' : (isPreset ? period : 'Custom'),
      periodCustom: !period || isPreset ? '' : period,
      year: iss.year || iss.volume_year || '',
      publish_date: iss.publish_date ? String(iss.publish_date).slice(0, 10) : '',
      is_published: Number(iss.is_published) ? 1 : 0,
      sort_order: Number(iss.sort_order || 0),
    });
    setIssueModal(true);
  };

  const saveIssue = async (e) => {
    e.preventDefault();
    if (!issueForm.volume_id) return toast.error('Please select a volume.');
    if (!String(issueForm.issue_number).trim()) return toast.error('Issue number is required.');
    setSaving(true);
    try {
      const period = issueForm.periodSelect === 'Custom' ? issueForm.periodCustom.trim() : issueForm.periodSelect;
      const payload = {
        volume_id: Number(issueForm.volume_id),
        issue_number: String(issueForm.issue_number).trim(),
        title: displayText(issueForm.title) || null,
        period: period || '',
        year: issueForm.year === '' ? null : Number(issueForm.year),
        publish_date: issueForm.publish_date || '',
        is_published: Number(issueForm.is_published) ? 1 : 0,
        sort_order: Number(issueForm.sort_order) || 0,
      };
      const oldVolumeId = editingIssue ? editingIssue.volume_id : payload.volume_id;
      if (editingIssue) {
        await api.put(`/admin/journals/${journalId}/volumes/${oldVolumeId}/issues/${editingIssue.id}`, payload);
      } else {
        await api.post(`/admin/journals/${journalId}/volumes/${payload.volume_id}/issues`, payload);
      }
      toast.success('Issue saved.');
      setIssueModal(false);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save issue.');
    } finally {
      setSaving(false);
    }
  };

  const toggleIssuePublish = async (iss) => {
    try {
      const next = Number(iss.is_published) ? 0 : 1;
      await api.put(`/admin/journals/${journalId}/volumes/${iss.volume_id}/issues/${iss.id}`, { is_published: next });
      toast.success(next ? 'Issue published.' : 'Issue unpublished (hidden from public website).');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Status update failed.');
    }
  };

  const deleteIssue = async (iss) => {
    const confirmed = window.confirm(
      `Delete ${issueLabel(iss)} from Volume ${iss.volume_number}?\n\nArticles inside this issue will NOT be deleted; they will only be unlinked from this issue. This cannot be undone.`
    );
    if (!confirmed) return;
    try {
      await api.delete(`/admin/journals/${journalId}/volumes/${iss.volume_id}/issues/${iss.id}`);
      toast.success('Issue deleted. Articles were preserved.');
      if (String(issueFilter) === String(iss.id)) switchTab('articles', { volumeId: iss.volume_id });
      else await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed.');
    }
  };

  /* ---------- Article actions ---------- */
  const openNewArticle = (presetIssueId, presetVolumeId) => {
    let iid = presetIssueId || issueFilter || '';
    let vid = presetVolumeId || '';
    if (iid) {
      const iss = issueById(iid);
      if (iss) vid = String(iss.volume_id);
    }
    if (!vid && volumeFilter) vid = volumeFilter;
    if (!vid && volumes[0]) vid = String(volumes[0].id);
    const scopedArticles = iid
      ? articles.filter((a) => String(a.issue_id) === String(iid))
      : articles.filter((a) => String(a.volume_id) === String(vid));
    setEditingArticle(null);
    setArticleForm(emptyArticleForm(vid, iid, nextSortOrder(scopedArticles)));
    setAuthors([{ name: '', affiliation: '', email: '', is_corresponding: false }]);
    setPdfFile(null);
    setRemovePdf(false);
    setWordFile(null);
    setRemoveWord(false);
    setArticleModal(true);
  };

  const openEditArticle = (a) => {
    setEditingArticle(a);
    const { start_page, end_page } = splitPages(a.pages);
    const base = emptyArticleForm(a.volume_id, a.issue_id, a.sort_order ?? 0);
    setArticleForm({
      ...base,
      article_type: a.article_type || 'Research Article',
      title: a.title || '',
      volume_id: a.volume_id ? String(a.volume_id) : '',
      issue_id: a.issue_id ? String(a.issue_id) : '',
      start_page,
      end_page,
      doi: a.doi || '',
      doi_url: a.doi_url || (a.doi ? `https://doi.org/${String(a.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}` : ''),
      received_date: a.received_date ? String(a.received_date).slice(0, 10) : '',
      revised_date: a.revised_date ? String(a.revised_date).slice(0, 10) : '',
      accepted_date: a.accepted_date ? String(a.accepted_date).slice(0, 10) : '',
      published_date: a.published_date ? String(a.published_date).slice(0, 10) : '',
      abstract: a.abstract || '',
      keywords: a.keywords || '',
      content: a.content || '',
      status: a.status || 'draft',
      allow_export: Number(a.allow_export) ? 1 : 0,
      sort_order: Number(a.sort_order || 0),
      pdf_path: a.pdf_path || '',
      word_path: a.word_path || '',
    });
    setAuthors(
      a.authors?.length
        ? a.authors.map((x) => ({ name: x.name || '', affiliation: x.affiliation || '', email: x.email || '', is_corresponding: Boolean(Number(x.is_corresponding)) }))
        : [{ name: '', affiliation: '', email: '', is_corresponding: false }]
    );
    setPdfFile(null);
    setRemovePdf(false);
    setWordFile(null);
    setRemoveWord(false);
    setArticleModal(true);
  };

  const handleArticleField = (key, value) => {
    setArticleForm((f) => {
      const next = { ...f, [key]: value };
      if (key === 'issue_id') {
        const iss = value ? issueById(value) : null;
        if (iss) next.volume_id = String(iss.volume_id);
      }
      if (key === 'volume_id') {
        const currentIssue = f.issue_id ? issueById(f.issue_id) : null;
        if (currentIssue && String(currentIssue.volume_id) !== String(value)) next.issue_id = '';
      }
      if (key === 'doi') {
        const clean = String(value).trim().replace(/^(?:https?:\/\/)?(?:dx\.)?doi\.org\//i, '');
        const suggested = clean ? `https://doi.org/${clean}` : '';
        if (!f.doi_url || /^https:\/\/doi\.org\//i.test(f.doi_url)) next.doi_url = suggested;
      }
      return next;
    });
  };

  const saveArticle = async (e) => {
    e.preventDefault();
    if (!articleForm.title.trim()) return toast.error('Article title is required.');
    const cleanAuthors = authors
      .map((a) => ({ name: a.name.trim(), affiliation: (a.affiliation || '').trim(), email: (a.email || '').trim(), is_corresponding: !!a.is_corresponding }))
      .filter((a) => a.name);
    if (!cleanAuthors.length) return toast.error('Please enter at least one author name.');

    let vid = articleForm.volume_id;
    if (articleForm.issue_id) {
      const iss = issueById(articleForm.issue_id);
      if (iss) vid = String(iss.volume_id);
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('journal_id', String(journalId));
      fd.append('volume_id', vid ? String(vid) : '');
      fd.append('issue_id', articleForm.issue_id ? String(articleForm.issue_id) : '');
      fd.append('article_type', articleForm.article_type);
      fd.append('title', articleForm.title.trim());
      fd.append('start_page', articleForm.start_page || '');
      fd.append('end_page', articleForm.end_page || '');
      fd.append('doi', articleForm.doi || '');
      fd.append('doi_url', articleForm.doi_url || '');
      fd.append('received_date', articleForm.received_date || '');
      fd.append('revised_date', articleForm.revised_date || '');
      fd.append('accepted_date', articleForm.accepted_date || '');
      fd.append('published_date', articleForm.published_date || '');
      fd.append('abstract', articleForm.abstract || '');
      fd.append('keywords', articleForm.keywords || '');
      fd.append('content', articleForm.content || '');
      fd.append('status', articleForm.status);
      fd.append('allow_export', Number(articleForm.allow_export) ? '1' : '0');
      fd.append('sort_order', String(Number(articleForm.sort_order) || 0));
      fd.append('authors', JSON.stringify(cleanAuthors));
      if (pdfFile) fd.append('pdf_file', pdfFile);
      else if (removePdf) fd.append('remove_pdf', '1');
      if (wordFile) fd.append('word_file', wordFile);
      else if (removeWord) fd.append('remove_word', '1');

      if (editingArticle) {
        await api.put(`/admin/articles/${editingArticle.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/admin/articles', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      toast.success('Article saved.');
      setArticleModal(false);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  const toggleArticlePublish = async (a) => {
    try {
      const next = a.status === 'published' ? 'draft' : 'published';
      await api.put(`/admin/articles/${a.id}`, { status: next });
      toast.success(next === 'published' ? 'Article published.' : 'Article unpublished (set to Draft).');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Status update failed.');
    }
  };

  const deleteArticle = async (a) => {
    const confirmed = window.confirm(`Delete article "${a.title}"?\n\nThis permanently deletes the article record. Submission records are not affected. This cannot be undone.`);
    if (!confirmed) return;
    try {
      await api.delete(`/admin/articles/${a.id}`);
      toast.success('Article deleted.');
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed.');
    }
  };

  const openPreview = async (a) => {
    setPreviewArticle(a);
    try {
      const res = await api.get(`/admin/articles/${a.id}`);
      if (res.data?.article) setPreviewArticle(res.data.article);
    } catch {
      // keep row data fallback
    }
  };

  const openPdfModal = (a) => {
    setPdfModalArticle(a);
    setPdfModalFile(null);
    setPdfModalWordFile(null);
    setPdfModalAllowExport(Boolean(Number(a.allow_export)));
    setPdfModalRemove(false);
    setPdfModalRemoveWord(false);
  };

  const savePdfModal = async (e) => {
    e.preventDefault();
    if (!pdfModalArticle) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('allow_export', pdfModalAllowExport ? '1' : '0');
      if (pdfModalFile) fd.append('pdf_file', pdfModalFile);
      else if (pdfModalRemove) fd.append('remove_pdf', '1');
      if (pdfModalWordFile) fd.append('word_file', pdfModalWordFile);
      else if (pdfModalRemoveWord) fd.append('remove_word', '1');
      await api.put(`/admin/articles/${pdfModalArticle.id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Article files saved.');
      setPdfModalArticle(null);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update article files.');
    } finally {
      setSaving(false);
    }
  };

  const openDoiModal = (a) => {
    setDoiModalArticle(a);
    setDoiForm({
      doi: a.doi || '',
      doi_url: a.doi_url || (a.doi ? resolveDoiUrl(a) : ''),
    });
  };

  const saveDoiModal = async (e) => {
    e.preventDefault();
    if (!doiModalArticle) return;
    setSaving(true);
    try {
      await api.put(`/admin/articles/${doiModalArticle.id}`, {
        doi: doiForm.doi,
        doi_url: doiForm.doi_url,
      });
      toast.success('DOI updated.');
      setDoiModalArticle(null);
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update DOI.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------- Reordering ---------- */
  const reorderList = async (type, index, direction) => {
    const list = type === 'volumes' ? filteredVolumes : type === 'issues' ? filteredIssues : filteredArticles;
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    try {
      if (type === 'volumes') {
        await api.put(`/admin/journals/${journalId}/volumes/reorder`, {
          items: next.map((x, i) => ({ id: x.id, sort_order: i + 1 })),
        });
      } else if (type === 'issues') {
        await api.put(`/admin/journals/${journalId}/issues/reorder`, {
          items: next.map((x, i) => ({ id: x.id, sort_order: i + 1 })),
        });
      } else {
        await api.put('/admin/articles/reorder', {
          items: next.map((x, i) => ({ id: x.id, sort_order: i + 1 })),
        });
      }
      await loadData();
      toast.success('Display order updated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Reorder failed.');
    }
  };

  const publicArchivesUrl = currentJournal ? `/journals/${currentJournal.slug}/page/archives` : '/journals/ijctm/page/archives';

  if (loading) return <div className="p-8 text-gray-500">Loading archive management...</div>;

  if (!journals.length) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-gray-900">Archives Management</h1>
        <div className="admin-card p-8 text-center text-gray-500">No journal found. Please create a journal first from Journal Management.</div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Archives Management</h1>
          <p className="text-gray-500 mt-1">Manage your journal archive structure: Volumes → Issues → Articles.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <a href={publicArchivesUrl} target="_blank" rel="noreferrer" className="btn-outline inline-flex items-center gap-2 text-sm">
            <ExternalLink size={15} /> View Public Archives
          </a>
          <select className="admin-input !w-auto min-w-[240px]" value={journalId} onChange={(e) => changeJournal(e.target.value)} title="Journal">
            {journals.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
          </select>
        </div>
      </div>

      {/* Three-section step navigation: Volumes -> Issues -> Articles */}
      <div className="admin-card p-2 flex flex-wrap items-center gap-1">
        {[
          { key: 'volumes', label: 'Volumes', icon: Layers, count: volumes.length },
          { key: 'issues', label: 'Issues', icon: BookOpen, count: activeTab === 'issues' && volumeFilter ? filteredIssues.length : issues.length },
          { key: 'articles', label: 'Articles', icon: FileText, count: activeTab === 'articles' && (volumeFilter || issueFilter) ? filteredArticles.length : articles.length },
        ].map((step, idx) => {
          const Icon = step.icon;
          const isActive = activeTab === step.key;
          return (
            <div key={step.key} className="flex items-center">
              {idx > 0 && <ChevronRight size={18} className="text-gray-400 mx-1 hidden sm:block" />}
              <button
                type="button"
                onClick={() => switchTab(step.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  isActive ? 'bg-brand-800 text-white shadow-sm' : 'text-gray-700 hover:bg-brand-50 hover:text-brand-800'
                }`}
              >
                <Icon size={16} />
                {step.label}
                <span className={`ml-1 px-2 py-0.5 text-xs rounded-full ${isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                  {step.count}
                </span>
              </button>
            </div>
          );
        })}
        {dataLoading && <span className="ml-auto pr-3 text-xs text-gray-500">Refreshing...</span>}
      </div>

      {/* Breadcrumb trail */}
      <nav className="flex flex-wrap items-center gap-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg px-4 py-2.5">
        <button type="button" onClick={() => switchTab('volumes')} className={`font-medium ${activeTab === 'volumes' ? 'text-brand-800 font-semibold' : 'text-brand-700 hover:underline'}`}>
          Volumes
        </button>
        {(activeTab === 'issues' || activeTab === 'articles') && activeVolume && (
          <>
            <ChevronRight size={14} className="text-gray-400" />
            <button type="button" onClick={() => switchTab('issues', { volumeId: activeVolume.id })} className={`font-medium ${activeTab === 'issues' ? 'text-brand-800 font-semibold' : 'text-brand-700 hover:underline'}`}>
              {volumeLabel(activeVolume)}
            </button>
          </>
        )}
        {activeTab === 'articles' && activeIssue && (
          <>
            <ChevronRight size={14} className="text-gray-400" />
            <span className="text-gray-900 font-semibold">{issueLabel(activeIssue)}</span>
          </>
        )}
        <span className="ml-auto text-xs text-gray-500">Journal: <span className="font-medium text-gray-700">{journalFullName}</span></span>
      </nav>

      {/* ==================== VOLUMES ==================== */}
      {activeTab === 'volumes' && (
        <div className="space-y-4">
          <div className="admin-card p-4 flex flex-wrap items-center gap-3 justify-between">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="admin-input !pl-9" placeholder="Search volume number, title or year..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <select className="admin-input !w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={openNewVolume}>
              <Plus size={16} /> Add New Volume
            </button>
          </div>

          <div className="admin-card overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr>
                  <th className="th">Volume Title</th>
                  <th className="th">Publication Year</th>
                  <th className="th">Display Order</th>
                  <th className="th">Status</th>
                  <th className="th">Created Date</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVolumes.map((v, idx) => (
                  <tr key={v.id} className="hover:bg-gray-50/70">
                    <td className="td">
                      <div className="font-semibold text-gray-900">{volumeLabel(v)}</div>
                      {v.title && <div className="text-xs text-gray-600 mt-0.5">{v.title}</div>}
                      <div className="text-xs text-gray-500 mt-1">
                        {Number(v.issue_count ?? issues.filter((i) => Number(i.volume_id) === Number(v.id)).length) || 0} issue(s) · Volume No. {v.volume_number}
                      </div>
                    </td>
                    <td className="td text-gray-700">{v.year || '-'}</td>
                    <td className="td">
                      <div className="flex items-center gap-1">
                        <span className="w-7 text-center text-sm font-medium text-gray-700">{v.sort_order ?? 0}</span>
                        <button type="button" onClick={() => reorderList('volumes', idx, -1)} disabled={idx === 0} className="p-1 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-35" title="Move up"><ArrowUp size={13} /></button>
                        <button type="button" onClick={() => reorderList('volumes', idx, 1)} disabled={idx === filteredVolumes.length - 1} className="p-1 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-35" title="Move down"><ArrowDown size={13} /></button>
                      </div>
                    </td>
                    <td className="td"><StatusBadge published={v.is_published} /></td>
                    <td className="td text-sm text-gray-600 whitespace-nowrap">{formatArchiveDate(v.created_at)}</td>
                    <td className="td">
                      <div className="flex flex-wrap gap-1.5 max-w-[320px]">
                        <button type="button" className={btnNavy} onClick={() => switchTab('issues', { volumeId: v.id })}>
                          <BookOpen size={12} /> View Issues
                        </button>
                        <button type="button" className={btnNeutral} onClick={() => openNewIssue(v.id)}>
                          <Plus size={12} /> Add Issue
                        </button>
                        <button type="button" className={btnToggle} onClick={() => toggleVolumePublish(v)}>
                          {Number(v.is_published) ? 'Unpublish' : 'Publish'}
                        </button>
                        <button type="button" className={btnNeutral} onClick={() => openEditVolume(v)}>
                          <Edit size={12} /> Edit
                        </button>
                        <button type="button" className={btnDanger} onClick={() => deleteVolume(v)}>
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredVolumes.length === 0 && (
                  <tr><td className="td text-center text-gray-500 py-10" colSpan={6}>No volumes found. Click &quot;Add New Volume&quot; to create your first volume.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ISSUES ==================== */}
      {activeTab === 'issues' && (
        <div className="space-y-4">
          {activeVolume && (
            <div className="admin-card p-4 bg-brand-50/50 border-brand-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide font-semibold text-brand-700">Inside Volume</p>
                <h2 className="text-lg font-bold text-brand-900 mt-0.5">{volumeLabel(activeVolume)}</h2>
                {activeVolume.title && <p className="text-xs text-gray-600">{activeVolume.title}</p>}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button type="button" className="btn-primary inline-flex items-center gap-2 text-sm" onClick={() => openNewIssue(activeVolume.id)}>
                  <Plus size={15} /> Add New Issue
                </button>
                <button type="button" className="btn-secondary text-sm" onClick={() => switchTab('issues')}>All Volumes&apos; Issues</button>
              </div>
            </div>
          )}

          <div className="admin-card p-4 flex flex-wrap items-center gap-3 justify-between">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="admin-input !pl-9" placeholder="Search issue number, title or period..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {!activeVolume && (
                <select
                  className="admin-input !w-auto min-w-[180px]"
                  value={volumeFilter}
                  onChange={(e) => updateParams({ volume: e.target.value || null })}
                >
                  <option value="">All Volumes</option>
                  {volumes.map((v) => <option key={v.id} value={v.id}>{volumeLabel(v)}</option>)}
                </select>
              )}
              <select className="admin-input !w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => openNewIssue()}>
              <Plus size={16} /> Add New Issue
            </button>
          </div>

          <div className="admin-card overflow-x-auto">
            <table className="w-full min-w-[1050px]">
              <thead>
                <tr>
                  <th className="th">Issue Title</th>
                  <th className="th">Volume</th>
                  <th className="th">Publication Year</th>
                  <th className="th">Display Order</th>
                  <th className="th">Status</th>
                  <th className="th">Created Date</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIssues.map((iss, idx) => {
                  const vol = volumeById(iss.volume_id);
                  return (
                    <tr key={iss.id} className="hover:bg-gray-50/70">
                      <td className="td">
                        <div className="font-semibold text-gray-900">{issueLabel(iss)}</div>
                        {displayText(iss.title) && <div className="text-xs text-gray-600 mt-0.5">{displayText(iss.title)}</div>}
                        {iss.publish_date && <div className="text-xs text-gray-500 mt-0.5">Published: {formatArchiveDate(iss.publish_date)}</div>}
                      </td>
                      <td className="td text-sm text-gray-700">
                        {vol ? volumeLabel(vol) : `Volume ${iss.volume_number || '-'}`}
                      </td>
                      <td className="td text-gray-700">{iss.year || iss.volume_year || (vol?.year ?? '-')}</td>
                      <td className="td">
                        <div className="flex items-center gap-1">
                          <span className="w-7 text-center text-sm font-medium text-gray-700">{iss.sort_order ?? 0}</span>
                          <button type="button" onClick={() => reorderList('issues', idx, -1)} disabled={idx === 0} className="p-1 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-35" title="Move up"><ArrowUp size={13} /></button>
                          <button type="button" onClick={() => reorderList('issues', idx, 1)} disabled={idx === filteredIssues.length - 1} className="p-1 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-35" title="Move down"><ArrowDown size={13} /></button>
                        </div>
                      </td>
                      <td className="td"><StatusBadge published={iss.is_published} /></td>
                      <td className="td text-sm text-gray-600 whitespace-nowrap">{formatArchiveDate(iss.created_at)}</td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5 max-w-[320px]">
                          <button type="button" className={btnNavy} onClick={() => switchTab('articles', { volumeId: iss.volume_id, issueId: iss.id })}>
                            <FileText size={12} /> Manage Articles
                          </button>
                          <button type="button" className={btnToggle} onClick={() => toggleIssuePublish(iss)}>
                            {Number(iss.is_published) ? 'Unpublish' : 'Publish'}
                          </button>
                          <button type="button" className={btnNeutral} onClick={() => openEditIssue(iss)}>
                            <Edit size={12} /> Edit
                          </button>
                          <button type="button" className={btnDanger} onClick={() => deleteIssue(iss)}>
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredIssues.length === 0 && (
                  <tr><td className="td text-center text-gray-500 py-10" colSpan={7}>No issues found for the selected filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ARTICLES ==================== */}
      {activeTab === 'articles' && (
        <div className="space-y-4">
          {(activeIssue || activeVolume) && (
            <div className="admin-card p-4 bg-brand-50/50 border-brand-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide font-semibold text-brand-700">
                  {activeIssue ? 'Articles in Issue' : 'Articles in Volume'}
                </p>
                <h2 className="text-lg font-bold text-brand-900 mt-0.5">
                  {activeIssue ? `${issueLabel(activeIssue)} — ${activeVolume ? volumeLabel(activeVolume) : ''}` : volumeLabel(activeVolume)}
                </h2>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button type="button" className="btn-primary inline-flex items-center gap-2 text-sm" onClick={() => openNewArticle(activeIssue?.id, activeVolume?.id)}>
                  <Plus size={15} /> Add Published Article
                </button>
                <button type="button" className="btn-secondary text-sm" onClick={() => switchTab('articles')}>All Articles</button>
              </div>
            </div>
          )}

          <div className="admin-card p-4 flex flex-wrap items-center gap-3 justify-between">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input className="admin-input !pl-9" placeholder="Search title, author, DOI or keyword..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {!activeIssue && (
                <>
                  <select
                    className="admin-input !w-auto min-w-[160px]"
                    value={volumeFilter}
                    onChange={(e) => updateParams({ volume: e.target.value || null, issue: null })}
                  >
                    <option value="">All Volumes</option>
                    {volumes.map((v) => <option key={v.id} value={v.id}>{volumeLabel(v)}</option>)}
                  </select>
                  <select
                    className="admin-input !w-auto min-w-[190px]"
                    value={issueFilter}
                    onChange={(e) => updateParams({ issue: e.target.value || null })}
                  >
                    <option value="">All Issues</option>
                    {issues
                      .filter((i) => !volumeFilter || String(i.volume_id) === String(volumeFilter))
                      .map((i) => <option key={i.id} value={i.id}>{issueLabel(i)}{!volumeFilter && volumeById(i.volume_id) ? ` (Vol ${volumeById(i.volume_id).volume_number})` : ''}</option>)}
                  </select>
                </>
              )}
              <select className="admin-input !w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => openNewArticle()}>
              <Plus size={16} /> Add Published Article
            </button>
          </div>

          <div className="admin-card overflow-x-auto">
            <table className="w-full min-w-[1150px]">
              <thead>
                <tr>
                  <th className="th">Article Title</th>
                  <th className="th">Volume / Issue</th>
                  <th className="th">Publication Year</th>
                  <th className="th">Display Order</th>
                  <th className="th">Status</th>
                  <th className="th">Created Date</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredArticles.map((a, idx) => {
                  const vol = volumeById(a.volume_id);
                  const iss = issueById(a.issue_id);
                  return (
                    <tr key={a.id} className="hover:bg-gray-50/70 align-top">
                      <td className="td max-w-xs">
                        <div className="font-semibold text-gray-900 line-clamp-2">{a.title}</div>
                        <div className="text-xs text-brand-700 mt-1 font-medium">{a.article_type || 'Research Article'}</div>
                        {a.authors?.length > 0 && (
                          <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">{a.authors.map((x) => x.name).join(', ')}</div>
                        )}
                        {a.doi && <div className="text-xs text-gray-500 mt-0.5 break-all">DOI: {a.doi}</div>}
                      </td>
                      <td className="td text-xs text-gray-700 whitespace-nowrap">
                        <div>{vol ? volumeLabel(vol) : (a.volume_number ? `Volume ${a.volume_number}` : '-')}</div>
                        <div className="text-gray-500 mt-0.5">{iss ? issueLabel(iss) : (a.issue_number ? `Issue ${a.issue_number}` : 'No Issue')}</div>
                        <div className="mt-1 flex flex-col gap-0.5">
                          {a.pdf_path
                            ? <a href={assetUrl(a.pdf_path)} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline font-medium">PDF attached</a>
                            : <span className="text-gray-400">No PDF</span>}
                          {a.word_path
                            ? <a href={assetUrl(a.word_path)} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline font-medium">Word attached</a>
                            : <span className="text-gray-400">No Word</span>}
                        </div>
                      </td>
                      <td className="td text-gray-700">
                        {a.publication_year || a.issue_year || a.volume_year || (a.published_date ? String(a.published_date).slice(0, 4) : '-')}
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-1">
                          <span className="w-7 text-center text-sm font-medium text-gray-700">{a.sort_order ?? 0}</span>
                          <button type="button" onClick={() => reorderList('articles', idx, -1)} disabled={idx === 0} className="p-1 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-35" title="Move up"><ArrowUp size={13} /></button>
                          <button type="button" onClick={() => reorderList('articles', idx, 1)} disabled={idx === filteredArticles.length - 1} className="p-1 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-35" title="Move down"><ArrowDown size={13} /></button>
                        </div>
                      </td>
                      <td className="td"><StatusBadge status={a.status} /></td>
                      <td className="td text-sm text-gray-600 whitespace-nowrap">{formatArchiveDate(a.created_at)}</td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5 max-w-[330px]">
                          <button type="button" className={btnNavy} onClick={() => openPreview(a)}>
                            <Eye size={12} /> View
                          </button>
                          <button type="button" className={btnNeutral} onClick={() => openEditArticle(a)}>
                            <Edit size={12} /> Edit
                          </button>
                          <button type="button" className={btnToggle} onClick={() => toggleArticlePublish(a)}>
                            {a.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button type="button" className={btnNeutral} onClick={() => openPdfModal(a)} title="Upload / Replace Files">
                            <Upload size={12} /> Files
                          </button>
                          <button type="button" className={btnNeutral} onClick={() => openDoiModal(a)} title="Manage DOI">
                            <Link2 size={12} /> DOI
                          </button>
                          <button type="button" className={btnDanger} onClick={() => deleteArticle(a)}>
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredArticles.length === 0 && (
                  <tr><td className="td text-center text-gray-500 py-10" colSpan={7}>No articles found for the selected filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== VOLUME MODAL ==================== */}
      <Modal open={volumeModal} title={editingVolume ? 'Edit Volume' : 'Add New Volume'} onClose={() => setVolumeModal(false)} maxWidth="max-w-xl">
        <form onSubmit={saveVolume} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">Volume Number *</label>
              <input className="admin-input" value={volumeForm.volume_number} onChange={(e) => setVolumeForm((f) => ({ ...f, volume_number: e.target.value }))} placeholder="1" required />
            </div>
            <div>
              <label className="admin-label">Publication Year</label>
              <input type="number" min="1900" max="2200" className="admin-input" value={volumeForm.year} onChange={(e) => setVolumeForm((f) => ({ ...f, year: e.target.value }))} placeholder="2026" />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Volume Title (optional)</label>
              <input className="admin-input" value={volumeForm.title} onChange={(e) => setVolumeForm((f) => ({ ...f, title: e.target.value }))} placeholder="Optional volume title" />
            </div>
            <div>
              <label className="admin-label">Publication Status</label>
              <select className="admin-input" value={volumeForm.is_published} onChange={(e) => setVolumeForm((f) => ({ ...f, is_published: Number(e.target.value) }))}>
                <option value={0}>Draft</option>
                <option value={1}>Published</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Display Order</label>
              <input type="number" className="admin-input" value={volumeForm.sort_order} onChange={(e) => setVolumeForm((f) => ({ ...f, sort_order: e.target.value }))} />
            </div>
          </div>
          <p className="text-xs text-gray-500">Only Published volumes appear on the public Archives page.</p>
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <button type="button" className="btn-secondary" onClick={() => setVolumeModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Volume'}</button>
          </div>
        </form>
      </Modal>

      {/* ==================== ISSUE MODAL ==================== */}
      <Modal open={issueModal} title={editingIssue ? 'Edit Issue' : 'Add New Issue'} onClose={() => setIssueModal(false)} maxWidth="max-w-2xl">
        <form onSubmit={saveIssue} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="admin-label">Select Volume *</label>
              <select
                className="admin-input"
                value={issueForm.volume_id}
                onChange={(e) => {
                  const vid = e.target.value;
                  const vol = volumeById(vid);
                  setIssueForm((f) => ({ ...f, volume_id: vid, year: vol?.year || f.year }));
                }}
                required
              >
                <option value="">Select volume</option>
                {volumes.map((v) => <option key={v.id} value={v.id}>{volumeLabel(v)}</option>)}
              </select>
            </div>
            <div>
              <label className="admin-label">Issue Number *</label>
              <input className="admin-input" value={issueForm.issue_number} onChange={(e) => setIssueForm((f) => ({ ...f, issue_number: e.target.value }))} placeholder="1" required />
            </div>
            <div>
              <label className="admin-label">Issue Title (optional)</label>
              <input className="admin-input" value={issueForm.title} onChange={(e) => setIssueForm((f) => ({ ...f, title: e.target.value }))} placeholder="Optional issue title" />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Issue Period</label>
              <select className="admin-input" value={issueForm.periodSelect} onChange={(e) => setIssueForm((f) => ({ ...f, periodSelect: e.target.value }))}>
                <option value="">Select period (optional)</option>
                <option value="January–June">January–June</option>
                <option value="July–December">July–December</option>
                <option value="Custom">Custom</option>
              </select>
              {issueForm.periodSelect === 'Custom' && (
                <input
                  className="admin-input mt-2"
                  value={issueForm.periodCustom}
                  onChange={(e) => setIssueForm((f) => ({ ...f, periodCustom: e.target.value }))}
                  placeholder="Enter custom period, e.g. January–March"
                />
              )}
            </div>
            <div>
              <label className="admin-label">Publication Year</label>
              <input type="number" min="1900" max="2200" className="admin-input" value={issueForm.year} onChange={(e) => setIssueForm((f) => ({ ...f, year: e.target.value }))} placeholder="2026" />
            </div>
            <div>
              <label className="admin-label">Publication Date</label>
              <input type="date" className="admin-input" value={issueForm.publish_date} onChange={(e) => setIssueForm((f) => ({ ...f, publish_date: e.target.value }))} />
            </div>
            <div>
              <label className="admin-label">Publication Status</label>
              <select className="admin-input" value={issueForm.is_published} onChange={(e) => setIssueForm((f) => ({ ...f, is_published: Number(e.target.value) }))}>
                <option value={0}>Draft</option>
                <option value={1}>Published</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Display Order</label>
              <input type="number" className="admin-input" value={issueForm.sort_order} onChange={(e) => setIssueForm((f) => ({ ...f, sort_order: e.target.value }))} />
            </div>
          </div>
          <p className="text-xs text-gray-500">Only Published issues appear on the public Archives page.</p>
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <button type="button" className="btn-secondary" onClick={() => setIssueModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Issue'}</button>
          </div>
        </form>
      </Modal>

      {/* ==================== ARTICLE MODAL ==================== */}
      <Modal open={articleModal} title={editingArticle ? 'Edit Article' : 'Add Published Article'} onClose={() => setArticleModal(false)} maxWidth="max-w-5xl">
        <form onSubmit={saveArticle} className="space-y-6">
          {/* Basic Information */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-800 border-b border-brand-100 pb-2">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="admin-label">Article Title *</label>
                <input className="admin-input" value={articleForm.title} onChange={(e) => handleArticleField('title', e.target.value)} required placeholder="Enter full article title" />
              </div>
              <div>
                <label className="admin-label">Article Type</label>
                <select className="admin-input" value={articleForm.article_type} onChange={(e) => handleArticleField('article_type', e.target.value)}>
                  {ARTICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  {articleForm.article_type && !ARTICLE_TYPES.includes(articleForm.article_type) && (
                    <option value={articleForm.article_type}>{articleForm.article_type}</option>
                  )}
                </select>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50/60 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <label className="admin-label !mb-0">Author Names &amp; Corresponding Author *</label>
                <button
                  type="button"
                  onClick={() => setAuthors((prev) => [...prev, { name: '', affiliation: '', email: '', is_corresponding: prev.length === 0 }])}
                  className="text-sm text-brand-700 font-semibold hover:underline"
                >
                  + Add Author
                </button>
              </div>
              {authors.map((author, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-white border border-gray-200 rounded-lg p-3">
                  <div className="md:col-span-3">
                    <input className="admin-input" placeholder={`Author ${idx + 1} Name *`} value={author.name} onChange={(e) => setAuthors((prev) => prev.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a)))} />
                  </div>
                  <div className="md:col-span-4">
                    <input className="admin-input" placeholder="Affiliation (optional)" value={author.affiliation} onChange={(e) => setAuthors((prev) => prev.map((a, i) => (i === idx ? { ...a, affiliation: e.target.value } : a)))} />
                  </div>
                  <div className="md:col-span-3">
                    <input type="email" className="admin-input" placeholder="Email (optional)" value={author.email} onChange={(e) => setAuthors((prev) => prev.map((a, i) => (i === idx ? { ...a, email: e.target.value } : a)))} />
                  </div>
                  <div className="md:col-span-2 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 cursor-pointer whitespace-nowrap" title="Mark as Corresponding Author">
                      <input
                        type="radio"
                        name="corresponding_author_radio"
                        checked={Boolean(author.is_corresponding)}
                        onChange={() => setAuthors((prev) => prev.map((a, i) => ({ ...a, is_corresponding: i === idx })))}
                      />
                      Corresponding
                    </label>
                    {authors.length > 1 && (
                      <button type="button" onClick={() => setAuthors((prev) => prev.filter((_, i) => i !== idx))} className="text-red-600 hover:text-red-700 p-1" title="Remove author">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Publication Information */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-800 border-b border-brand-100 pb-2">Publication Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="admin-label">Journal Name</label>
                <input className="admin-input bg-gray-50 text-gray-700" value={journalFullName} readOnly />
              </div>
              <div>
                <label className="admin-label">Volume Number</label>
                <select className="admin-input" value={articleForm.volume_id} onChange={(e) => handleArticleField('volume_id', e.target.value)}>
                  <option value="">Select volume</option>
                  {volumes.map((v) => <option key={v.id} value={v.id}>Volume {v.volume_number}{v.year ? ` (${v.year})` : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="admin-label">Issue Number</label>
                <select className="admin-input" value={articleForm.issue_id} onChange={(e) => handleArticleField('issue_id', e.target.value)}>
                  <option value="">Select issue</option>
                  {issues
                    .filter((i) => !articleForm.volume_id || String(i.volume_id) === String(articleForm.volume_id))
                    .map((i) => <option key={i.id} value={i.id}>Issue {i.issue_number}{i.period ? ` (${i.period})` : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="admin-label">Starting Page</label>
                <input className="admin-input" value={articleForm.start_page} onChange={(e) => handleArticleField('start_page', e.target.value)} placeholder="1" />
              </div>
              <div>
                <label className="admin-label">Ending Page</label>
                <input className="admin-input" value={articleForm.end_page} onChange={(e) => handleArticleField('end_page', e.target.value)} placeholder="12" />
              </div>
              <div>
                <label className="admin-label">DOI Number</label>
                <input className="admin-input" value={articleForm.doi} onChange={(e) => handleArticleField('doi', e.target.value)} placeholder="10.xxxx/ijctm.2026.001" />
              </div>
              <div>
                <label className="admin-label">DOI URL</label>
                <input className="admin-input" value={articleForm.doi_url} onChange={(e) => handleArticleField('doi_url', e.target.value)} placeholder="https://doi.org/10.xxxx/..." />
              </div>
            </div>
          </section>

          {/* Editorial Dates */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-800 border-b border-brand-100 pb-2">Editorial Dates</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="admin-label">Received Date</label>
                <input type="date" className="admin-input" value={articleForm.received_date} onChange={(e) => handleArticleField('received_date', e.target.value)} />
              </div>
              <div>
                <label className="admin-label">Revised Date (optional)</label>
                <input type="date" className="admin-input" value={articleForm.revised_date} onChange={(e) => handleArticleField('revised_date', e.target.value)} />
              </div>
              <div>
                <label className="admin-label">Accepted Date</label>
                <input type="date" className="admin-input" value={articleForm.accepted_date} onChange={(e) => handleArticleField('accepted_date', e.target.value)} />
              </div>
              <div>
                <label className="admin-label">Published Date</label>
                <input type="date" className="admin-input" value={articleForm.published_date} onChange={(e) => handleArticleField('published_date', e.target.value)} />
              </div>
            </div>
          </section>

          {/* Article Content */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-800 border-b border-brand-100 pb-2">Article Content</h3>
            <div>
              <label className="admin-label">Abstract</label>
              <RichTextEditor value={articleForm.abstract} onChange={(v) => handleArticleField('abstract', v)} minHeight={140} />
            </div>
            <div>
              <label className="admin-label">Keywords</label>
              <input className="admin-input" value={articleForm.keywords} onChange={(e) => handleArticleField('keywords', e.target.value)} placeholder="keyword1, keyword2, keyword3" />
            </div>
            <div>
              <label className="admin-label">Full Article Content / Manuscript</label>
              <RichTextEditor value={articleForm.content} onChange={(v) => handleArticleField('content', v)} minHeight={220} />
              <p className="text-xs text-gray-500 mt-1">Optional. Displayed on the article&apos;s full-text page when entered.</p>
            </div>
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50/60 space-y-4">
              <div>
                <label className="admin-label">Upload Article PDF</label>
                {articleForm.pdf_path && !pdfFile && !removePdf && (
                  <p className="text-sm mb-2 flex flex-wrap items-center gap-3">
                    <span className="text-gray-600">Current PDF:</span>
                    <a href={assetUrl(articleForm.pdf_path)} target="_blank" rel="noreferrer" className="text-brand-700 underline font-medium">View Current PDF</a>
                    <button type="button" onClick={() => setRemovePdf(true)} className="text-xs text-red-600 font-semibold hover:underline">Remove PDF</button>
                  </p>
                )}
                {removePdf && !pdfFile && (
                  <p className="text-sm mb-2 text-amber-700 flex items-center gap-2">
                    Current PDF will be removed on save.
                    <button type="button" onClick={() => setRemovePdf(false)} className="text-xs font-semibold text-brand-700 underline">Undo</button>
                  </p>
                )}
                <input type="file" accept="application/pdf,.pdf" onChange={(e) => { setPdfFile(e.target.files?.[0] || null); if (e.target.files?.[0]) setRemovePdf(false); }} className="block w-full text-sm" />
                {pdfFile && <p className="text-xs text-green-700 mt-1">Selected: {pdfFile.name} (will replace current PDF on save)</p>}
              </div>
              <div className="pt-4 border-t border-gray-200">
                <label className="admin-label">Upload Article Word Document</label>
                {articleForm.word_path && !wordFile && !removeWord && (
                  <p className="text-sm mb-2 flex flex-wrap items-center gap-3">
                    <span className="text-gray-600">Current Word file:</span>
                    <a href={assetUrl(articleForm.word_path)} target="_blank" rel="noreferrer" className="text-brand-700 underline font-medium">View Current Word Document</a>
                    <button type="button" onClick={() => setRemoveWord(true)} className="text-xs text-red-600 font-semibold hover:underline">Remove Word</button>
                  </p>
                )}
                {removeWord && !wordFile && (
                  <p className="text-sm mb-2 text-amber-700 flex items-center gap-2">
                    Current Word document will be removed on save.
                    <button type="button" onClick={() => setRemoveWord(false)} className="text-xs font-semibold text-brand-700 underline">Undo</button>
                  </p>
                )}
                <input type="file" accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { setWordFile(e.target.files?.[0] || null); if (e.target.files?.[0]) setRemoveWord(false); }} className="block w-full text-sm" />
                {wordFile && <p className="text-xs text-green-700 mt-1">Selected: {wordFile.name} (will replace current Word document on save)</p>}
              </div>
            </div>
          </section>

          {/* Publication Settings */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-brand-800 border-b border-brand-100 pb-2">Publication Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div>
                <label className="admin-label">Article Status</label>
                <select className="admin-input" value={articleForm.status} onChange={(e) => handleArticleField('status', e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  {articleForm.status === 'archived' && <option value="archived">Archived</option>}
                </select>
              </div>
              <div className="pt-6">
                <label className="flex items-center gap-2.5 text-sm font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(Number(articleForm.allow_export))}
                    onChange={(e) => handleArticleField('allow_export', e.target.checked ? 1 : 0)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  Enable PDF Download
                </label>
                <p className="text-xs text-gray-500 mt-1 ml-6">Allows PDF download on the public archive when a PDF is uploaded.</p>
              </div>
              <div>
                <label className="admin-label">Display Order</label>
                <input type="number" className="admin-input" value={articleForm.sort_order} onChange={(e) => handleArticleField('sort_order', e.target.value)} />
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button type="button" className="btn-secondary" onClick={() => setArticleModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editingArticle ? 'Save Changes' : 'Publish Article'}</button>
          </div>
        </form>
      </Modal>

      {/* ==================== PREVIEW MODAL ==================== */}
      <Modal open={Boolean(previewArticle)} title="Preview Article" onClose={() => setPreviewArticle(null)} maxWidth="max-w-4xl">
        {previewArticle && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={previewArticle.status} />
              <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-brand-50 text-brand-800 border border-brand-200 uppercase">{previewArticle.article_type || 'Research Article'}</span>
            </div>
            {previewArticle.status !== 'published' && (
              <p className="text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded px-3 py-2">
                This article is currently {previewArticle.status}. Draft/unpublished articles do not appear on the public website.
              </p>
            )}
            <h3 className="text-xl font-bold text-gray-900 leading-snug">{previewArticle.title}</h3>
            {previewArticle.authors?.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {previewArticle.authors.map((x) => `${x.name}${Number(x.is_corresponding) ? ' *' : ''}`).join(', ')}
                </p>
                {previewArticle.authors.filter((x) => x.affiliation || x.email).map((x, i) => (
                  <p key={i} className="text-xs text-gray-500 mt-0.5">{x.name}: {[x.affiliation, x.email].filter(Boolean).join(' · ')}</p>
                ))}
              </div>
            )}
            <div className="bg-brand-50/50 border border-brand-100 rounded-lg p-4 text-sm text-gray-700 space-y-1">
              <p><span className="font-semibold">Journal:</span> {journalFullName}</p>
              <p>
                <span className="font-semibold">Volume &amp; Issue:</span>{' '}
                {previewArticle.volume_number ? `Volume ${previewArticle.volume_number}${(previewArticle.volume_year || previewArticle.issue_year) ? ` (${previewArticle.volume_year || previewArticle.issue_year})` : ''}` : '-'}
                {previewArticle.issue_number ? `, Issue ${previewArticle.issue_number}${previewArticle.issue_period ? ` (${previewArticle.issue_period})` : ''}` : ''}
              </p>
              {previewArticle.pages && <p><span className="font-semibold">Pages:</span> {previewArticle.pages}</p>}
              {previewArticle.doi && (
                <p>
                  <span className="font-semibold">DOI:</span>{' '}
                  <a href={resolveDoiUrl(previewArticle)} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline break-all">{previewArticle.doi}</a>
                </p>
              )}
              <p className="text-xs text-gray-600 pt-1 flex flex-wrap gap-x-4 gap-y-1">
                {previewArticle.received_date && <span>Received: {formatArchiveDate(previewArticle.received_date)}</span>}
                {previewArticle.revised_date && <span>Revised: {formatArchiveDate(previewArticle.revised_date)}</span>}
                {previewArticle.accepted_date && <span>Accepted: {formatArchiveDate(previewArticle.accepted_date)}</span>}
                {previewArticle.published_date && <span>Published: {formatArchiveDate(previewArticle.published_date)}</span>}
              </p>
            </div>
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Abstract</h4>
              {previewArticle.abstract ? <SafeHtml html={previewArticle.abstract} className="prose-content text-sm text-gray-700" /> : <p className="text-sm text-gray-500">No abstract entered.</p>}
            </div>
            {previewArticle.keywords && <p className="text-xs text-gray-600"><span className="font-semibold">Keywords:</span> {previewArticle.keywords}</p>}
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Full Article Content / Manuscript</h4>
              {previewArticle.content
                ? <SafeHtml html={previewArticle.content} className="prose-content text-sm text-gray-700 border border-gray-200 rounded-lg p-4" />
                : <p className="text-sm text-gray-500">No full article content entered.</p>}
            </div>
            <div className="flex flex-wrap gap-3 pt-3 border-t border-gray-200">
              {previewArticle.pdf_path && (
                <a href={assetUrl(previewArticle.pdf_path)} target="_blank" rel="noreferrer" className="btn-primary text-sm inline-flex items-center gap-2">
                  <FileText size={14} /> View PDF {Number(previewArticle.allow_export) ? '' : '(download disabled publicly)'}
                </a>
              )}
              {previewArticle.word_path && (
                <a href={assetUrl(previewArticle.word_path)} target="_blank" rel="noreferrer" className="btn-outline text-sm inline-flex items-center gap-2">
                  <FileText size={14} /> View Word Document {Number(previewArticle.allow_export) ? '' : '(download disabled publicly)'}
                </a>
              )}
              {previewArticle.status === 'published' && previewArticle.slug && (
                <a href={`/journals/${previewArticle.journal_slug || currentJournal?.slug}/article/${previewArticle.slug}`} target="_blank" rel="noreferrer" className="btn-outline text-sm inline-flex items-center gap-2">
                  <ExternalLink size={14} /> Open Live Public Page
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ==================== FILES QUICK MODAL ==================== */}
      <Modal open={Boolean(pdfModalArticle)} title="Upload / Replace Article Files" onClose={() => setPdfModalArticle(null)} maxWidth="max-w-lg">
        {pdfModalArticle && (
          <form onSubmit={savePdfModal} className="space-y-4">
            <p className="text-sm text-gray-700 font-medium line-clamp-2">{pdfModalArticle.title}</p>

            <div className="border border-gray-200 rounded-lg p-3 bg-gray-50 text-sm space-y-2">
              {pdfModalArticle.pdf_path ? (
                <p className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-gray-600">PDF is currently uploaded.</span>
                  <a href={assetUrl(pdfModalArticle.pdf_path)} target="_blank" rel="noreferrer" className="text-brand-700 font-semibold hover:underline">Open Current PDF</a>
                </p>
              ) : (
                <p className="text-gray-500">No PDF uploaded for this article yet.</p>
              )}
              {pdfModalArticle.word_path ? (
                <p className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-gray-600">Word document is currently uploaded.</span>
                  <a href={assetUrl(pdfModalArticle.word_path)} target="_blank" rel="noreferrer" className="text-brand-700 font-semibold hover:underline">Open Current Word Document</a>
                </p>
              ) : (
                <p className="text-gray-500">No Word document uploaded for this article yet.</p>
              )}
            </div>

            <div>
              <label className="admin-label">Choose PDF File (Upload / Replace)</label>
              <input type="file" accept="application/pdf,.pdf" onChange={(e) => { setPdfModalFile(e.target.files?.[0] || null); if (e.target.files?.[0]) setPdfModalRemove(false); }} className="block w-full text-sm" />
              {pdfModalFile && <p className="text-xs text-green-700 mt-1">Selected: {pdfModalFile.name}</p>}
            </div>
            {pdfModalArticle.pdf_path && !pdfModalFile && (
              <label className="flex items-center gap-2 text-sm text-red-600 cursor-pointer">
                <input type="checkbox" checked={pdfModalRemove} onChange={(e) => setPdfModalRemove(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-red-600" />
                Remove current PDF
              </label>
            )}

            <div className="pt-3 border-t border-gray-200">
              <label className="admin-label">Choose Word Document (Upload / Replace)</label>
              <input type="file" accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { setPdfModalWordFile(e.target.files?.[0] || null); if (e.target.files?.[0]) setPdfModalRemoveWord(false); }} className="block w-full text-sm" />
              {pdfModalWordFile && <p className="text-xs text-green-700 mt-1">Selected: {pdfModalWordFile.name}</p>}
            </div>
            {pdfModalArticle.word_path && !pdfModalWordFile && (
              <label className="flex items-center gap-2 text-sm text-red-600 cursor-pointer">
                <input type="checkbox" checked={pdfModalRemoveWord} onChange={(e) => setPdfModalRemoveWord(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-red-600" />
                Remove current Word document
              </label>
            )}

            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer pt-2 border-t border-gray-200">
              <input type="checkbox" checked={pdfModalAllowExport} onChange={(e) => setPdfModalAllowExport(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-brand-600" />
              Enable file download on public archive
            </label>

            <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
              <button type="button" className="btn-secondary" onClick={() => setPdfModalArticle(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save File Settings'}</button>
            </div>
          </form>
        )}
      </Modal>

      {/* ==================== DOI QUICK MODAL ==================== */}
      <Modal open={Boolean(doiModalArticle)} title="Manage DOI" onClose={() => setDoiModalArticle(null)} maxWidth="max-w-lg">
        {doiModalArticle && (
          <form onSubmit={saveDoiModal} className="space-y-4">
            <p className="text-sm text-gray-700 font-medium line-clamp-2">{doiModalArticle.title}</p>
            <div>
              <label className="admin-label">DOI Number</label>
              <input
                className="admin-input"
                value={doiForm.doi}
                onChange={(e) => {
                  const val = e.target.value;
                  const clean = val.trim().replace(/^(?:https?:\/\/)?(?:dx\.)?doi\.org\//i, '');
                  setDoiForm((f) => ({
                    ...f,
                    doi: val,
                    doi_url: !f.doi_url || /^https:\/\/doi\.org\//i.test(f.doi_url) ? (clean ? `https://doi.org/${clean}` : '') : f.doi_url,
                  }));
                }}
                placeholder="10.xxxx/ijctm.2026.001"
              />
            </div>
            <div>
              <label className="admin-label">DOI URL</label>
              <input className="admin-input" value={doiForm.doi_url} onChange={(e) => setDoiForm((f) => ({ ...f, doi_url: e.target.value }))} placeholder="https://doi.org/10.xxxx/..." />
            </div>
            {(doiForm.doi_url || doiForm.doi) && (
              <p className="text-xs text-gray-600">
                Link preview:{' '}
                <a href={resolveDoiUrl({ doi: doiForm.doi, doi_url: doiForm.doi_url })} target="_blank" rel="noreferrer" className="text-brand-700 hover:underline break-all">
                  {resolveDoiUrl({ doi: doiForm.doi, doi_url: doiForm.doi_url })}
                </a>
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
              <button type="button" className="btn-secondary" onClick={() => setDoiModalArticle(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save DOI'}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

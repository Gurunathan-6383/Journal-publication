import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import JournalBackButton from './JournalBackButton';

const GUIDELINES_SLUGS = new Set(['author-guidelines', 'reviewer-guidelines', 'editor-guidelines']);
const POLICIES_SLUGS = new Set([
  'ethical-principles-and-publication-policy',
  'publication-policy',
  'open-access-policy',
  'plagiarism-policy',
]);
const BACK_BUTTON_SLUGS = new Set([
  'aims-and-scope',
  'editorial-board',
  'archives',
  'author-guidelines',
  'reviewer-guidelines',
  'editor-guidelines',
  'ethical-principles-and-publication-policy',
  'open-access-policy',
  'plagiarism-policy',
  'article-processing-charges',
  'indexing',
]);

export default function JournalSidebar({ journal, menu = [] }) {
  const location = useLocation();
  const base = `/journals/${journal.slug}`;

  const items = (menu || [])
    .filter((m) => m.is_active === 1 || m.is_active === true)
    .filter((m) => m.show_in_sidebar === 1 || m.show_in_sidebar === true)
    .filter((m) => !m.status || m.status === 'published')
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const resolveHref = (item) => {
    // Built-in special routing first (avoids hardcoded localhost/broken absolute URLs on live)
    if (item.slug === 'submit-article' || item.slug === 'article-submission') return `/article-submission?journal=${journal.id}`;
    if (item.slug === 'join-as-editor') return '/join-us';
    if (item.slug === 'journal-home') return base;
    if (item.menu_type === 'link' && item.link_url) {
      const url = item.link_url.trim();
      // Normalize hardcoded localhost/absolute links for known internal routes
      const submitMatch = url.match(/^(?:https?:\/\/[^/]+)?\/(submit-article|article-submission)(\?.*)?$/i);
      if (submitMatch) return `/article-submission${submitMatch[2] || `?journal=${journal.id}`}`;
      const joinMatch = url.match(/^(?:https?:\/\/[^/]+)?\/join-(as-editor|us)\/?(\?.*)?$/i);
      if (joinMatch) return `/join-us${joinMatch[2] || ''}`;
      return url;
    }
    return `${base}/page/${item.slug}`;
  };

  const isActive = (item) => {
    const href = resolveHref(item);
    if (href === base) return location.pathname === base;
    return location.pathname === href || location.pathname.startsWith(href + '?');
  };

  const guidelineChildren = items.filter((m) => GUIDELINES_SLUGS.has(m.slug));
  const policyChildren = (() => {
    const list = items.filter((m) => POLICIES_SLUGS.has(m.slug));
    const plagiarismIdx = list.findIndex((m) => m.slug === 'plagiarism-policy');
    if (plagiarismIdx > -1) {
      const [plagiarism] = list.splice(plagiarismIdx, 1);
      list.splice(Math.min(2, list.length), 0, plagiarism);
    }
    return list;
  })();

  const [openGroups, setOpenGroups] = useState(() => ({
    guidelines: guidelineChildren.some((m) => isActive(m)),
    policies: policyChildren.some((m) => isActive(m)),
  }));

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const entries = [];
  let addedGuidelines = false;
  let addedPolicies = false;
  for (const item of items) {
    if (GUIDELINES_SLUGS.has(item.slug)) {
      if (!addedGuidelines) {
        entries.push({ type: 'group', key: 'guidelines', label: 'Guidelines', children: guidelineChildren });
        addedGuidelines = true;
      }
      continue;
    }
    if (POLICIES_SLUGS.has(item.slug)) {
      if (!addedPolicies) {
        entries.push({ type: 'group', key: 'policies', label: 'Policies', children: policyChildren });
        addedPolicies = true;
      }
      continue;
    }
    entries.push({ type: 'item', item });
  }

  const pageMatch = location.pathname.match(/^\/journals\/[^/]+\/page\/([^/]+)\/?$/);
  const showBackButton = BACK_BUTTON_SLUGS.has(pageMatch?.[1]);

  return (
    <aside className={`bg-white border border-gray-200 rounded-xl shadow-sm sticky top-24 ${showBackButton ? 'relative ml-[84px] lg:ml-0' : 'overflow-hidden'}`}>
      {showBackButton && (
        <div className="absolute right-full mr-3 top-4">
          <JournalBackButton fallback={base} />
        </div>
      )}
      <div className="bg-[#0B1F3A] text-white px-5 py-4 rounded-t-xl">
        <h3 className="font-bold text-lg text-white">Journal Menu</h3>
        <p className="text-white text-[13px] leading-snug mt-1 break-words [overflow-wrap:anywhere]">{journal.name}</p>
      </div>
      <nav className="p-2">
        {items.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">Menu items will appear here.</p>
        ) : (
          <ul className="space-y-0.5">
            {entries.map((entry) => {
              if (entry.type === 'group') {
                const isOpen = Boolean(openGroups[entry.key]);
                const groupActive = entry.children.some((c) => isActive(c));
                const btnCls = `w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  groupActive ? 'bg-brand-50 text-brand-700' : 'text-gray-700 hover:bg-brand-50 hover:text-brand-600'
                }`;
                return (
                  <li key={entry.key}>
                    <button type="button" onClick={() => toggleGroup(entry.key)} className={btnCls}>
                      <span>{entry.label}</span>
                      {isOpen ? (
                        <ChevronDown size={15} className={groupActive ? 'text-brand-500' : 'text-gray-400'} />
                      ) : (
                        <ChevronRight size={15} className={groupActive ? 'text-brand-500' : 'text-gray-400'} />
                      )}
                    </button>
                    {isOpen && (
                      <ul className="mt-0.5 ml-3 pl-2 border-l border-brand-200 space-y-0.5">
                        {entry.children.map((child) => {
                          const href = resolveHref(child);
                          const active = isActive(child);
                          const isSubmitArticle = child.slug === 'submit-article' || child.slug === 'article-submission';
                          const external = !isSubmitArticle && child.menu_type === 'link' && child.link_url;
                          const cls = `flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                            active ? 'bg-brand-50 text-brand-700' : 'text-gray-700 hover:bg-brand-50 hover:text-brand-600'
                          }`;
                          return (
                            <li key={child.id}>
                              {external ? (
                                <a href={href} target="_blank" rel="noreferrer" className={cls}>
                                  <span>{child.label}</span>
                                  <ChevronRight size={14} className={active ? 'text-brand-500' : 'text-gray-400'} />
                                </a>
                              ) : (
                                <Link to={href} className={cls}>
                                  <span>{child.label}</span>
                                  <ChevronRight size={14} className={active ? 'text-brand-500' : 'text-gray-400'} />
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              }

              const { item } = entry;
              const href = resolveHref(item);
              const active = isActive(item);
              const isSubmitArticle = item.slug === 'submit-article' || item.slug === 'article-submission';
              const external = !isSubmitArticle && item.menu_type === 'link' && item.link_url;
              const cls = `flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${active ? 'bg-brand-50 text-brand-700' : 'text-gray-700 hover:bg-brand-50 hover:text-brand-600'}`;
              return (
                <li key={item.id}>
                  {external ? (
                    <a href={href} target="_blank" rel="noreferrer" className={cls}>
                      <span>{item.label}</span>
                      <ChevronRight size={15} className={active ? 'text-brand-500' : 'text-gray-400'} />
                    </a>
                  ) : (
                    <Link to={href} className={cls}>
                      <span>{item.label}</span>
                      <ChevronRight size={15} className={active ? 'text-brand-500' : 'text-gray-400'} />
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </aside>
  );
}

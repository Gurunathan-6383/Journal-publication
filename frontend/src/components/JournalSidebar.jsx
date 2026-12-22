import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function JournalSidebar({ journal, menu = [] }) {
  const location = useLocation();
  const base = `/journals/${journal.slug}`;

  const items = (menu || [])
    .filter((m) => m.is_active === 1 || m.is_active === true)
    .filter((m) => m.show_in_sidebar === 1 || m.show_in_sidebar === true)
    .filter((m) => !m.status || m.status === 'published')
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const resolveHref = (item) => {
    if (item.menu_type === 'link' && item.link_url) return item.link_url;
    // Built-in special routing
    if (item.slug === 'submit-article') return `/submit-article?journal=${journal.id}`;
    if (item.slug === 'join-as-editor') return '/join-as-editor';
    if (item.slug === 'journal-home') return base;
    return `${base}/page/${item.slug}`;
  };

  const isActive = (item) => {
    const href = resolveHref(item);
    if (href === base) return location.pathname === base;
    return location.pathname === href || location.pathname.startsWith(href + '?');
  };

  return (
    <aside className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden sticky top-24">
      <div className="bg-brand-500 text-white px-5 py-4">
        <h3 className="font-bold text-lg">Journal Menu</h3>
        <p className="text-orange-100 text-sm mt-0.5 line-clamp-1">{journal.name}</p>
      </div>
      <nav className="p-2">
        {items.length === 0 ? (
          <p className="p-4 text-sm text-gray-500">Menu items will appear here.</p>
        ) : (
          <ul className="space-y-0.5">
            {items.map((item) => {
              const href = resolveHref(item);
              const active = isActive(item);
              const external = item.menu_type === 'link' && item.link_url;
              const cls = `flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${active ? 'bg-brand-50 text-brand-700' : 'text-gray-700 hover:bg-orange-50 hover:text-brand-600'}`;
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

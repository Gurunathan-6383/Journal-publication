import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, BookOpen } from 'lucide-react';
import { assetUrl } from '../api/client';

const fallbackNav = [
  { label: 'HOME', path: '/' },
  { label: 'JOURNALS', path: '/journals' },
  { label: 'ARTICLE SUBMISSION', path: '/submit-article' },
  { label: 'TRACK SUBMISSION', path: '/track-submission' },
  { label: 'PUBLISHER POLICIES', path: '/policies' },
  { label: 'JOIN AS EDITOR', path: '/join-as-editor' },
  { label: 'CONTACT', path: '/contact' },
];

export default function Navbar({ settings, navigation }) {
  const [open, setOpen] = useState(false);
  const navItems = (navigation && navigation.length ? navigation : fallbackNav)
    .filter((n) => n.is_active === undefined || n.is_active === 1 || n.is_active === true)
    .filter((n) => !n.location || n.location === 'header')
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

  const logoPath = settings?.logo_path;
  const siteName = settings?.site_name || 'S3 Publications';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200">
      <div className="container-page">
        <div className="flex items-center justify-between h-[76px] md:h-[100px] gap-6 xl:gap-8">
          <Link to="/" className="flex items-center gap-3 md:gap-4 shrink-0 -ml-1 sm:-ml-2">
            {logoPath ? (
              <img src={assetUrl(logoPath)} alt={siteName} className="h-[75px] md:h-[100px] w-auto max-w-[45vw] sm:max-w-[200px] md:max-w-[250px] shrink-0 object-contain" />
            ) : (
              <div className="w-[60px] h-[60px] md:w-[80px] md:h-[80px] rounded-lg bg-brand-500 text-white flex items-center justify-center shadow-sm">
                <BookOpen size={28} />
              </div>
            )}
            <div className="leading-tight">
              <div className="text-xl font-extrabold tracking-tight text-gray-900">
                <span className="text-brand-600">S3</span> Publications
              </div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-gray-500">Academic Publishing</div>
            </div>
          </Link>

          <nav className="hidden lg:flex flex-1 items-center justify-between gap-2 xl:gap-4 min-w-0">
            {navItems.map((item) => (
              <NavLink
                key={`${item.label}-${item.path}`}
                to={item.path}
                className={({ isActive }) =>
                  `whitespace-nowrap px-2.5 xl:px-3 py-2 text-xs xl:text-sm font-semibold uppercase tracking-wide rounded-md transition-colors ${
                    isActive ? 'text-brand-600 bg-brand-50' : 'text-gray-700 hover:text-brand-600 hover:bg-orange-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button className="lg:hidden p-2 rounded-md border border-gray-300 text-gray-700" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {open && (
          <div className="lg:hidden pb-4 border-t border-gray-100 pt-3">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={`${item.label}-${item.path}-m`}
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 text-sm font-semibold uppercase tracking-wide rounded-md ${isActive ? 'text-brand-600 bg-brand-50' : 'text-gray-700 hover:bg-orange-50 hover:text-brand-600'}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

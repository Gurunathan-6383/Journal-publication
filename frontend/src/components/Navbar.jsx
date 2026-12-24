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
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-6 xl:px-8">
        <div className="flex items-center justify-between h-[68px] md:h-[84px] lg:h-[88px] gap-3 lg:gap-4 xl:gap-6">
          <Link to="/" className="flex items-center gap-2.5 md:gap-3 shrink-0">
            {logoPath ? (
              <img src={assetUrl(logoPath)} alt={siteName} className="h-[64px] md:h-[80px] lg:h-[84px] w-auto max-w-[42vw] sm:max-w-[200px] md:max-w-[240px] shrink-0 object-contain" />
            ) : (
              <div className="w-[56px] h-[56px] md:w-[72px] md:h-[72px] lg:w-[76px] lg:h-[76px] rounded-lg bg-brand-500 text-white flex items-center justify-center shadow-sm">
                <BookOpen size={26} />
              </div>
            )}
            <div className="leading-tight">
              <div className="text-xl font-extrabold tracking-tight text-gray-900">
                <span className="text-brand-600">S3</span> Publications
              </div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-gray-500">Academic Publishing</div>
            </div>
          </Link>

          <nav className="hidden lg:flex flex-1 items-center justify-between gap-0.5 lg:gap-1 xl:gap-2 min-w-0">
            {navItems.map((item) => (
              <NavLink
                key={`${item.label}-${item.path}`}
                to={item.path}
                className={({ isActive }) =>
                  `whitespace-nowrap px-1.5 xl:px-2.5 py-1.5 text-xs xl:text-sm font-semibold uppercase tracking-wide rounded-md transition-colors ${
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

import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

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

  const siteName = settings?.site_name || 'S3 Publications';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-7 xl:px-10">
        <div className="flex items-center justify-start gap-3 lg:gap-4 xl:gap-8 py-2.5 md:py-3">
          <Link to="/" className="flex shrink-0 flex-col items-start text-left leading-tight">
            <span className="text-left text-xl md:text-2xl font-extrabold tracking-tight text-gray-900">
              <span className="text-brand-600">S3</span> Publications
            </span>
            <span className="mt-0.5 text-left text-[10px] md:text-[11px] uppercase tracking-[0.18em] text-gray-500">
              Academic Publishing
            </span>
          </Link>

          <nav className="hidden lg:flex flex-1 min-w-0 items-center justify-between gap-0 xl:gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <NavLink
                key={`${item.label}-${item.path}`}
                to={item.path}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 px-1 xl:px-2.5 py-1.5 text-xs xl:text-sm font-semibold uppercase tracking-wide rounded-md transition-colors ${
                    isActive ? 'text-brand-600 bg-brand-50' : 'text-gray-700 hover:text-brand-600 hover:bg-orange-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            className="lg:hidden ml-auto shrink-0 p-2 rounded-md border border-gray-300 text-gray-700"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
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

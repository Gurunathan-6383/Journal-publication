import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const fallbackNav = [
  { label: 'HOME', path: '/' },
  { label: 'ARTICLE SUBMISSION', path: '/submit-article' },
  { label: 'TRACK SUBMISSION', path: '/track-submission' },
  { label: 'POLICIES', path: '/policies' },
  { label: 'JOIN US', path: '/join-as-editor' },
  { label: 'CONTACT US', path: '/contact' },
];

export default function Navbar({ settings }) {
  const [open, setOpen] = useState(false);
  const navItems = fallbackNav;

  const siteName = settings?.site_name || 'S3 Publications';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-7 xl:px-10">
        <div className="flex items-center justify-start lg:justify-center gap-3 lg:gap-5 xl:gap-6 py-2.5 md:py-3">
          <Link to="/" className="flex shrink-0 items-center gap-3 text-left leading-tight">
            <img
              src="/ijctm-logo.jpg"
              alt="IJCTM Logo"
              className="h-10 md:h-12 w-auto object-contain shrink-0 rounded-sm"
            />
            <div className="flex flex-col items-start">
              <span className="text-left text-xl md:text-2xl font-extrabold tracking-tight text-gray-900">
                <span className="text-brand-600">I J</span><span className="text-black"> C T M</span>
              </span>
              <span className="mt-0.5 text-left text-[10px] md:text-[11px] font-medium text-gray-600 max-w-[200px] sm:max-w-[260px] leading-snug">
                International Journal of Computational Techniques and Management
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-3 xl:gap-5">
            {navItems.map((item) => (
              <NavLink
                key={`${item.label}-${item.path}`}
                to={item.path}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 px-2 py-1.5 text-xs xl:text-sm font-semibold uppercase tracking-wide rounded-md transition-colors ${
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

import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, Menu, Home, BookOpen, List, FileText, Inbox, Users, UserCheck, ClipboardList,
  Shield, Mail, Megaphone, Image, Search, Settings, UserCog, LogOut, ChevronLeft, ChevronRight, Newspaper, FolderOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const nav = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/navigation', label: 'Navbar Management', icon: Menu },
  { to: '/admin/home', label: 'Home Page', icon: Home },
  { to: '/admin/journals', label: 'Journals', icon: BookOpen },
  { to: '/admin/journal-sidebar', label: 'Journal Sidebar Management', icon: List },
  { to: '/admin/articles', label: 'Articles', icon: FileText },
  { to: '/admin/submissions', label: 'Submissions', icon: Inbox },
  { to: '/admin/reviewers', label: 'Reviewers', icon: Users },
  { to: '/admin/review-assignments', label: 'Review Assignments', icon: ClipboardList },
  { to: '/admin/policies', label: 'Publisher Policies', icon: Shield },
  { to: '/admin/editor-applications', label: 'Editor Applications', icon: UserCheck },
  { to: '/admin/contact', label: 'Contact Enquiries', icon: Mail },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/news-ticker', label: 'News Ticker', icon: Newspaper },
  { to: '/admin/media', label: 'Media Library', icon: Image },
  { to: '/admin/seo', label: 'SEO Settings', icon: Search },
  { to: '/admin/site-content', label: 'Site Content (Static)', icon: FolderOpen },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings },
  { to: '/admin/users', label: 'Admin Users', icon: UserCog },
];

const NOTIFICATION_META = {
  '/admin/submissions': { key: 'submissions', markReadUrl: '/admin/submissions/mark-read' },
  '/admin/policies': { key: 'publisherPolicies', markReadUrl: '/admin/policies/enquiries/mark-read' },
  '/admin/contact': { key: 'contactEnquiries', markReadUrl: '/admin/contact/mark-read' },
  '/admin/editor-applications': { key: 'editorApplications', markReadUrl: '/admin/editor-applications/mark-read' },
};

const EMPTY_COUNTS = { submissions: 0, publisherPolicies: 0, contactEnquiries: 0, editorApplications: 0 };

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [notifications, setNotifications] = useState(EMPTY_COUNTS);
  const reqSeqRef = useRef(0);
  const clearEpochRef = useRef(0);
  const inFlightRef = useRef(false);
  const pendingClearRef = useRef({ submissions: false, publisherPolicies: false, contactEnquiries: false, editorApplications: false });

  const getBadgeCount = (path) => {
    const meta = NOTIFICATION_META[path];
    if (!meta) return 0;
    return Number(notifications[meta.key] || 0);
  };

  const applyNotificationPayload = (payload) => {
    if (!payload) return;
    setNotifications((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(EMPTY_COUNTS)) {
        // Do not let a polled response restore a badge while a click-clear is in progress.
        if (pendingClearRef.current[key]) {
          next[key] = 0;
        } else {
          next[key] = Number(payload[key] || 0);
        }
      }
      return next;
    });
  };

  const fetchNotifications = async ({ force = false } = {}) => {
    if (inFlightRef.current && !force) return; // avoid overlapping polling requests
    if (inFlightRef.current && force) {
      // Wait briefly for an in-flight poll so post-mark-read refresh is not skipped.
      for (let i = 0; i < 20 && inFlightRef.current; i += 1) {
        await new Promise((r) => setTimeout(r, 100));
      }
      if (inFlightRef.current) return;
    }
    inFlightRef.current = true;
    const seq = ++reqSeqRef.current;
    const epochAtStart = clearEpochRef.current;
    try {
      const res = await api.get('/admin/notifications');
      // Ignore out-of-order responses and polls started before the last click-clear.
      if (seq !== reqSeqRef.current || epochAtStart !== clearEpochRef.current) return;
      if (res.data?.notifications) applyNotificationPayload(res.data.notifications);
    } catch {
      // Ignore transient polling errors
    } finally {
      inFlightRef.current = false;
    }
  };

  const markSectionReadOnClick = async (path) => {
    const meta = NOTIFICATION_META[path];
    if (!meta) return;
    const { key, markReadUrl } = meta;
    if (pendingClearRef.current[key]) return; // avoid duplicate rapid clicks

    // Optimistic UI: hide badge immediately on click.
    // Bump epoch so any in-flight poll started before this click is discarded.
    clearEpochRef.current += 1;
    const epoch = clearEpochRef.current;
    pendingClearRef.current[key] = true;
    setNotifications((prev) => ({ ...prev, [key]: 0 }));

    const before = new Date().toISOString();
    try {
      await api.put(markReadUrl, { before });
      pendingClearRef.current[key] = false;
      // Refresh counts after successful mark-as-read (new records after cutoff remain unread).
      await fetchNotifications({ force: true });
    } catch (err) {
      pendingClearRef.current[key] = false;
      toast.error(err?.response?.data?.message || 'Could not clear notification. Refreshing count...');
      // Restore correct count from backend on failure.
      await fetchNotifications({ force: true });
    }
  };

  useEffect(() => {
    let active = true;
    const safeFetch = async () => { if (active) await fetchNotifications(); };
    safeFetch();
    const timer = setInterval(safeFetch, 12000);
    window.addEventListener('s3-notifications-updated', safeFetch);
    window.addEventListener('s3-submissions-updated', safeFetch);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('s3-notifications-updated', safeFetch);
      window.removeEventListener('s3-submissions-updated', safeFetch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="flex">
        <aside className={`bg-white border-r border-gray-200 min-h-screen sticky top-0 self-start transition-all ${collapsed ? 'w-[76px]' : 'w-[290px]'}`}>
          <div className="h-16 px-4 border-b border-gray-200 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-brand-500 text-white font-extrabold flex items-center justify-center">S3</div>
            {!collapsed && (
              <div>
                <p className="font-bold text-gray-900 leading-tight">S3 Publications</p>
                <p className="text-xs text-gray-500">Admin Panel</p>
              </div>
            )}
            <button onClick={() => setCollapsed(v => !v)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 ml-auto">
              {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
          </div>
          <nav className="p-3 space-y-1 max-h-[calc(100vh-64px)] overflow-y-auto">
            {nav.map((item) => {
              const count = getBadgeCount(item.to);
              const badgeText = count > 99 ? '99+' : String(count);
              return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => { void markSectionReadOnClick(item.to); }}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-brand-50 text-brand-700 border border-brand-100' : 'text-gray-700 hover:bg-gray-50 hover:text-brand-600'}`
                }
                title={item.label}
              >
                <item.icon size={18} className="shrink-0" />
                {!collapsed && <span className="flex-1">{item.label}</span>}
                {count > 0 && (
                  <span
                    className={`${
                      collapsed ? 'absolute top-0.5 right-0.5 z-10' : 'ml-auto'
                    } min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold inline-flex items-center justify-center leading-none shadow-sm z-10`}
                  >
                    {badgeText}
                  </span>
                )}
              </NavLink>
              );
            })}
          </nav>
        </aside>

        <div className="flex-1 min-w-0">
          <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-20 px-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">S3 Publications Admin</p>
              <p className="font-semibold text-gray-900">Manage your publishing platform</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500">{user?.role_name || user?.role}</p>
              </div>
              <button onClick={handleLogout} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-gray-300 text-sm font-medium text-gray-700 hover:border-brand-300 hover:text-brand-600">
                <LogOut size={16} /> <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </header>
          <main className="p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

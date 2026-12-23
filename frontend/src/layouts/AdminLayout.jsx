import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Menu, Home, BookOpen, List, FileText, Inbox, Users, UserCheck, ClipboardList,
  Shield, Mail, Megaphone, Image, Search, Settings, UserCog, LogOut, ChevronLeft, ChevronRight, Newspaper, FolderOpen
} from 'lucide-react';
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
  { to: '/admin/media', label: 'Media Library', icon: Image },
  { to: '/admin/seo', label: 'SEO', icon: Search },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
  { to: '/admin/users', label: 'Admin Users', icon: UserCog },
  { to: '/admin/profile', label: 'Profile', icon: UserCog },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const res = await api.get('/admin/submissions/unread-count');
        if (active) setUnreadCount(Number(res.data?.unreadCount || 0));
      } catch {
        // Ignore transient polling errors
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 12000);
    window.addEventListener('s3-submissions-updated', fetchUnread);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('s3-submissions-updated', fetchUnread);
    };
  }, []);

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="flex">
        <aside className={`${collapsed ? 'w-20' : 'w-72'} bg-white border-r border-gray-200 min-h-screen sticky top-0 self-start transition-all duration-200`}>
          <div className="h-16 px-4 border-b border-gray-200 flex items-center justify-between">
            {!collapsed && (
              <div>
                <div className="font-extrabold text-gray-900"><span className="text-brand-600">S3</span> Publications</div>
                <div className="text-[11px] text-gray-500 uppercase tracking-wider">Admin Panel</div>
              </div>
            )}
            <button onClick={() => setCollapsed(v => !v)} className="p-2 rounded-md hover:bg-gray-100 text-gray-600 ml-auto">
              {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
          </div>
          <nav className="p-3 space-y-1 max-h-[calc(100vh-64px)] overflow-y-auto">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-brand-50 text-brand-700 border border-brand-100' : 'text-gray-700 hover:bg-gray-50 hover:text-brand-600'}`
                }
                title={item.label}
              >
                <item.icon size={18} className="shrink-0" />
                {!collapsed && <span className="flex-1">{item.label}</span>}
                {item.to === '/admin/submissions' && unreadCount > 0 && (
                  <span
                    className={`${
                      collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'
                    } min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold inline-flex items-center justify-center leading-none shadow-sm`}
                  >
                    {badgeText}
                  </span>
                )}
              </NavLink>
            ))}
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

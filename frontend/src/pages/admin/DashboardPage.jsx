import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileText, Inbox, UserCheck, Mail, Users, Megaphone, ArrowRight } from 'lucide-react';
import api from '../../api/client';
import Loading from '../../components/ui/Loading';

function StatCard({ icon: Icon, label, value, to, accent = 'bg-brand-50 text-brand-600' }) {
  return (
    <Link to={to} className="admin-card p-5 hover:shadow-md transition-shadow block">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500 font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value ?? 0}</p>
        </div>
        <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${accent}`}><Icon size={22} /></div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard/stats').then(res => setData(res.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading text="Loading dashboard..." />;
  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-500 mt-1">Welcome to the S3 Publications admin panel.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard icon={BookOpen} label="Total Journals" value={s.journals} to="/admin/journals" />
        <StatCard icon={FileText} label="Published Articles" value={s.articles} to="/admin/articles" />
        <StatCard icon={Inbox} label="Submissions" value={s.submissions} to="/admin/submissions" accent="bg-orange-50 text-orange-600" />
        <StatCard icon={Inbox} label="Pending Reviews" value={s.pendingSubmissions} to="/admin/submissions" accent="bg-amber-50 text-amber-600" />
        <StatCard icon={UserCheck} label="Editor Applications" value={s.editorApplications} to="/admin/editor-applications" />
        <StatCard icon={Mail} label="Contact Enquiries" value={s.enquiries} to="/admin/contact" />
        <StatCard icon={Users} label="Reviewers" value={s.reviewers} to="/admin/reviewers" />
        <StatCard icon={Megaphone} label="Announcements" value={s.announcements} to="/admin/announcements" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="admin-card">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Submissions</h2>
            <Link to="/admin/submissions" className="text-sm text-brand-600 font-medium hover:text-brand-700 inline-flex items-center gap-1">View all <ArrowRight size={14} /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className="th">Reference</th><th className="th">Title</th><th className="th">Status</th></tr></thead>
              <tbody>
                {(data?.recentSubmissions || []).length === 0 ? (
                  <tr><td className="td text-gray-500" colSpan={3}>No submissions yet.</td></tr>
                ) : (data.recentSubmissions || []).map((r) => (
                  <tr key={r.id}>
                    <td className="td font-medium text-gray-900 whitespace-nowrap">{r.reference_id}</td>
                    <td className="td"><div className="line-clamp-2">{r.manuscript_title}</div><div className="text-xs text-gray-500 mt-0.5">{r.author_name}</div></td>
                    <td className="td"><span className="px-2.5 py-1 rounded-full bg-orange-50 text-brand-700 text-xs font-semibold border border-orange-100">{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-card">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Enquiries</h2>
            <Link to="/admin/contact" className="text-sm text-brand-600 font-medium hover:text-brand-700 inline-flex items-center gap-1">View all <ArrowRight size={14} /></Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className="th">Name</th><th className="th">Subject</th><th className="th">Status</th></tr></thead>
              <tbody>
                {(data?.recentEnquiries || []).length === 0 ? (
                  <tr><td className="td text-gray-500" colSpan={3}>No enquiries yet.</td></tr>
                ) : (data.recentEnquiries || []).map((r) => (
                  <tr key={r.id}>
                    <td className="td"><div className="font-medium text-gray-900">{r.name}</div><div className="text-xs text-gray-500">{r.email}</div></td>
                    <td className="td">{r.subject || '-'}</td>
                    <td className="td"><span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

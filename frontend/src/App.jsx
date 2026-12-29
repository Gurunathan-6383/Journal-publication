import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

function RedirectWithSearch({ to }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search || ''}`} replace />;
}
import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import JournalsPage from './pages/JournalsPage';
import JournalDetailsPage from './pages/JournalDetailsPage';
import JournalPageView from './pages/JournalPageView';
import ArticlePage from './pages/ArticlePage';
import SubmitArticlePage from './pages/SubmitArticlePage';
import PoliciesPage from './pages/PoliciesPage';
import PolicyDetailPage from './pages/PolicyDetailPage';
import JoinEditorPage from './pages/JoinEditorPage';
import TrackSubmissionPage from './pages/TrackSubmissionPage';
import ContactPage from './pages/ContactPage';
import NotFoundPage from './pages/NotFoundPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import NavigationAdmin from './pages/admin/NavigationAdmin';
import HomeAdmin from './pages/admin/HomeAdmin';
import JournalsAdmin from './pages/admin/JournalsAdmin';
import JournalManagePage from './pages/admin/JournalManagePage';
import JournalSidebarAdmin from './pages/admin/JournalSidebarAdmin';
import ArchivesAdmin from './pages/admin/ArchivesAdmin';
import ArticlesAdmin from './pages/admin/ArticlesAdmin';
import SubmissionsAdmin from './pages/admin/SubmissionsAdmin';
import ReviewersAdmin from './pages/admin/ReviewersAdmin';
import ReviewAssignmentsAdmin from './pages/admin/ReviewAssignmentsAdmin';
import PoliciesAdmin from './pages/admin/PoliciesAdmin';
import EditorApplicationsAdmin from './pages/admin/EditorApplicationsAdmin';
import ContactAdmin from './pages/admin/ContactAdmin';
import AnnouncementsAdmin from './pages/admin/AnnouncementsAdmin';
import MediaAdmin from './pages/admin/MediaAdmin';
import SeoAdmin from './pages/admin/SeoAdmin';
import SettingsAdmin from './pages/admin/SettingsAdmin';
import UsersAdmin from './pages/admin/UsersAdmin';
import ProfileAdmin from './pages/admin/ProfileAdmin';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<JournalDetailsPage />} />
        <Route path="/journals" element={<Navigate to="/" replace />} />
        <Route path="/journals/:slug" element={<JournalDetailsPage />} />
        <Route path="/journals/:slug/page/:pageSlug" element={<JournalPageView />} />
        <Route path="/journals/:slug/article/:articleSlug" element={<ArticlePage />} />
        <Route path="/article-submission" element={<SubmitArticlePage />} />
        <Route path="/submit-article" element={<RedirectWithSearch to="/article-submission" />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/policies/:slug" element={<PolicyDetailPage />} />
        <Route path="/join-us" element={<JoinEditorPage />} />
        <Route path="/join-as-editor" element={<Navigate to="/join-us" replace />} />
        <Route path="/track-submission" element={<TrackSubmissionPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="navigation" element={<NavigationAdmin />} />
        <Route path="home" element={<HomeAdmin />} />
        <Route path="journals" element={<JournalsAdmin />} />
        <Route path="journals/:id" element={<JournalManagePage />} />
        <Route path="journal-sidebar" element={<JournalSidebarAdmin />} />
        <Route path="volumes" element={<Navigate to="/admin/archives" replace />} />
        <Route path="archives" element={<ArchivesAdmin />} />
        <Route path="articles" element={<ArticlesAdmin />} />
        <Route path="submissions" element={<SubmissionsAdmin />} />
        <Route path="reviewers" element={<ReviewersAdmin />} />
        <Route path="review-assignments" element={<ReviewAssignmentsAdmin />} />
        <Route path="policies" element={<PoliciesAdmin />} />
        <Route path="editor-applications" element={<EditorApplicationsAdmin />} />
        <Route path="contact" element={<ContactAdmin />} />
        <Route path="announcements" element={<AnnouncementsAdmin />} />
        <Route path="media" element={<MediaAdmin />} />
        <Route path="seo" element={<SeoAdmin />} />
        <Route path="settings" element={<SettingsAdmin />} />
        <Route path="users" element={<UsersAdmin />} />
        <Route path="profile" element={<ProfileAdmin />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

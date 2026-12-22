import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, BookOpen, ArrowRight } from 'lucide-react';

export default function Footer({ settings, navigation, announcements }) {
  const siteName = settings?.site_name || 'S3 Publications';
  const nav = (navigation && navigation.length ? navigation : []).filter(n => !n.location || n.location === 'header').slice(0, 6);
  const fallbackNav = [
    { label: 'Home', path: '/' },
    { label: 'Journals', path: '/journals' },
    { label: 'Article Submission', path: '/submit-article' },
    { label: 'Publisher Policies', path: '/policies' },
    { label: 'Join as Editor', path: '/join-as-editor' },
    { label: 'Contact', path: '/contact' },
  ];
  const links = nav.length ? nav : fallbackNav;

  return (
    <footer className="bg-gray-950 text-gray-300">
      <div className="container-page py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-brand-500 text-white flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <div>
              <div className="text-white font-bold text-lg"><span className="text-brand-400">S3</span> Publications</div>
              <div className="text-xs text-gray-400 uppercase tracking-wider">Academic Publishing</div>
            </div>
          </div>
          <p className="text-sm leading-7 text-gray-400">
            {settings?.footer_about || 'S3 Publications is a professional academic publishing platform dedicated to disseminating high-quality research with integrity and global reach.'}
          </p>
        </div>

        <div>
          <h4 className="text-white font-semibold text-base mb-4">Quick Links</h4>
          <ul className="space-y-2.5">
            {links.map((item) => (
              <li key={`${item.label}-${item.path}`}>
                <Link to={item.path} className="text-sm text-gray-400 hover:text-brand-400 transition-colors inline-flex items-center gap-2">
                  <ArrowRight size={14} className="text-brand-500" /> {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-base mb-4">Contact Info</h4>
          <ul className="space-y-3 text-sm text-gray-400">
            <li className="flex gap-3"><MapPin size={16} className="text-brand-500 mt-0.5 shrink-0" /><span>{settings?.contact_address || 'S3 Publications, Academic Publishing House, City, Country'}</span></li>
            <li className="flex gap-3"><Mail size={16} className="text-brand-500 mt-0.5 shrink-0" /><a href={`mailto:${settings?.contact_email || 'info@s3publications.com'}`} className="hover:text-brand-400">{settings?.contact_email || 'info@s3publications.com'}</a></li>
            <li className="flex gap-3"><Phone size={16} className="text-brand-500 mt-0.5 shrink-0" /><span>{settings?.contact_phone || '+1 (000) 000-0000'}</span></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-base mb-4">Latest Updates</h4>
          <ul className="space-y-3">
            {(announcements && announcements.length ? announcements : [{ title: 'Welcome to S3 Publications', publish_date: new Date().toISOString() }]).slice(0, 3).map((a, i) => (
              <li key={a.id || i} className="text-sm">
                <p className="text-gray-300 line-clamp-2">{a.title}</p>
                <p className="text-xs text-gray-500 mt-1">{a.publish_date ? new Date(a.publish_date).toLocaleDateString() : ''}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800">
        <div className="container-page py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-500">
          <p>{settings?.footer_copyright || `© ${new Date().getFullYear()} ${siteName}. All rights reserved.`}</p>
          <div className="flex items-center gap-4">
            <Link to="/policies" className="hover:text-brand-400">Policies</Link>
            <Link to="/contact" className="hover:text-brand-400">Contact</Link>
            <Link to="/admin/login" className="hover:text-brand-400">Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

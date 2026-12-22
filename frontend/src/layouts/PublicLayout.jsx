import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../api/client';

export default function PublicLayout() {
  const [settings, setSettings] = useState({});
  const [navigation, setNavigation] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const location = useLocation();

  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  useEffect(() => {
    api.get('/public/settings')
      .then((res) => {
        setSettings(res.data.settings || {});
        setNavigation(res.data.navigation || []);
        setAnnouncements(res.data.footerAnnouncements || []);
      })
      .catch(() => {
        // keep defaults
      });
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar settings={settings} navigation={navigation} />
      <main className="flex-1">
        <Outlet context={{ settings, navigation }} />
      </main>
      <Footer settings={settings} navigation={navigation} announcements={announcements} />
    </div>
  );
}

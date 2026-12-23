import axios from 'axios';

// In production, default to the deployed Render API when VITE_API_URL is not set.
// Local dev keeps the Vite proxy ('/api' -> http://localhost:5000), and VITE_API_URL always wins.
const API_BASE = import.meta.env.VITE_API_URL
  || (import.meta.env.PROD ? 'https://journal-publication.onrender.com/api' : '/api');

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('s3_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      const url = err?.config?.url || '';
      // Only auto-logout for admin endpoints
      if (url.startsWith('/admin') || url.startsWith('/auth/me') || url.includes('/admin/')) {
        localStorage.removeItem('s3_admin_token');
        localStorage.removeItem('s3_admin_user');
        if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
          window.location.href = '/admin/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;

export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const base = API_BASE.replace(/\/api\/?$/, '');
  // When using proxy (base is empty-ish), just return path
  if (!base || base === '') return path;
  return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
}

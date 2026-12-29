import { useEffect, useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'IJCTM Admin Login';
  }, []);

  if (isAuthenticated) return <Navigate to="/admin/dashboard" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Login failed.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img
            src="/ijctm-logo.jpg"
            alt="IJCTM Logo"
            className="h-16 w-auto object-contain mx-auto rounded-md"
          />
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-gray-900">
            <span className="text-brand-800">IJCTM</span> Admin Login
          </h1>
          <p className="mt-2 text-sm font-medium text-gray-600 leading-snug">
            International Journal of Computational Techniques and Methods
          </p>
        </div>
        <form onSubmit={onSubmit} className="bg-white border border-gray-200 rounded-2xl shadow-soft p-7 space-y-5">
          <p className="text-sm text-gray-600 -mt-1">Sign in to access the IJCTM Admin Panel.</p>
          <div>
            <label className="label">Email Address</label>
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="admin@ijctm.org" />
          </div>
          <div>
            <label className="label">Password</label>
            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter your password" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            <Lock size={16} /> {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p className="text-center text-xs text-gray-500 mt-5">Use the default admin credentials from your backend .env on first setup.</p>
      </div>
    </div>
  );
}

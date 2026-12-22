import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-white px-4">
      <div className="text-center">
        <p className="text-brand-600 font-bold text-lg">404</p>
        <h1 className="mt-2 text-4xl font-bold text-gray-900">Page not found</h1>
        <p className="mt-3 text-gray-600">The page you are looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn-primary mt-6">Go to Homepage</Link>
      </div>
    </div>
  );
}

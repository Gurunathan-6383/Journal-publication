import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import api from '../api/client';
import Seo from '../components/Seo';
import Loading from '../components/ui/Loading';

export default function PolicyDetailPage() {
  const { slug } = useParams();
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/public/policies/${slug}`).then(res => setPolicy(res.data.policy)).catch(() => setPolicy(null)).finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Loading />;
  if (!policy) return <div className="container-page py-20 text-center"><h1 className="text-2xl font-bold">Policy not found</h1><Link to="/policies" className="btn-primary mt-6">Back to Policies</Link></div>;

  return (
    <div>
      <Seo title={policy.title} description={policy.short_description || ''} />
      <section className="bg-orange-50/60 border-b border-orange-100 py-10">
        <div className="container-page">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
            <Link to="/" className="hover:text-brand-600">Home</Link><ChevronRight size={14} />
            <Link to="/policies" className="hover:text-brand-600">Publisher Policies</Link><ChevronRight size={14} />
            <span className="text-gray-700 font-medium">{policy.title}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{policy.title}</h1>
          {policy.short_description && <p className="mt-3 text-lg text-gray-600">{policy.short_description}</p>}
        </div>
      </section>
      <section className="py-12 bg-white">
        <div className="container-page max-w-4xl">
          <div className="prose-content" dangerouslySetInnerHTML={{ __html: policy.content || '<p>Content will be available soon.</p>' }} />
          <div className="mt-10 pt-6 border-t border-gray-200">
            <Link to="/policies" className="text-brand-600 font-semibold hover:text-brand-700">← Back to all policies</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

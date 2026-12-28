import { Mail } from 'lucide-react';
import Seo from '../components/Seo';

export default function ContactPage() {
  return (
    <div>
      <Seo
        title="Contact Us"
        description="Contact the International Journal of Computational Techniques and Methods (IJCTM) for editorial enquiries and support."
      />

      <section className="bg-brand-50/60 border-b border-brand-100 py-8 md:py-10">
        <div className="container-page">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">Contact Us</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl leading-8">Get In Touch</p>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page max-w-4xl">
          <article className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-gray-900">Management Office</h2>
            <p className="mt-4 text-gray-600 leading-7">
     The Management Office of the International Journal of Computational Techniques and Methods (IJCTM) is responsible for coordinating journal administration, institutional collaborations, publishing operations, indexing-related communications, and journal governance.
     </p>
     <p className="mt-4 text-gray-600 leading-7">
    For journal-related enquiries, editorial assistance, and general support, please contact us through the following email addresses.
            </p>

            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3">
                <Mail size={18} className="text-brand-600 mt-1 shrink-0" />
                <p className="text-gray-700 leading-7">
                  <span className="font-semibold text-gray-900">For Editorial Enquiries:</span>{' '}
                  <a href="mailto:editor@ijctm.in" className="text-brand-600 hover:underline">editor@ijctm.in</a>
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Mail size={18} className="text-brand-600 mt-1 shrink-0" />
                <p className="text-gray-700 leading-7">
                  <span className="font-semibold text-gray-900">For Support Enquires:</span>{' '}
                  <a href="mailto:support@ijctm.in" className="text-brand-600 hover:underline">support@ijctm.in</a>
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}

import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function JournalBackButton({ fallback = '/' }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    // React Router keeps an in-app history index in history.state.idx.
    // Only step back when the previous entry belongs to this app session,
    // so users are never taken outside the IJCTM website unexpectedly.
    const idx = window.history.state?.idx;
    if (location.key !== 'default' && typeof idx === 'number' && idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Back to previous page"
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md bg-[#EAF1F8] text-[#0B1F3A] border border-brand-200 hover:bg-brand-800 hover:text-white hover:border-brand-800 shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-200 shrink-0"
    >
      <ArrowLeft size={14} aria-hidden="true" />
      <span>Back</span>
    </button>
  );
}

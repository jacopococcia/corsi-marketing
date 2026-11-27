import { Link } from 'react-router-dom';
import { usePortal } from '../context/PortalContext';

export function CookieBanner() {
  const { consentStatus, setConsentStatus } = usePortal();

  if (consentStatus !== 'undecided') return null;

  return (
    <div
      role="region"
      aria-label="Preferenze cookie"
      className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-sm border-t border-[#CBD5E1] shadow-sm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <p className="text-xs text-[#475569] leading-snug">
          Usiamo storage locale per preferiti e statistiche anonime solo con consenso.{' '}
          <Link to="/cookie-policy" className="text-[#0369A1] underline font-medium whitespace-nowrap">
            Cookie Policy
          </Link>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setConsentStatus('essential')}
            className="px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#94A3B8] rounded-md transition-colors whitespace-nowrap"
          >
            Solo essenziali
          </button>
          <button
            type="button"
            onClick={() => setConsentStatus('accepted')}
            className="px-3 py-1.5 min-h-[36px] text-xs font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-md transition-colors whitespace-nowrap"
          >
            Accetta statistiche
          </button>
        </div>
      </div>
    </div>
  );
}

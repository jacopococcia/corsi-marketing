import { Link } from 'react-router-dom';
import { ChevronRight, Info, AlertCircle, SearchX, Loader2 } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';

export function AffiliateDisclosure({ variant = 'courses' }: { variant?: 'courses' | 'amazon' | 'general' }) {
  const text =
    variant === 'amazon'
      ? SITE_CONFIG.disclosures.amazon
      : variant === 'general'
      ? SITE_CONFIG.disclosures.general
      : SITE_CONFIG.disclosures.courses;

  return (
    <aside
      aria-label="Informativa link affiliati"
      className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 text-xs text-[#475569] leading-relaxed"
    >
      <div className="flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0369A1] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p>{text}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to="/disclaimer-affiliazioni" className="font-medium text-[#0369A1] underline hover:text-[#0F172A]">
              Leggi il disclaimer affiliazioni completo
            </Link>
            {variant === 'amazon' && (
              <a
                href={SITE_CONFIG.affiliate.amazonIt.programUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#0369A1] underline hover:text-[#0F172A]"
              >
                Programma Affiliazione Amazon Italia
              </a>
            )}
          </p>
        </div>
      </div>
    </aside>
  );
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Percorso di navigazione" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />}
              {item.to && !isLast ? (
                <Link to={item.to} className="hover:text-[#0369A1] transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isLast ? 'page' : undefined} className="text-[#0F172A] font-medium">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function LoadingState({ label = 'Caricamento contenuti in corso...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="py-16 flex flex-col items-center justify-center text-center">
      <Loader2 className="w-7 h-7 text-[#0369A1] animate-spin mb-3" aria-hidden="true" />
      <p className="text-sm text-[#64748B]">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="my-8 bg-white border border-red-200 rounded-xl p-8 text-center max-w-xl mx-auto"
    >
      <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" aria-hidden="true" />
      <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-2">
        Si è verificato un problema
      </h2>
      <p className="text-sm text-[#64748B] mb-5">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors"
        >
          Riprova
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  suggestions,
  onSuggestionClick,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  suggestions?: string[];
  onSuggestionClick?: (term: string) => void;
}) {
  return (
    <div className="my-8 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-10 text-center max-w-2xl mx-auto">
      <SearchX className="w-8 h-8 text-[#64748B] mx-auto mb-3" aria-hidden="true" />
      <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-2">{title}</h2>
      <p className="text-sm text-[#64748B] mb-6">{description}</p>
      {suggestions && suggestions.length > 0 && onSuggestionClick && (
        <div className="mb-6">
          <p className="text-xs font-medium text-[#475569] mb-2.5">Suggerimenti di ricerca:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSuggestionClick(term)}
                className="px-3 py-1.5 text-xs font-medium text-[#0369A1] bg-white border border-[#CBD5E1] rounded-lg hover:border-[#38BDF8] transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

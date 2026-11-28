import { ExternalLink } from 'lucide-react';
import type { Book, Category } from '../types/models';
import { usePortal } from '../context/PortalContext';
import { formatItalianDate } from '../utils/catalog';
import { buildAmazonAffiliateUrl, isSafeExternalHref } from '../utils/affiliate';
import { SafeImage } from './SafeImage';

interface BookCardProps {
  book: Book;
  categories: Category[];
}

export function BookCard({ book, categories }: BookCardProps) {
  const { trackEvent } = usePortal();
  const primaryCat = categories.find((c) => c.id === book.categoryIds[0]);
  const builtAffiliate = book.asin ? buildAmazonAffiliateUrl(book.asin, book.affiliateUrl) : null;
  const resolvedAffiliateHref =
    builtAffiliate?.valid && builtAffiliate.affiliateUrl
      ? builtAffiliate.affiliateUrl
      : book.affiliateUrl;
  const safeHref = isSafeExternalHref(resolvedAffiliateHref) ? resolvedAffiliateHref : null;

  const coverImage = (
    <SafeImage
      src={book.imageUrl}
      alt={`Copertina del libro ${book.title}`}
      fallbackLabel={book.title}
      fit="contain"
      aspectClass="w-36 sm:w-full aspect-[2/3]"
      className="bg-transparent"
      imgClassName="drop-shadow-sm transition-transform duration-200 group-hover:scale-[1.03]"
    />
  );

  return (
    <article
      data-testid="book-card"
      className="flex flex-col sm:flex-row bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-xl overflow-hidden transition-colors"
    >
      <div className="sm:w-44 shrink-0 bg-[#F8FAFC] border-b sm:border-b-0 sm:border-r border-[#F1F5F9] p-4 flex items-center justify-center">
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            aria-label={`Vedi "${book.title}" su Amazon Italia (link affiliato)`}
            onClick={() => trackEvent({ type: 'affiliate_book_click', targetId: book.id })}
            className="group block w-36 sm:w-full rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
          >
            {coverImage}
          </a>
        ) : (
          coverImage
        )}
      </div>

      <div className="flex-1 flex flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B] mb-1.5">
          {primaryCat && <span className="font-semibold text-[#0369A1]">{primaryCat.name}</span>}
          {book.publicationDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{book.publicationDate}</span>
            </>
          )}
          {book.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span>Scheda dimostrativa</span>
            </>
          )}
        </div>

        {/* Exact original book title */}
        <h3 className="font-display text-base font-semibold text-[#0F172A] leading-snug mb-1">
          {book.title}
        </h3>

        <p className="text-xs text-[#475569] mb-3">
          {book.author}
          {book.publisher ? ` · ${book.publisher}` : ''}
        </p>

        <p className="text-sm text-[#475569] leading-relaxed mb-4">
          {book.description}
        </p>

        <div className="mt-auto pt-3 border-t border-[#F1F5F9] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>{book.format ?? 'Formato da verificare su Amazon.it'}</span>
            <span className="tabular-nums">Aggiornato: {formatItalianDate(book.lastCheckedAt)}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#64748B]">
              Link affiliato Amazon Italia · Prezzo e disponibilità su Amazon.it
            </span>
            {safeHref && (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() => trackEvent({ type: 'affiliate_book_click', targetId: book.id })}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Vedi su Amazon Italia</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

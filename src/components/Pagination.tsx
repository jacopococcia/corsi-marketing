interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function buildVisiblePages(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push('ellipsis');
  }
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) {
    pages.push('ellipsis');
  }
  pages.push(totalPages);
  return pages;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const visiblePages = buildVisiblePages(currentPage, totalPages);

  return (
    <nav
      aria-label="Paginazione risultati"
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
    >
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3.5 py-2 min-h-[44px] sm:min-h-[40px] text-xs font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Precedente
      </button>

      {/* Compact mobile indicator so pagination never overflows narrow screens */}
      <span
        aria-live="polite"
        className="sm:hidden px-3 py-2 text-xs font-medium text-[#475569] tabular-nums"
      >
        Pagina <strong className="text-[#0F172A]">{currentPage}</strong> di {totalPages}
      </span>

      {/* Windowed page buttons on sm+ */}
      <div className="hidden sm:flex items-center gap-1.5">
        {visiblePages.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-2 text-xs text-[#64748B] select-none"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === currentPage ? 'page' : undefined}
              onClick={() => onPageChange(item)}
              className={`min-w-[40px] min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border tabular-nums transition-colors ${
                item === currentPage
                  ? 'bg-[#0369A1] border-[#0369A1] text-white'
                  : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#38BDF8]'
              }`}
            >
              {item}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="px-3.5 py-2 min-h-[44px] sm:min-h-[40px] text-xs font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Successiva
      </button>
    </nav>
  );
}

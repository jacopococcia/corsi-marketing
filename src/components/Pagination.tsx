interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav aria-label="Paginazione risultati" className="mt-10 flex items-center justify-center gap-1.5">
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="px-3.5 py-2 min-h-[40px] text-xs font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Precedente
      </button>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          aria-current={page === currentPage ? 'page' : undefined}
          onClick={() => onPageChange(page)}
          className={`min-w-[40px] min-h-[40px] px-3 py-2 text-xs font-medium rounded-lg border tabular-nums transition-colors ${
            page === currentPage
              ? 'bg-[#0369A1] border-[#0369A1] text-white'
              : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#38BDF8]'
          }`}
        >
          {page}
        </button>
      ))}
      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="px-3.5 py-2 min-h-[40px] text-xs font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] hover:border-[#38BDF8] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Successiva
      </button>
    </nav>
  );
}

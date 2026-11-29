import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
}

export function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = 'items',
  onPageChange,
}: PaginationControlsProps) {
  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const getVisiblePages = (): (number | 'ellipsis')[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }
    if (currentPage <= 3) {
      return [1, 2, 3, 4, 'ellipsis', totalPages];
    }
    if (currentPage >= totalPages - 2) {
      return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
  };

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:px-5"
      style={{ boxShadow: 'var(--ct-shadow-card)' }}
    >
      <p className="text-xs font-medium text-slate-600 sm:text-sm">
        Showing <span className="font-semibold text-[#16243D]">{startItem}</span>–
        <span className="font-semibold text-[#16243D]">{endItem}</span> of{' '}
        <span className="font-semibold text-[#16243D]">{totalItems}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Prev</span>
        </button>

        <div className="hidden items-center gap-1 sm:flex">
          {getVisiblePages().map((page, index) =>
            page === 'ellipsis' ? (
              <span key={`ellipsis-${index}`} className="px-2 text-xs text-slate-400">
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                aria-current={page === currentPage ? 'page' : undefined}
                className={`inline-flex h-10 min-w-[40px] items-center justify-center rounded-xl px-2.5 text-sm font-semibold transition ${
                  page === currentPage
                    ? 'bg-[#0088EE] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#16243D]'
                }`}
              >
                {page}
              </button>
            ),
          )}
        </div>

        <span className="px-2 text-xs font-semibold text-slate-600 sm:hidden">
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
        >
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
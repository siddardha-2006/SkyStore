import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="sky-btn-ghost px-3 py-2 text-xs"
      >
        <ChevronLeft className="h-4 w-4" />
        Prev
      </button>
      <span className="px-3 py-1.5 text-sm text-sky-muted">
        Page <strong className="text-sky-text">{page}</strong> of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="sky-btn-ghost px-3 py-2 text-xs"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

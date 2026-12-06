import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  total?: number;
  pageSize?: number;
}

export function Pagination({ page, totalPages, onChange, total, pageSize }: PaginationProps) {
  if (totalPages <= 1) {
    return total != null ? (
      <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
        <span>{total === 0 ? 'No results' : `${total} ${total === 1 ? 'result' : 'results'}`}</span>
      </div>
    ) : null;
  }

  const start = pageSize ? (page - 1) * pageSize + 1 : null;
  const end = pageSize && total ? Math.min(page * pageSize, total) : null;

  return (
    <div className="flex items-center justify-between p-3 text-xs text-inkDim">
      <span>
        {total != null && start != null && end != null
          ? `${start}–${end} of ${total}`
          : `Page ${page} of ${totalPages}`}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className={cn(
            'h-8 w-8 inline-flex items-center justify-center rounded-md border border-line bg-white/60 hover:bg-accentSoft disabled:opacity-40 disabled:cursor-not-allowed',
          )}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 font-mono">{page}</span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className={cn(
            'h-8 w-8 inline-flex items-center justify-center rounded-md border border-line bg-white/60 hover:bg-accentSoft disabled:opacity-40 disabled:cursor-not-allowed',
          )}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

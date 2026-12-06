import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Status = 'live' | 'ending' | 'upcoming' | 'sold_out' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'active' | 'inactive';

const map: Record<Status, string> = {
  live: 'bg-successSoft text-success',
  ending: 'bg-warningSoft text-warning',
  upcoming: 'bg-blue-50 text-blue-700',
  sold_out: 'bg-accentSoft/60 text-inkDim',
  processing: 'bg-warningSoft text-warning',
  shipped: 'bg-blue-50 text-blue-700',
  delivered: 'bg-successSoft text-success',
  cancelled: 'bg-dangerSoft text-danger',
  active: 'bg-successSoft text-success',
  inactive: 'bg-accentSoft/60 text-inkDim',
};

interface PillProps {
  status: Status;
  label?: string;
  children?: ReactNode;
  className?: string;
}

export function Pill({ status, label, children, className }: PillProps) {
  const text = label ?? children ?? status;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 text-2xs font-medium rounded-md uppercase tracking-wide',
        map[status],
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          status === 'live' || status === 'delivered' || status === 'active' ? 'bg-success' : '',
          status === 'ending' || status === 'processing' ? 'bg-warning' : '',
          status === 'upcoming' || status === 'shipped' ? 'bg-blue-500' : '',
          status === 'cancelled' ? 'bg-danger' : '',
          status === 'sold_out' || status === 'inactive' ? 'bg-inkFaint' : '',
        )}
      />
      {text}
    </span>
  );
}

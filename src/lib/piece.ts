import type { AdminPieceDto, PieceStatusFilter } from '@/api/types';

export type PieceStatus = 'live' | 'ending' | 'upcoming' | 'sold_out';

export function computePieceStatus(p: Pick<AdminPieceDto, 'dropEndsSec' | 'inventory'>): PieceStatus {
  if (p.inventory <= 0) return 'sold_out';
  if (p.dropEndsSec <= 0) return 'sold_out';
  if (p.dropEndsSec < 3600) return 'ending';
  if (p.dropEndsSec > 86400) return 'upcoming';
  return 'live';
}

export const pieceStatusLabel: Record<PieceStatus, string> = {
  live: 'Live',
  ending: 'Ending',
  upcoming: 'Upcoming',
  sold_out: 'Sold out',
};

export const pieceStatusFilterOptions: Array<{ value: '' | PieceStatusFilter; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'live', label: 'Live' },
  { value: 'ending', label: 'Ending' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'sold_out', label: 'Sold out' },
];

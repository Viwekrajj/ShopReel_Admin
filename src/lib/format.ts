import { format, formatDistanceToNowStrict, formatDistanceStrict } from 'date-fns';

export function formatCurrency(value: number | null | undefined, currency = 'USD'): string {
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatDate(input: string | Date | null | undefined, pattern = 'MMM d, yyyy'): string {
  if (!input) return '—';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, pattern);
}

export function formatDateTime(input: string | Date | null | undefined): string {
  if (!input) return '—';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'MMM d, yyyy · h:mm a');
}

export function timeAgo(input: string | Date | null | undefined): string {
  if (!input) return '—';
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  return formatDistanceToNowStrict(d, { addSuffix: true });
}

export function secondsToTimeLeft(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) return 'Ended';
  const future = new Date(Date.now() + seconds * 1000);
  return formatDistanceStrict(future, new Date());
}

export function isoToDatetimeLocal(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function datetimeLocalToSecondsFromNow(value: string): number {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 0;
  return Math.max(0, Math.round((d.getTime() - Date.now()) / 1000));
}

export function greeting(name?: string | null): string {
  const h = new Date().getHours();
  const word = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  return name ? `Good ${word}, ${name.split(' ')[0]}.` : `Good ${word}.`;
}

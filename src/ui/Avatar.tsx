import { cn } from '@/lib/cn';

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  hue?: number | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizes = {
  sm: 'h-6 w-6 text-2xs',
  md: 'h-8 w-8 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-20 w-20 text-lg',
};

export function Avatar({ src, name, hue, size = 'md', className }: AvatarProps) {
  const initials = (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

  const bg = hue != null ? `hsl(${hue}, 60%, 88%)` : '#EDE9FE';
  const fg = hue != null ? `hsl(${hue}, 50%, 30%)` : '#6D28D9';

  if (src) {
    return (
      <img
        src={src}
        alt={name ?? ''}
        className={cn('rounded-full object-cover border border-line', sizes[size], className)}
      />
    );
  }
  return (
    <div
      className={cn(
        'rounded-full inline-flex items-center justify-center font-semibold border border-line shrink-0',
        sizes[size],
        className,
      )}
      style={{ background: bg, color: fg }}
    >
      {initials || '?'}
    </div>
  );
}

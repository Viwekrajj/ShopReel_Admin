import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

const tones: Record<Tone, string> = {
  neutral: 'bg-accentSoft/40 text-inkDim border-line',
  accent: 'bg-accentSoft text-accent border-accent/20',
  success: 'bg-successSoft text-success border-success/20',
  warning: 'bg-warningSoft text-warning border-warning/20',
  danger: 'bg-dangerSoft text-danger border-danger/20',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
};

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 text-2xs font-medium rounded-md border',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

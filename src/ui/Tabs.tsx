import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Tab {
  value: string;
  label: string;
  count?: number;
}

interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  tabs: Tab[];
  children?: ReactNode;
}

export function Tabs({ value, onChange, tabs, children }: TabsProps) {
  return (
    <div>
      <div className="border-b border-line flex items-end gap-1">
        {tabs.map((t) => {
          const active = t.value === value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => onChange(t.value)}
              className={cn(
                'px-4 h-10 text-sm font-medium transition-colors -mb-px border-b-2',
                active
                  ? 'text-accent border-accent'
                  : 'text-inkDim border-transparent hover:text-ink',
              )}
            >
              {t.label}
              {t.count != null ? (
                <span className={cn('ml-2 text-xs', active ? 'text-accent' : 'text-inkFaint')}>
                  {t.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {children ? <div className="pt-4">{children}</div> : null}
    </div>
  );
}

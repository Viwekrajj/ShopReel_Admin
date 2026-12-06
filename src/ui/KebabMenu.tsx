import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';

interface MenuItem {
  label: string;
  onClick: () => void;
  destructive?: boolean;
  icon?: ReactNode;
  disabled?: boolean;
}

interface KebabMenuProps {
  items: MenuItem[];
  align?: 'left' | 'right';
}

export function KebabMenu({ items, align = 'right' }: KebabMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="h-8 w-8 inline-flex items-center justify-center rounded-md text-inkDim hover:bg-accentSoft hover:text-ink"
        aria-label="More actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div
          className={cn(
            'absolute z-30 mt-1 w-44 bg-white rounded-md border border-line shadow-soft py-1',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item, i) => (
            <button
              key={i}
              type="button"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={cn(
                'w-full text-left px-3 py-1.5 text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed',
                item.destructive
                  ? 'text-danger hover:bg-dangerSoft/40'
                  : 'text-ink hover:bg-accentSoft',
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

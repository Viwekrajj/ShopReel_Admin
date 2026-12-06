import type { ReactNode, ThHTMLAttributes, TdHTMLAttributes, HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Table({ className, children, ...rest }: HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full text-sm border-collapse', className)} {...rest}>
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-accentSoft/40 text-inkDim uppercase text-2xs tracking-wider">
      {children}
    </thead>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

interface TRProps extends HTMLAttributes<HTMLTableRowElement> {
  hover?: boolean;
}

export function TR({ className, hover = true, children, ...rest }: TRProps) {
  return (
    <tr
      className={cn(
        'border-b border-line',
        hover && 'hover:bg-accentSoft/40 transition-colors',
        className,
      )}
      {...rest}
    >
      {children}
    </tr>
  );
}

export function TH({ className, children, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn('text-left font-medium px-4 py-2.5 whitespace-nowrap', className)}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TD({ className, children, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('px-4 py-3 text-ink align-middle', className)} {...rest}>
      {children}
    </td>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon ? <div className="mb-3 text-inkFaint">{icon}</div> : null}
      <p className="text-sm font-medium text-inkDim">{title}</p>
      {description ? <p className="text-xs text-inkFaint mt-1">{description}</p> : null}
    </div>
  );
}

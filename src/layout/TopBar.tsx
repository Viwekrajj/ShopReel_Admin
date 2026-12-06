import { useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { UserMenu } from './UserMenu';

const titleMap: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/pieces': 'Pieces',
  '/pieces/new': 'New Piece',
  '/makers': 'Makers',
  '/makers/new': 'New Maker',
  '/orders': 'Orders',
  '/users': 'Users',
  '/sellers': 'Sellers',
  '/admin-users': 'Admins',
  '/admin-users/new': 'New Admin',
  '/settings': 'Settings',
};

function resolveTitle(pathname: string) {
  if (titleMap[pathname]) return titleMap[pathname];
  if (pathname.startsWith('/pieces/')) return 'Edit Piece';
  if (pathname.startsWith('/makers/')) return 'Edit Maker';
  if (pathname.startsWith('/orders/')) return 'Order';
  if (pathname.startsWith('/users/')) return 'User';
  if (pathname.startsWith('/sellers/')) return 'Seller';
  if (pathname.startsWith('/admin-users/')) return 'Edit Admin';
  return 'ShopReel Admin';
}

export function TopBar({ onCommandK }: { onCommandK: () => void }) {
  const location = useLocation();
  const title = resolveTitle(location.pathname);
  const isMac = typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac');

  return (
    <header className="h-[56px] shrink-0 px-6 flex items-center justify-between border-b border-line bg-white/40 backdrop-blur">
      <h1 className="text-sm font-semibold text-ink">{title}</h1>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCommandK}
          className="hidden md:inline-flex items-center gap-2 h-9 px-3 rounded-md border border-line bg-white/60 text-xs text-inkFaint hover:bg-accentSoft/60"
        >
          <Search className="h-3.5 w-3.5" />
          Search anything…
          <span className="ml-2 font-mono text-2xs px-1.5 py-0.5 rounded bg-accentSoft text-accent">
            {isMac ? '⌘K' : 'Ctrl+K'}
          </span>
        </button>
        <UserMenu />
      </div>
    </header>
  );
}

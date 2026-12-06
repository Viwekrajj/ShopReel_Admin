import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Shirt, ShoppingBag, Users, Shield, Settings, Store } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/auth/AuthProvider';
import type { AdminRole } from '@/api/types';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles?: AdminRole[];
}

const items: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pieces', label: 'Pieces', icon: Shirt },
  { to: '/sellers', label: 'Sellers', icon: Store, roles: ['SUPERADMIN'] },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/admin-users', label: 'Admins', icon: Shield, roles: ['SUPERADMIN'] },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const { hasRole } = useAuth();
  return (
    <aside className="w-[240px] shrink-0 border-r border-line bg-white/60 backdrop-blur flex flex-col">
      <div className="px-5 h-[56px] flex items-center gap-2 border-b border-line">
        <div className="h-7 w-7 rounded-md bg-accent flex items-center justify-center">
          <span className="text-white font-bold text-sm font-mono">S</span>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold text-ink">ShopReel</span>
          <span className="text-2xs text-inkFaint uppercase tracking-wider">Admin</span>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {items.map((item) => {
          if (item.roles && !hasRole(item.roles)) return null;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 px-3 h-9 rounded-md text-sm transition-colors',
                  isActive
                    ? 'bg-accentSoft text-accent font-medium'
                    : 'text-inkDim hover:text-ink hover:bg-accentSoft/50',
                )
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
      <div className="px-5 py-4 border-t border-line text-2xs text-inkFaint">
        v0.1.0 · internal
      </div>
    </aside>
  );
}

import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Mail } from 'lucide-react';
import { Avatar } from '@/ui/Avatar';
import { Badge } from '@/ui/Badge';
import { Popover } from '@/ui/Popover';
import { useAuth } from '@/auth/AuthProvider';

export function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <Popover
      trigger={
        <button
          type="button"
          className="flex items-center gap-2 h-9 px-2 pl-2 rounded-md hover:bg-accentSoft/60 text-left"
        >
          <Avatar name={user.name} size="md" />
          <div className="hidden md:flex flex-col leading-tight">
            <span className="text-xs font-medium text-ink truncate max-w-[140px]">{user.name}</span>
            <Badge tone="accent" className="self-start mt-0.5">
              {user.role}
            </Badge>
          </div>
          <ChevronDown className="h-4 w-4 text-inkFaint" />
        </button>
      }
    >
      {(close) => (
        <div className="min-w-[220px]">
          <div className="px-3 py-2 border-b border-line">
            <p className="text-sm font-medium text-ink truncate">{user.name}</p>
            <p className="text-xs text-inkFaint flex items-center gap-1.5 mt-0.5">
              <Mail className="h-3 w-3" /> {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              close();
              logout();
              navigate('/login', { replace: true });
            }}
            className="w-full text-left px-3 py-2 text-sm text-ink hover:bg-accentSoft flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </Popover>
  );
}

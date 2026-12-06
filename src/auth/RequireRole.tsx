import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import type { AdminRole } from '@/api/types';
import { ForbiddenPage } from '@/pages/ForbiddenPage';

export function RequireRole({ roles, children }: { roles: AdminRole[]; children: ReactNode }) {
  const { hasRole } = useAuth();
  if (!hasRole(roles)) return <ForbiddenPage />;
  return <>{children}</>;
}

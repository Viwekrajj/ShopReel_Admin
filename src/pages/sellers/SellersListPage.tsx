import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Store, ChevronRight } from 'lucide-react';
import { Input } from '@/ui/Input';
import { Card } from '@/ui/Card';
import { Avatar } from '@/ui/Avatar';
import { Badge } from '@/ui/Badge';
import { Pill } from '@/ui/Pill';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { SkeletonRow } from '@/ui/Skeleton';
import { useAdminUsers, usePieces } from '@/api/hooks';
import { computePieceStatus } from '@/lib/piece';
import { formatDateTime } from '@/lib/format';
import type { AdminUserListItem } from '@/api/types';

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

interface SellerStats {
  total: number;
  live: number;
}

export function SellersListPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);

  const adminsQuery = useAdminUsers();
  // SUPERADMIN can see all pieces; this gives us the data to compute per-seller stats.
  const piecesQuery = usePieces({ size: 1000 });

  const sellers = useMemo(() => {
    const all = adminsQuery.data ?? [];
    // Only EDITORs are sellers. Case-insensitive in case the backend casing differs.
    const filtered = all.filter((a) => String(a.role).toUpperCase() === 'EDITOR');
    if (!debouncedQ) return filtered;
    const needle = debouncedQ.toLowerCase();
    return filtered.filter(
      (a) => a.name.toLowerCase().includes(needle) || a.email.toLowerCase().includes(needle),
    );
  }, [adminsQuery.data, debouncedQ]);

  const statsByOwner = useMemo(() => {
    const map = new Map<string, SellerStats>();
    (piecesQuery.data ?? []).forEach((p) => {
      if (!p.createdById) return;
      const cur = map.get(p.createdById) ?? { total: 0, live: 0 };
      cur.total += 1;
      if (computePieceStatus(p) === 'live') cur.live += 1;
      map.set(p.createdById, cur);
    });
    return map;
  }, [piecesQuery.data]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search sellers…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <p className="text-2xs text-inkFaint">
          Sellers are admin accounts with role <span className="font-mono">EDITOR</span>. Add one in Admins.
        </p>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR hover={false}>
              <TH className="w-[60px]" />
              <TH>Seller</TH>
              <TH>Email</TH>
              <TH>Role</TH>
              <TH>Status</TH>
              <TH className="text-right">Pieces</TH>
              <TH className="text-right">Live</TH>
              <TH className="text-right">Last login</TH>
              <TH className="w-[40px]" />
            </TR>
          </THead>
          <TBody>
            {adminsQuery.isLoading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={9} />)
              : sellers.map((s: AdminUserListItem) => {
                  const stats = statsByOwner.get(s.id) ?? { total: 0, live: 0 };
                  return (
                    <TR
                      key={s.id}
                      onClick={() => navigate(`/sellers/${s.id}`)}
                      className="cursor-pointer"
                    >
                      <TD>
                        <Avatar name={s.name} size="md" />
                      </TD>
                      <TD className="font-medium">{s.name}</TD>
                      <TD className="text-inkDim text-xs">{s.email}</TD>
                      <TD>
                        <Badge tone={s.role === 'SUPERADMIN' ? 'accent' : 'neutral'}>{s.role}</Badge>
                      </TD>
                      <TD>
                        <Pill status={s.active ? 'active' : 'inactive'}>
                          {s.active ? 'Active' : 'Disabled'}
                        </Pill>
                      </TD>
                      <TD className="text-right font-mono text-xs">
                        {piecesQuery.isLoading ? '…' : stats.total}
                      </TD>
                      <TD className="text-right font-mono text-xs">
                        {piecesQuery.isLoading ? '…' : stats.live}
                      </TD>
                      <TD className="text-right text-xs text-inkFaint font-mono">
                        {s.lastLoginAt ? formatDateTime(s.lastLoginAt) : '—'}
                      </TD>
                      <TD>
                        <ChevronRight className="h-4 w-4 text-inkFaint" />
                      </TD>
                    </TR>
                  );
                })}
          </TBody>
        </Table>
        {!adminsQuery.isLoading && sellers.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title="No sellers yet"
            description="Create an admin account with the EDITOR role to onboard a seller."
          />
        ) : null}
        <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
          <span>
            {sellers.length === 0
              ? 'No results'
              : `${sellers.length} ${sellers.length === 1 ? 'seller' : 'sellers'}`}
          </span>
        </div>
      </Card>
    </div>
  );
}

export default SellersListPage;

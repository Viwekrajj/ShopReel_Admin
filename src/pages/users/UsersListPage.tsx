import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users as UsersIcon, Eye } from 'lucide-react';
import { Input } from '@/ui/Input';
import { Card } from '@/ui/Card';
import { Avatar } from '@/ui/Avatar';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { KebabMenu } from '@/ui/KebabMenu';
import { SkeletonRow } from '@/ui/Skeleton';
import { useAppUsers } from '@/api/hooks';
import { formatDate } from '@/lib/format';

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function UsersListPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const filters = useMemo(() => ({ q: debouncedQ || undefined, size: 200 }), [debouncedQ]);
  const usersQuery = useAppUsers(filters);

  const items = usersQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search by user id…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR hover={false}>
              <TH className="w-[60px]" />
              <TH>Name</TH>
              <TH>Email</TH>
              <TH className="text-right">Saved</TH>
              <TH className="text-right">Hold</TH>
              <TH className="text-right">Orders</TH>
              <TH className="text-right">Joined</TH>
              <TH className="w-[60px]" />
            </TR>
          </THead>
          <TBody>
            {usersQuery.isLoading
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={8} />)
              : items.map((u) => (
                  <TR key={u.id} onClick={() => navigate(`/users/${u.id}`)} className="cursor-pointer">
                    <TD>
                      <Avatar name={u.name} size="md" />
                    </TD>
                    <TD className="font-medium font-mono text-xs">{u.name}</TD>
                    <TD className="text-inkDim text-xs">{u.email ?? '—'}</TD>
                    <TD className="text-right font-mono text-xs">{u.savedCount}</TD>
                    <TD className="text-right font-mono text-xs">{u.holdCount}</TD>
                    <TD className="text-right font-mono text-xs">{u.orderCount}</TD>
                    <TD className="text-right text-xs text-inkFaint font-mono">
                      {u.joinedAt ? formatDate(u.joinedAt) : '—'}
                    </TD>
                    <TD onClick={(e) => e.stopPropagation()}>
                      <KebabMenu
                        items={[
                          {
                            label: 'View',
                            icon: <Eye className="h-3.5 w-3.5" />,
                            onClick: () => navigate(`/users/${u.id}`),
                          },
                        ]}
                      />
                    </TD>
                  </TR>
                ))}
          </TBody>
        </Table>
        {!usersQuery.isLoading && items.length === 0 ? (
          <EmptyState icon={<UsersIcon className="h-6 w-6" />} title="No users match" />
        ) : null}
        <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
          <span>{items.length === 0 ? 'No results' : `${items.length} ${items.length === 1 ? 'user' : 'users'}`}</span>
        </div>
      </Card>
    </div>
  );
}

export default UsersListPage;

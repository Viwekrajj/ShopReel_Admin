import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/ui/Input';
import { Select } from '@/ui/Select';
import { Card } from '@/ui/Card';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { Pill } from '@/ui/Pill';
import { KebabMenu } from '@/ui/KebabMenu';
import { Popover } from '@/ui/Popover';
import { SkeletonRow } from '@/ui/Skeleton';
import { useOrders, useUpdateOrderStatus } from '@/api/hooks';
import { extractApiError } from '@/api/client';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useAuth } from '@/auth/AuthProvider';
import type { AdminOrderStatus } from '@/api/types';

const statusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const allStatuses: AdminOrderStatus[] = ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const orderToPill = (s: string) => {
  const upper = s.toUpperCase();
  return upper === 'PROCESSING'
    ? 'processing'
    : upper === 'SHIPPED'
      ? 'shipped'
      : upper === 'DELIVERED'
        ? 'delivered'
        : upper === 'CANCELLED'
          ? 'cancelled'
          : 'processing';
};

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function OrdersListPage() {
  const navigate = useNavigate();
  const { canEdit } = useAuth();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const debouncedQ = useDebounced(q);

  const filters = useMemo(
    () => ({
      userId: debouncedQ || undefined,
      status: status || undefined,
      from: from ? new Date(from).toISOString() : undefined,
      to: to ? new Date(to).toISOString() : undefined,
      size: 200,
    }),
    [debouncedQ, status, from, to],
  );

  const ordersQuery = useOrders(filters);
  const statusMutation = useUpdateOrderStatus();

  const items = ordersQuery.data ?? [];

  const onChangeStatus = async (id: string, next: AdminOrderStatus) => {
    try {
      await statusMutation.mutateAsync({ id, status: next });
      toast.success(`Order set to ${next}`);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search by user id…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="w-44">
          <Select options={statusOptions} value={status} onChange={(e) => setStatus(e.target.value)} />
        </div>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
        <span className="text-xs text-inkFaint">to</span>
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
      </div>

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR hover={false}>
              <TH>Order</TH>
              <TH>User</TH>
              <TH>Item</TH>
              <TH>Maker</TH>
              <TH className="text-right">Price</TH>
              <TH>Status</TH>
              <TH className="text-right">Placed</TH>
              <TH className="w-[60px]" />
            </TR>
          </THead>
          <TBody>
            {ordersQuery.isLoading
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={8} />)
              : items.map((o) => (
                  <TR key={o.id} onClick={() => navigate(`/orders/${o.id}`)} className="cursor-pointer">
                    <TD>
                      <span className="font-mono text-xs text-accent">{o.id.slice(0, 8)}</span>
                    </TD>
                    <TD>
                      <span className="font-mono text-xs text-inkDim">{o.userId.slice(0, 12)}</span>
                    </TD>
                    <TD className="text-sm truncate max-w-[200px]">{o.title}</TD>
                    <TD className="text-inkDim text-xs">{o.maker}</TD>
                    <TD className="text-right font-mono text-xs">{formatCurrency(o.price)}</TD>
                    <TD onClick={(e) => e.stopPropagation()}>
                      {canEdit ? (
                        <Popover
                          align="left"
                          trigger={
                            <button type="button" className="cursor-pointer">
                              <Pill status={orderToPill(o.status)}>{o.status}</Pill>
                            </button>
                          }
                        >
                          {(close) => (
                            <div className="py-1">
                              {allStatuses.map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => {
                                    close();
                                    if (s !== o.status.toUpperCase()) onChangeStatus(o.id, s);
                                  }}
                                  className={cn(
                                    'w-full text-left px-3 py-1.5 text-sm hover:bg-accentSoft flex items-center justify-between',
                                    s === o.status.toUpperCase() && 'text-accent font-medium bg-accentSoft/40',
                                  )}
                                >
                                  {s}
                                  {s === o.status.toUpperCase() ? <span className="text-2xs">current</span> : null}
                                </button>
                              ))}
                            </div>
                          )}
                        </Popover>
                      ) : (
                        <Pill status={orderToPill(o.status)}>{o.status}</Pill>
                      )}
                    </TD>
                    <TD
                      className="text-right text-xs text-inkFaint font-mono"
                      title={o.createdAt ?? ''}
                    >
                      {o.createdAt ? formatDateTime(o.createdAt) : '—'}
                    </TD>
                    <TD onClick={(e) => e.stopPropagation()}>
                      <KebabMenu
                        items={[
                          {
                            label: 'View',
                            icon: <Eye className="h-3.5 w-3.5" />,
                            onClick: () => navigate(`/orders/${o.id}`),
                          },
                        ]}
                      />
                    </TD>
                  </TR>
                ))}
          </TBody>
        </Table>
        {!ordersQuery.isLoading && items.length === 0 ? (
          <EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="No orders match" />
        ) : null}
        <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
          <span>{items.length === 0 ? 'No results' : `${items.length} ${items.length === 1 ? 'order' : 'orders'}`}</span>
        </div>
      </Card>
    </div>
  );
}

export default OrdersListPage;

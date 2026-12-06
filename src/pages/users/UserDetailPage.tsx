import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/ui/Card';
import { Avatar } from '@/ui/Avatar';
import { Tabs } from '@/ui/Tabs';
import { Skeleton } from '@/ui/Skeleton';
import { Pill } from '@/ui/Pill';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { useAppUser } from '@/api/hooks';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import type { AdminOrderStatus } from '@/api/types';

const orderToPill = (s: string) => {
  const upper = s.toUpperCase() as AdminOrderStatus;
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

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const userQuery = useAppUser(id);
  const [tab, setTab] = useState('overview');

  if (userQuery.isLoading || !userQuery.data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const u = userQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/users" className="text-xs text-inkDim hover:text-accent inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to users
        </Link>
      </div>

      <Card className="p-6">
        <div className="flex items-start gap-4">
          <Avatar name={u.name} size="xl" />
          <div className="flex-1">
            <h1 className="text-xl font-semibold text-ink font-mono">{u.name}</h1>
            <p className="text-xs text-inkFaint mt-1">{u.email ?? 'no email on file'}</p>
            <p className="text-xs text-inkFaint mt-1 font-mono">
              Joined {u.joinedAt ? formatDate(u.joinedAt) : '—'}
            </p>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-2xs text-inkFaint uppercase">Saved</p>
              <p className="font-mono text-lg text-ink">{u.savedCount}</p>
            </div>
            <div>
              <p className="text-2xs text-inkFaint uppercase">Hold</p>
              <p className="font-mono text-lg text-ink">{u.holdCount}</p>
            </div>
            <div>
              <p className="text-2xs text-inkFaint uppercase">Orders</p>
              <p className="font-mono text-lg text-ink">{u.orderCount}</p>
            </div>
            <div>
              <p className="text-2xs text-inkFaint uppercase">Lifetime</p>
              <p className="font-mono text-lg text-ink">{formatCurrency(u.lifetimeRevenue)}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="px-2">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'overview', label: 'Overview' },
              { value: 'orders', label: 'Recent orders', count: u.recentOrders.length },
            ]}
          />
        </div>
        <div>
          {tab === 'overview' ? (
            <div className="px-5 py-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-2xs text-inkFaint uppercase">User ID</p>
                <p className="text-sm font-mono text-ink mt-1 truncate">{u.id}</p>
              </div>
              <div>
                <p className="text-2xs text-inkFaint uppercase">Joined</p>
                <p className="text-sm font-mono text-ink mt-1">{u.joinedAt ? formatDate(u.joinedAt) : '—'}</p>
              </div>
              <div>
                <p className="text-2xs text-inkFaint uppercase">Saved · Hold</p>
                <p className="text-sm font-mono text-ink mt-1">
                  {u.savedCount} · {u.holdCount}
                </p>
              </div>
              <div>
                <p className="text-2xs text-inkFaint uppercase">Lifetime</p>
                <p className="text-sm font-mono text-ink mt-1">{formatCurrency(u.lifetimeRevenue)}</p>
              </div>
            </div>
          ) : null}
          {tab === 'orders' ? (
            u.recentOrders.length === 0 ? (
              <EmptyState title="No orders" />
            ) : (
              <Table>
                <THead>
                  <TR hover={false}>
                    <TH>Order</TH>
                    <TH>Item</TH>
                    <TH>Maker</TH>
                    <TH className="text-right">Price</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Placed</TH>
                  </TR>
                </THead>
                <TBody>
                  {u.recentOrders.map((o) => (
                    <TR key={o.id}>
                      <TD>
                        <Link to={`/orders/${o.id}`} className="font-mono text-xs text-accent hover:underline">
                          {o.id.slice(0, 8)}
                        </Link>
                      </TD>
                      <TD className="text-xs truncate max-w-[200px]">{o.title}</TD>
                      <TD className="text-inkDim text-xs">{o.maker}</TD>
                      <TD className="text-right font-mono text-xs">{formatCurrency(o.price)}</TD>
                      <TD>
                        <Pill status={orderToPill(o.status)}>{o.status}</Pill>
                      </TD>
                      <TD className="text-right text-xs text-inkFaint font-mono">
                        {o.createdAt ? formatDateTime(o.createdAt) : '—'}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )
          ) : null}
        </div>
      </Card>
    </div>
  );
}

export default UserDetailPage;

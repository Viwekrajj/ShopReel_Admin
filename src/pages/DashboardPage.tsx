import { Link } from 'react-router-dom';
import { Eye, Hammer, Users as UsersIcon } from 'lucide-react';
import { useAuth } from '@/auth/AuthProvider';
import { useDashboard, useOrders, usePieces } from '@/api/hooks';
import { Card, CardHeader } from '@/ui/Card';
import { Skeleton } from '@/ui/Skeleton';
import { Pill } from '@/ui/Pill';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { greeting, formatCurrency, formatNumber, timeAgo, secondsToTimeLeft } from '@/lib/format';
import { computePieceStatus, pieceStatusLabel } from '@/lib/piece';
import type { AdminOrderStatus } from '@/api/types';

const orderStatusToPill = (s: string) => {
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

interface KpiProps {
  label: string;
  value: string;
  hint?: string;
}

function Kpi({ label, value, hint }: KpiProps) {
  return (
    <Card className="p-5">
      <p className="text-2xs uppercase tracking-wider text-inkFaint">{label}</p>
      <p className="text-2xl font-mono font-semibold text-ink mt-2">{value}</p>
      {hint ? <p className="text-xs text-inkFaint mt-2">{hint}</p> : null}
    </Card>
  );
}

function KpiSkeleton() {
  return (
    <Card className="p-5">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-7 w-24 mt-3" />
      <Skeleton className="h-3 w-16 mt-3" />
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const dashboardQuery = useDashboard();
  const recentOrdersQuery = useOrders({ size: 10 });
  // Non-superadmins only see their own pieces.
  const endingPiecesQuery = usePieces({
    status: 'ending',
    size: 5,
    createdById: user?.role === 'SUPERADMIN' ? undefined : user?.id,
  });

  const d = dashboardQuery.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-ink">{greeting(user?.name)}</h1>
        <p className="text-sm text-inkDim mt-1">Here's what's happening on ShopReel right now.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {!d ? (
          <>
            <KpiSkeleton />
            <KpiSkeleton />
            <KpiSkeleton />
            <KpiSkeleton />
          </>
        ) : (
          <>
            <Kpi
              label="Pieces Live"
              value={formatNumber(d.pieces.live)}
              hint={`${d.pieces.total} total · ${d.pieces.endingSoon} ending`}
            />
            <Kpi label="Ending Soon" value={formatNumber(d.pieces.endingSoon)} hint={`${d.pieces.upcoming} upcoming`} />
            <Kpi
              label="Today's Orders"
              value={formatNumber(d.orders.todayCount)}
              hint={`${d.orders.totalCount} all-time`}
            />
            <Kpi
              label="Today's Revenue"
              value={formatCurrency(d.orders.todayRevenue)}
              hint={`${d.watchingRightNow} watching`}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-2xs uppercase tracking-wider text-inkFaint inline-flex items-center gap-1.5">
            <Hammer className="h-3 w-3" /> Makers
          </p>
          <div className="text-xl font-mono font-semibold text-ink mt-2">
            {d ? formatNumber(d.makers.total) : <Skeleton className="h-7 w-16" />}
          </div>
          <p className="text-xs text-inkFaint mt-1">
            {d ? `${d.makers.withLivePieces} with live pieces` : ' '}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-2xs uppercase tracking-wider text-inkFaint inline-flex items-center gap-1.5">
            <UsersIcon className="h-3 w-3" /> Users
          </p>
          <div className="text-xl font-mono font-semibold text-ink mt-2">
            {d ? formatNumber(d.users.total) : <Skeleton className="h-7 w-16" />}
          </div>
          <p className="text-xs text-inkFaint mt-1">
            {d ? `${d.users.newThisWeek} new this week` : ' '}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-2xs uppercase tracking-wider text-inkFaint inline-flex items-center gap-1.5">
            <Eye className="h-3 w-3" /> Watching now
          </p>
          <div className="text-xl font-mono font-semibold text-ink mt-2">
            {d ? formatNumber(d.watchingRightNow) : <Skeleton className="h-7 w-16" />}
          </div>
          <p className="text-xs text-inkFaint mt-1">
            {d
              ? `${Object.entries(d.orders.byStatus)
                  .map(([k, v]) => `${k.toLowerCase()} ${v}`)
                  .join(' · ')}`
              : ' '}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Recent Orders" description="Last 10 orders" />
          {recentOrdersQuery.isLoading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !recentOrdersQuery.data || recentOrdersQuery.data.length === 0 ? (
            <EmptyState title="No orders yet" />
          ) : (
            <Table>
              <THead>
                <TR hover={false}>
                  <TH>Order</TH>
                  <TH>User</TH>
                  <TH>Item</TH>
                  <TH className="text-right">Price</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Placed</TH>
                </TR>
              </THead>
              <TBody>
                {recentOrdersQuery.data.slice(0, 10).map((o) => (
                  <TR key={o.id}>
                    <TD>
                      <Link to={`/orders/${o.id}`} className="font-mono text-xs text-accent hover:underline">
                        {o.id.slice(0, 8)}
                      </Link>
                    </TD>
                    <TD className="text-inkDim text-xs font-mono">{o.userId.slice(0, 8)}</TD>
                    <TD className="text-xs truncate max-w-[180px]">{o.title}</TD>
                    <TD className="text-right font-mono text-xs">{formatCurrency(o.price)}</TD>
                    <TD>
                      <Pill status={orderStatusToPill(o.status)}>{o.status}</Pill>
                    </TD>
                    <TD className="text-right text-xs text-inkFaint" title={o.createdAt ?? ''}>
                      {timeAgo(o.createdAt)}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title="Pieces ending soon" description="Drops within the next hour" />
          {endingPiecesQuery.isLoading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !endingPiecesQuery.data || endingPiecesQuery.data.length === 0 ? (
            <EmptyState title="Nothing ending soon" />
          ) : (
            <ul className="divide-y divide-line">
              {endingPiecesQuery.data.slice(0, 5).map((p) => {
                const status = computePieceStatus(p);
                return (
                  <li key={p.id} className="px-5 py-3 flex items-center gap-3 hover:bg-accentSoft/30">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt=""
                        className="h-10 w-10 rounded-md object-cover border border-line"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-md bg-accentSoft border border-line flex items-center justify-center">
                        <span className="text-2xs font-mono text-accent">{p.tag}</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/pieces/${p.id}`}
                        className="text-sm font-medium text-ink hover:text-accent block truncate"
                      >
                        {p.title}
                      </Link>
                      <p className="text-xs text-inkFaint truncate font-mono">maker {p.makerId.slice(0, 8)}</p>
                    </div>
                    <Pill status={status}>{pieceStatusLabel[status]}</Pill>
                    <span className="text-xs text-inkDim font-mono w-20 text-right">
                      {secondsToTimeLeft(p.dropEndsSec)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

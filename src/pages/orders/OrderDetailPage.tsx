import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { Pill } from '@/ui/Pill';
import { Skeleton } from '@/ui/Skeleton';
import { Popover } from '@/ui/Popover';
import { useOrder, useUpdateOrderStatus } from '@/api/hooks';
import { extractApiError } from '@/api/client';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useAuth } from '@/auth/AuthProvider';
import type { AdminOrderStatus } from '@/api/types';

const allStatuses: AdminOrderStatus[] = ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const timeline: AdminOrderStatus[] = ['PROCESSING', 'SHIPPED', 'DELIVERED'];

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

const stepIndex = (s: string) => timeline.indexOf(s.toUpperCase() as AdminOrderStatus);

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { canEdit } = useAuth();
  const orderQuery = useOrder(id);
  const statusMutation = useUpdateOrderStatus();

  const onChangeStatus = async (next: AdminOrderStatus) => {
    if (!id || !orderQuery.data) return;
    try {
      await statusMutation.mutateAsync({ id, status: next });
      toast.success(`Order set to ${next}`);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  if (orderQuery.isLoading || !orderQuery.data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const o = orderQuery.data;
  const currentIdx = stepIndex(o.status);
  const isCancelled = o.status.toUpperCase() === 'CANCELLED';

  return (
    <div className="space-y-6">
      <div>
        <Link to="/orders" className="text-xs text-inkDim hover:text-accent inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
        </Link>
        <div className="mt-1 flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-semibold text-ink font-mono">{o.id}</h1>
          <Pill status={orderToPill(o.status)}>{o.status}</Pill>
          {o.createdAt ? (
            <span className="text-xs text-inkFaint">placed {formatDateTime(o.createdAt)}</span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Items" description={`${o.lineItems.length} line item${o.lineItems.length === 1 ? '' : 's'}`} />
          <ul className="divide-y divide-line">
            {o.lineItems.map((item, i) => (
              <li key={i} className="px-5 py-3 flex items-center gap-3">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="h-12 w-12 rounded-md object-cover border border-line"
                  />
                ) : (
                  <div
                    className="h-12 w-12 rounded-md border border-line"
                    style={{ background: `hsl(${item.hue}, 60%, 88%)` }}
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{item.title}</p>
                  <p className="text-xs text-inkFaint truncate">{item.maker}</p>
                </div>
                <span className="font-mono text-sm text-ink">{formatCurrency(item.price)}</span>
              </li>
            ))}
          </ul>
          <div className="px-5 py-3 border-t border-line flex items-center justify-between">
            <span className="text-sm font-medium text-inkDim">Total</span>
            <span className="font-mono text-base font-semibold text-ink">{formatCurrency(o.total)}</span>
          </div>
        </Card>

        <Card>
          <CardHeader title="Customer" />
          <div className="p-5 space-y-3">
            <div>
              <p className="text-2xs uppercase tracking-wider text-inkFaint">User ID</p>
              <p className="text-sm font-mono text-ink mt-1 truncate">{o.user.userId}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-2xs uppercase tracking-wider text-inkFaint">Joined</p>
                <p className="text-sm font-mono text-ink mt-1">{o.user.joinedAt ? formatDate(o.user.joinedAt) : '—'}</p>
              </div>
              <div>
                <p className="text-2xs uppercase tracking-wider text-inkFaint">Total orders</p>
                <p className="text-sm font-mono text-ink mt-1">{o.user.totalOrders}</p>
              </div>
            </div>
            <div>
              <p className="text-2xs uppercase tracking-wider text-inkFaint">Lifetime revenue</p>
              <p className="text-sm font-mono text-ink mt-1">{formatCurrency(o.user.lifetimeRevenue)}</p>
            </div>
            <Link to={`/users/${o.user.userId}`} className="text-xs text-accent hover:underline inline-block mt-2">
              View profile →
            </Link>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Timeline"
          action={
            canEdit ? (
              <Popover
                trigger={
                  <Button variant="secondary" size="sm" loading={statusMutation.isPending}>
                    Update status
                  </Button>
                }
              >
                {(close) => (
                  <div className="py-1 min-w-[160px]">
                    {allStatuses.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          close();
                          if (s !== o.status.toUpperCase()) onChangeStatus(s);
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
            ) : null
          }
        />
        <div className="p-5">
          {isCancelled ? (
            <div className="text-sm text-danger">This order was cancelled.</div>
          ) : (
            <ol className="flex items-center gap-3">
              {timeline.map((step, i) => {
                const reached = i <= currentIdx;
                const isLast = i === timeline.length - 1;
                return (
                  <li key={step} className="flex-1 flex items-center gap-3">
                    <div className="flex flex-col items-center">
                      <div
                        className={cn(
                          'h-7 w-7 rounded-full border-2 flex items-center justify-center text-2xs font-mono',
                          reached
                            ? 'bg-accent border-accent text-white'
                            : 'bg-white border-line text-inkFaint',
                        )}
                      >
                        {i + 1}
                      </div>
                      <span className={cn('text-2xs uppercase tracking-wider mt-1', reached ? 'text-ink' : 'text-inkFaint')}>
                        {step}
                      </span>
                    </div>
                    {!isLast ? (
                      <div className={cn('h-0.5 flex-1', reached && i < currentIdx ? 'bg-accent' : 'bg-line')} />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </Card>

      <div>
        <Button variant="ghost" onClick={() => navigate('/orders')}>
          Close
        </Button>
      </div>
    </div>
  );
}

export default OrderDetailPage;

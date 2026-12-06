import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Pencil, Shield, Video } from 'lucide-react';
import { Button } from '@/ui/Button';
import { Card, CardHeader } from '@/ui/Card';
import { Avatar } from '@/ui/Avatar';
import { Badge } from '@/ui/Badge';
import { Pill } from '@/ui/Pill';
import { Skeleton, SkeletonRow } from '@/ui/Skeleton';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { useAdminUser, useAllMakers, usePieces } from '@/api/hooks';
import { computePieceStatus, pieceStatusLabel } from '@/lib/piece';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { useMemo } from 'react';

export function SellerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const sellerQuery = useAdminUser(id);
  const piecesQuery = usePieces({ createdById: id, size: 500 });
  const makersQuery = useAllMakers();

  const makerNameById = useMemo(() => {
    const map = new Map<string, string>();
    (makersQuery.data ?? []).forEach((m) => map.set(m.id, m.name));
    return map;
  }, [makersQuery.data]);

  // Backend should filter by createdById; client-side filter as safety in case it doesn't.
  const items = (piecesQuery.data ?? []).filter((p) => p.createdById === id);

  const stats = useMemo(() => {
    let live = 0;
    let ending = 0;
    let upcoming = 0;
    let soldOut = 0;
    let totalRevenue = 0;
    items.forEach((p) => {
      const s = computePieceStatus(p);
      if (s === 'live') live += 1;
      if (s === 'ending') ending += 1;
      if (s === 'upcoming') upcoming += 1;
      if (s === 'sold_out') soldOut += 1;
      // Rough revenue estimate: price × (total - inventory).
      totalRevenue += p.price * Math.max(0, p.total - p.inventory);
    });
    return { live, ending, upcoming, soldOut, total: items.length, totalRevenue };
  }, [items]);

  if (sellerQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!sellerQuery.data) {
    return (
      <Card className="p-12 text-center">
        <p className="text-base font-semibold text-ink">Seller not found</p>
        <Link to="/sellers" className="text-xs text-accent hover:underline mt-2 inline-block">
          Back to sellers
        </Link>
      </Card>
    );
  }

  const s = sellerQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/sellers" className="text-xs text-inkDim hover:text-accent inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sellers
        </Link>
      </div>

      <Card className="p-6">
        <div className="flex items-start gap-4">
          <Avatar name={s.name} size="xl" />
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-ink">{s.name}</h1>
              <Badge tone={s.role === 'SUPERADMIN' ? 'accent' : 'neutral'}>{s.role}</Badge>
              <Pill status={s.active ? 'active' : 'inactive'}>
                {s.active ? 'Active' : 'Disabled'}
              </Pill>
            </div>
            <p className="text-xs text-inkFaint flex items-center gap-1.5 mt-1">
              <Mail className="h-3 w-3" /> {s.email}
            </p>
            <p className="text-xs text-inkFaint mt-1 font-mono">
              Last login: {s.lastLoginAt ? formatDateTime(s.lastLoginAt) : 'never'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Shield className="h-3.5 w-3.5" />}
              onClick={() => navigate(`/admin-users/${s.id}`)}
            >
              Manage account
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-4">
          <p className="text-2xs uppercase tracking-wider text-inkFaint">Total pieces</p>
          <p className="text-xl font-mono font-semibold text-ink mt-1">{stats.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xs uppercase tracking-wider text-inkFaint">Live</p>
          <p className="text-xl font-mono font-semibold text-success mt-1">{stats.live}</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xs uppercase tracking-wider text-inkFaint">Ending</p>
          <p className="text-xl font-mono font-semibold text-warning mt-1">{stats.ending}</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xs uppercase tracking-wider text-inkFaint">Sold out</p>
          <p className="text-xl font-mono font-semibold text-inkDim mt-1">{stats.soldOut}</p>
        </Card>
        <Card className="p-4">
          <p className="text-2xs uppercase tracking-wider text-inkFaint">Est. revenue</p>
          <p className="text-xl font-mono font-semibold text-ink mt-1">{formatCurrency(stats.totalRevenue)}</p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader
          title="Pieces"
          description={`Pieces created by ${s.name}`}
          action={
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => navigate(`/pieces?createdBy=${s.id}`)}
            >
              Open in pieces
            </Button>
          }
        />
        <Table>
          <THead>
            <TR hover={false}>
              <TH className="w-[60px]">Image</TH>
              <TH>Title</TH>
              <TH>Maker</TH>
              <TH>Tag</TH>
              <TH className="text-right">Price</TH>
              <TH className="text-right">Inventory</TH>
              <TH>Drop</TH>
            </TR>
          </THead>
          <TBody>
            {piecesQuery.isLoading
              ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={7} />)
              : items.map((p) => {
                  const status = computePieceStatus(p);
                  return (
                    <TR
                      key={p.id}
                      onClick={() => navigate(`/pieces/${p.id}`)}
                      className="cursor-pointer"
                    >
                      <TD>
                        <div className="relative h-10 w-10">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt=""
                              className="h-10 w-10 rounded-md object-cover border border-line"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-md bg-accentSoft/60 border border-line flex items-center justify-center">
                              <span className="text-2xs font-mono text-accent">{p.tag}</span>
                            </div>
                          )}
                          {p.videos && p.videos.length > 0 ? (
                            <span className="absolute -top-1 -right-1 inline-flex items-center gap-0.5 px-1 py-0.5 text-2xs font-mono bg-accent text-white rounded shadow-soft">
                              <Video className="h-2.5 w-2.5" />
                              {p.videos.length}
                            </span>
                          ) : null}
                        </div>
                      </TD>
                      <TD className="font-medium">{p.title}</TD>
                      <TD className="text-inkDim text-xs">
                        {makerNameById.get(p.makerId) ?? p.makerId.slice(0, 8)}
                      </TD>
                      <TD>
                        <span className="font-mono text-2xs px-1.5 py-0.5 rounded bg-accentSoft text-accent">
                          {p.tag}
                        </span>
                      </TD>
                      <TD className="text-right font-mono text-xs">{formatCurrency(p.price)}</TD>
                      <TD className="text-right font-mono text-xs">
                        {p.inventory}/{p.total}
                      </TD>
                      <TD>
                        <Pill status={status}>{pieceStatusLabel[status]}</Pill>
                      </TD>
                    </TR>
                  );
                })}
          </TBody>
        </Table>
        {!piecesQuery.isLoading && items.length === 0 ? (
          <EmptyState
            title="No pieces yet"
            description={`${s.name} hasn't uploaded any pieces.`}
          />
        ) : null}
      </Card>
    </div>
  );
}

export default SellerDetailPage;

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Shirt, Video, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Select } from '@/ui/Select';
import { Card } from '@/ui/Card';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { Pill } from '@/ui/Pill';
import { KebabMenu } from '@/ui/KebabMenu';
import { ConfirmModal } from '@/ui/Modal';
import { SkeletonRow } from '@/ui/Skeleton';
import { usePieces, useAllMakers, useDeletePiece } from '@/api/hooks';
import { formatCurrency } from '@/lib/format';
import { extractApiError } from '@/api/client';
import { computePieceStatus, pieceStatusFilterOptions, pieceStatusLabel } from '@/lib/piece';
import { useAuth } from '@/auth/AuthProvider';
import { canDeletePiece, canEditPiece, canViewPiece, isSuperadmin } from '@/lib/pieceOwnership';
import type { AdminPieceDto, PieceStatusFilter } from '@/api/types';

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function PiecesListPage() {
  const navigate = useNavigate();
  const { user, canEdit } = useAuth();
  const superadmin = isSuperadmin(user);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'' | PieceStatusFilter>('');
  const [makerId, setMakerId] = useState('');
  const [scope, setScope] = useState<'mine' | 'all'>(superadmin ? 'all' : 'mine');
  const debouncedQ = useDebounced(q);

  const filters = useMemo(
    () => ({
      q: debouncedQ || undefined,
      status: status || undefined,
      makerId: makerId || undefined,
      // Always send the createdById filter for non-superadmins so the backend can scope queries.
      // For superadmins, only send it when they explicitly toggle "Mine".
      createdById:
        superadmin && scope === 'all'
          ? undefined
          : superadmin && scope === 'mine'
            ? user?.id
            : user?.id,
      size: 200,
    }),
    [debouncedQ, status, makerId, superadmin, scope, user?.id],
  );

  const piecesQuery = usePieces(filters);
  const makersQuery = useAllMakers();
  const deletePiece = useDeletePiece();

  const [toDelete, setToDelete] = useState<AdminPieceDto | null>(null);

  const makerOptions = useMemo(
    () => [
      { value: '', label: 'All makers' },
      ...(makersQuery.data ?? []).map((m) => ({ value: m.id, label: m.name })),
    ],
    [makersQuery.data],
  );

  const makerNameById = useMemo(() => {
    const map = new Map<string, string>();
    (makersQuery.data ?? []).forEach((m) => map.set(m.id, m.name));
    return map;
  }, [makersQuery.data]);

  // Client-side belt-and-braces filter so non-superadmins never see other users' pieces
  // even if the backend forgot to filter.
  const items = useMemo(() => {
    const all = piecesQuery.data ?? [];
    if (superadmin) {
      return scope === 'mine' ? all.filter((p) => p.createdById === user?.id) : all;
    }
    return all.filter((p) => canViewPiece(user, p));
  }, [piecesQuery.data, superadmin, scope, user]);

  const onConfirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deletePiece.mutateAsync(toDelete.id);
      toast.success(`Deleted "${toDelete.title}"`);
      setToDelete(null);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-3xl">
          <div className="flex-1 max-w-sm">
            <Input
              placeholder="Search pieces…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="w-44">
            <Select
              options={pieceStatusFilterOptions.map((o) => ({ value: o.value, label: o.label }))}
              value={status}
              onChange={(e) => setStatus(e.target.value as '' | PieceStatusFilter)}
            />
          </div>
          <div className="w-52">
            <Select options={makerOptions} value={makerId} onChange={(e) => setMakerId(e.target.value)} />
          </div>
          {superadmin ? (
            <div className="inline-flex rounded-md border border-line bg-white/60 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 h-8 rounded ${
                  scope === 'all' ? 'bg-accent text-white' : 'text-inkDim hover:text-ink'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`px-3 h-8 rounded ${
                  scope === 'mine' ? 'bg-accent text-white' : 'text-inkDim hover:text-ink'
                }`}
              >
                Mine
              </button>
            </div>
          ) : null}
        </div>
        {canEdit ? (
          <Button onClick={() => navigate('/pieces/new')} leftIcon={<Plus className="h-4 w-4" />}>
            New Piece
          </Button>
        ) : null}
      </div>

      {!superadmin ? (
        <p className="text-2xs text-inkFaint inline-flex items-center gap-1.5">
          <Lock className="h-3 w-3" /> Showing only pieces you created. SUPERADMIN can see and manage all pieces.
        </p>
      ) : null}

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR hover={false}>
              <TH className="w-[60px]">Image</TH>
              <TH>Title</TH>
              <TH>Maker</TH>
              {superadmin ? <TH>Owner</TH> : null}
              <TH>Tag</TH>
              <TH className="text-right">Price</TH>
              <TH>Sizes</TH>
              <TH className="text-right">Inventory</TH>
              <TH>Drop</TH>
              <TH className="w-[60px]" />
            </TR>
          </THead>
          <TBody>
            {piecesQuery.isLoading
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={superadmin ? 10 : 9} />)
              : items.map((p) => {
                  const computedStatus = computePieceStatus(p);
                  const editable = canEditPiece(user, p);
                  const deletable = canDeletePiece(user, p);
                  return (
                    <TR key={p.id} onClick={() => navigate(`/pieces/${p.id}`)} className="cursor-pointer">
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
                            <span
                              className="absolute -top-1 -right-1 inline-flex items-center gap-0.5 px-1 py-0.5 text-2xs font-mono bg-accent text-white rounded shadow-soft"
                              title={`${p.videos.length} reel${p.videos.length === 1 ? '' : 's'}`}
                            >
                              <Video className="h-2.5 w-2.5" />
                              {p.videos.length}
                            </span>
                          ) : null}
                        </div>
                      </TD>
                      <TD className="font-medium">{p.title}</TD>
                      <TD className="text-inkDim text-xs">{makerNameById.get(p.makerId) ?? p.makerId.slice(0, 8)}</TD>
                      {superadmin ? (
                        <TD className="text-xs">
                          {p.createdById ? (
                            <span
                              className={
                                p.createdById === user?.id
                                  ? 'inline-flex items-center px-1.5 py-0.5 rounded bg-accentSoft text-accent text-2xs font-medium'
                                  : 'text-inkDim font-mono text-2xs'
                              }
                              title={p.createdById}
                            >
                              {p.createdByName ??
                                (p.createdById === user?.id ? 'you' : p.createdById.slice(0, 8))}
                            </span>
                          ) : (
                            <span className="text-inkFaint">—</span>
                          )}
                        </TD>
                      ) : null}
                      <TD>
                        <span className="font-mono text-2xs px-1.5 py-0.5 rounded bg-accentSoft text-accent">
                          {p.tag}
                        </span>
                      </TD>
                      <TD className="text-right font-mono text-xs">{formatCurrency(p.price)}</TD>
                      <TD className="text-xs">
                        {p.sizes && p.sizes.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {p.sizes.map((s, i) => (
                              <span
                                key={`${s.size}-${i}`}
                                className="font-mono text-2xs px-1.5 py-0.5 rounded border border-line bg-white/60"
                                title={`${s.size}: ${s.inventory} of ${s.total}`}
                              >
                                {s.size === 'ONE_SIZE' ? 'OS' : s.size}·{s.inventory}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-inkFaint">—</span>
                        )}
                      </TD>
                      <TD className="text-right font-mono text-xs">
                        {p.inventory}/{p.total}
                      </TD>
                      <TD>
                        <Pill status={computedStatus}>{pieceStatusLabel[computedStatus]}</Pill>
                      </TD>
                      <TD onClick={(e) => e.stopPropagation()}>
                        <KebabMenu
                          items={[
                            {
                              label: editable ? 'Edit' : 'View',
                              icon: <Pencil className="h-3.5 w-3.5" />,
                              onClick: () => navigate(`/pieces/${p.id}`),
                              disabled: !canEdit && !superadmin,
                            },
                            {
                              label: 'Delete',
                              icon: <Trash2 className="h-3.5 w-3.5" />,
                              destructive: true,
                              disabled: !deletable,
                              onClick: () => setToDelete(p),
                            },
                          ]}
                        />
                      </TD>
                    </TR>
                  );
                })}
          </TBody>
        </Table>
        {!piecesQuery.isLoading && items.length === 0 ? (
          <EmptyState
            icon={<Shirt className="h-6 w-6" />}
            title={superadmin && scope === 'mine' ? "You haven't created any pieces yet" : 'No pieces match'}
            description={
              !superadmin
                ? 'Pieces you create will appear here. Click "+ New Piece" to add one.'
                : q || status || makerId
                  ? 'Try clearing filters'
                  : 'Add your first piece to get started'
            }
          />
        ) : null}
        <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
          <span>{items.length === 0 ? 'No results' : `${items.length} ${items.length === 1 ? 'piece' : 'pieces'}`}</span>
        </div>
      </Card>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={onConfirmDelete}
        loading={deletePiece.isPending}
        destructive
        title="Delete piece?"
        description={toDelete ? `"${toDelete.title}" will be permanently removed.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}

export default PiecesListPage;

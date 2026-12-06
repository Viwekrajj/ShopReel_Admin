import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Hammer } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { Input } from '@/ui/Input';
import { Card } from '@/ui/Card';
import { Avatar } from '@/ui/Avatar';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { KebabMenu } from '@/ui/KebabMenu';
import { ConfirmModal } from '@/ui/Modal';
import { SkeletonRow } from '@/ui/Skeleton';
import { useMakers, useDeleteMaker } from '@/api/hooks';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import type { MakerDto } from '@/api/types';

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function MakersListPage() {
  const navigate = useNavigate();
  const { canEdit } = useAuth();
  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q);
  const filters = useMemo(() => ({ q: debouncedQ || undefined }), [debouncedQ]);
  const makersQuery = useMakers(filters);
  const deleteMaker = useDeleteMaker();
  const [toDelete, setToDelete] = useState<MakerDto | null>(null);

  const items = makersQuery.data ?? [];

  const onConfirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteMaker.mutateAsync(toDelete.id);
      toast.success(`Deleted "${toDelete.name}"`);
      setToDelete(null);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search makers, studios, hoods…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        {canEdit ? (
          <Button onClick={() => navigate('/makers/new')} leftIcon={<Plus className="h-4 w-4" />}>
            New Maker
          </Button>
        ) : null}
      </div>

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR hover={false}>
              <TH className="w-[60px]" />
              <TH>Name</TH>
              <TH>Studio</TH>
              <TH>Hood</TH>
              <TH className="text-right">Distance</TH>
              <TH className="text-right">Voice</TH>
              <TH className="text-right">Hue</TH>
              <TH className="text-right">Pieces</TH>
              <TH className="w-[60px]" />
            </TR>
          </THead>
          <TBody>
            {makersQuery.isLoading
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} cols={9} />)
              : items.map((m) => (
                  <TR key={m.id} onClick={() => navigate(`/makers/${m.id}`)} className="cursor-pointer">
                    <TD>
                      <Avatar src={m.headshotUrl || null} name={m.name} hue={m.headHue} size="md" />
                    </TD>
                    <TD className="font-medium">{m.name}</TD>
                    <TD className="text-inkDim text-xs">{m.studio || '—'}</TD>
                    <TD className="text-inkDim text-xs">{m.hood || '—'}</TD>
                    <TD className="text-right font-mono text-xs text-inkDim">
                      {m.dist != null ? `${m.dist} km` : '—'}
                    </TD>
                    <TD className="text-right font-mono text-xs text-inkDim">
                      {m.voiceLengthSec != null ? `${m.voiceLengthSec}s` : '—'}
                    </TD>
                    <TD className="text-right">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                        <span
                          className="h-3 w-3 rounded-full border border-line"
                          style={{ background: `hsl(${m.headHue}, 70%, 60%)` }}
                        />
                        {m.headHue}°
                      </span>
                    </TD>
                    <TD className="text-right font-mono text-xs">{m.pieces ?? 0}</TD>
                    <TD onClick={(e) => e.stopPropagation()}>
                      <KebabMenu
                        items={[
                          {
                            label: 'Edit',
                            icon: <Pencil className="h-3.5 w-3.5" />,
                            onClick: () => navigate(`/makers/${m.id}`),
                            disabled: !canEdit,
                          },
                          {
                            label: 'Delete',
                            icon: <Trash2 className="h-3.5 w-3.5" />,
                            destructive: true,
                            disabled: !canEdit,
                            onClick: () => setToDelete(m),
                          },
                        ]}
                      />
                    </TD>
                  </TR>
                ))}
          </TBody>
        </Table>
        {!makersQuery.isLoading && items.length === 0 ? (
          <EmptyState icon={<Hammer className="h-6 w-6" />} title="No makers yet" description="Add your first maker to get started" />
        ) : null}
        <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
          <span>{items.length === 0 ? 'No results' : `${items.length} ${items.length === 1 ? 'maker' : 'makers'}`}</span>
        </div>
      </Card>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={onConfirmDelete}
        loading={deleteMaker.isPending}
        destructive
        title="Delete maker?"
        description={
          toDelete
            ? `"${toDelete.name}" will be permanently removed. The server will refuse if any piece still references this maker.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}

export default MakersListPage;

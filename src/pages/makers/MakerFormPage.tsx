import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { Input, Textarea, Field } from '@/ui/Input';
import { Card, CardHeader } from '@/ui/Card';
import { Avatar } from '@/ui/Avatar';
import { Pill } from '@/ui/Pill';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { useCreateMaker, useMaker, useUpdateMaker } from '@/api/hooks';
import { extractApiError } from '@/api/client';
import { formatCurrency } from '@/lib/format';
import { computePieceStatus, pieceStatusLabel } from '@/lib/piece';
import { useAuth } from '@/auth/AuthProvider';
import type { MakerDto } from '@/api/types';

const schema = z.object({
  name: z.string().min(1, 'Name required'),
  studio: z.string(),
  hood: z.string(),
  headshotUrl: z.string(),
  philosophy: z.string(),
  dist: z.number(),
  follows: z.number(),
  pieces: z.number(),
  nextDrop: z.string(),
  voiceLengthSec: z.number(),
  headHue: z.number().min(0).max(360),
});

type FormValues = z.infer<typeof schema>;

const defaults: FormValues = {
  name: '',
  studio: '',
  hood: '',
  headshotUrl: '',
  philosophy: '',
  dist: 0,
  follows: 0,
  pieces: 0,
  nextDrop: '',
  voiceLengthSec: 0,
  headHue: 280,
};

const safeNum = (n: number | undefined | null) => (n == null || Number.isNaN(n) ? 0 : n);

export function MakerFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id && id !== 'new';
  const navigate = useNavigate();
  const { canEdit } = useAuth();
  const makerQuery = useMaker(isEdit ? id : undefined);
  const createMutation = useCreateMaker();
  const updateMutation = useUpdateMaker(id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (!isEdit || !makerQuery.data) return;
    const m = makerQuery.data;
    reset({
      name: m.name,
      studio: m.studio ?? '',
      hood: m.hood ?? '',
      headshotUrl: m.headshotUrl ?? '',
      philosophy: m.philosophy ?? '',
      dist: m.dist ?? 0,
      follows: m.follows ?? 0,
      pieces: m.pieces ?? 0,
      nextDrop: m.nextDrop ?? '',
      voiceLengthSec: m.voiceLengthSec ?? 0,
      headHue: m.headHue ?? 280,
    });
  }, [isEdit, makerQuery.data, reset]);

  const watched = watch();
  const readOnly = !canEdit;

  const onSubmit = handleSubmit(async (values) => {
    const payload: Partial<MakerDto> = {
      name: values.name,
      studio: values.studio || '',
      hood: values.hood || '',
      headshotUrl: values.headshotUrl || '',
      philosophy: values.philosophy || '',
      dist: safeNum(values.dist),
      follows: safeNum(values.follows),
      pieces: safeNum(values.pieces),
      nextDrop: values.nextDrop || '',
      voiceLengthSec: safeNum(values.voiceLengthSec),
      headHue: values.headHue,
    };
    try {
      if (isEdit && makerQuery.data) {
        await updateMutation.mutateAsync({ ...makerQuery.data, ...payload } as MakerDto);
        toast.success('Maker saved');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Maker created');
      }
      navigate('/makers');
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  });

  const pending = createMutation.isPending || updateMutation.isPending || isSubmitting;
  const inlinePieces = makerQuery.data?.pieceItems ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link to="/makers" className="text-xs text-inkDim hover:text-accent inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to makers
        </Link>
        <h1 className="text-xl font-semibold text-ink mt-1">{isEdit ? 'Edit Maker' : 'New Maker'}</h1>
        {readOnly ? (
          <p className="text-xs text-inkFaint mt-1">
            Read-only: your role doesn't have edit permission.
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 p-6">
          <form onSubmit={onSubmit} className="space-y-4">
            <fieldset disabled={readOnly} className="space-y-4">
              <Field label="Name" required error={errors.name?.message}>
                <Input invalid={!!errors.name} {...register('name')} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Studio" error={errors.studio?.message}>
                  <Input placeholder="e.g. Atelier 7" {...register('studio')} />
                </Field>
                <Field label="Hood" error={errors.hood?.message}>
                  <Input placeholder="e.g. East Village" {...register('hood')} />
                </Field>
              </div>
              <Field label="Headshot URL" error={errors.headshotUrl?.message}>
                <Input placeholder="https://…" {...register('headshotUrl')} />
              </Field>
              <Field label="Philosophy" error={errors.philosophy?.message}>
                <Textarea placeholder="What this maker is about" {...register('philosophy')} />
              </Field>
              <div className="grid grid-cols-3 gap-4">
                <Field label="Distance (km)" error={errors.dist?.message}>
                  <Input type="number" step="0.1" min="0" {...register('dist', { valueAsNumber: true })} />
                </Field>
                <Field label="Follows" error={errors.follows?.message}>
                  <Input type="number" min="0" {...register('follows', { valueAsNumber: true })} />
                </Field>
                <Field label="Pieces" error={errors.pieces?.message}>
                  <Input type="number" min="0" {...register('pieces', { valueAsNumber: true })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Next drop" error={errors.nextDrop?.message}>
                  <Input placeholder="e.g. Friday 7pm" {...register('nextDrop')} />
                </Field>
                <Field label="Voice length (sec)" error={errors.voiceLengthSec?.message}>
                  <Input type="number" min="0" {...register('voiceLengthSec', { valueAsNumber: true })} />
                </Field>
              </div>
              <Field label={`Head hue · ${Math.round(watched.headHue ?? 0)}°`} error={errors.headHue?.message}>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="1"
                    value={watched.headHue ?? 0}
                    onChange={(e) => setValue('headHue', Number(e.target.value), { shouldDirty: true })}
                    className="flex-1 accent-accent"
                  />
                  <span
                    className="h-8 w-8 rounded-full border border-line shrink-0"
                    style={{ background: `hsl(${watched.headHue ?? 0}, 70%, 60%)` }}
                  />
                </div>
              </Field>
            </fieldset>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => navigate('/makers')} type="button">
                Cancel
              </Button>
              <Button type="submit" loading={pending} disabled={readOnly}>
                {isEdit ? 'Save changes' : 'Create maker'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="lg:col-span-2 p-6 self-start">
          <p className="text-2xs uppercase tracking-wider text-inkFaint mb-3">Live preview</p>
          <div className="flex items-center gap-3">
            <Avatar
              src={watched.headshotUrl || null}
              name={watched.name || 'Maker'}
              hue={watched.headHue ?? null}
              size="xl"
            />
            <div>
              <h3 className="text-base font-semibold text-ink">{watched.name || 'Maker name'}</h3>
              <p className="text-xs text-inkDim">
                {watched.studio || '—'}
                {watched.hood ? ` · ${watched.hood}` : ''}
              </p>
              <p className="text-xs text-inkFaint mt-1 font-mono">
                {watched.dist ?? 0} km · {watched.voiceLengthSec ?? 0}s voice
              </p>
            </div>
          </div>
          {watched.philosophy ? (
            <p className="text-xs text-inkDim mt-4 whitespace-pre-wrap">{watched.philosophy}</p>
          ) : null}
          {watched.nextDrop ? (
            <p className="text-xs text-accent mt-3 font-mono">Next drop · {watched.nextDrop}</p>
          ) : null}
        </Card>
      </div>

      {isEdit ? (
        <Card>
          <CardHeader title="Pieces by this maker" description="Inlined from the maker detail" />
          {makerQuery.isLoading ? (
            <div className="p-5 text-xs text-inkFaint">Loading…</div>
          ) : inlinePieces.length === 0 ? (
            <EmptyState title="No pieces yet" />
          ) : (
            <Table>
              <THead>
                <TR hover={false}>
                  <TH className="w-[60px]">Image</TH>
                  <TH>Title</TH>
                  <TH>Tag</TH>
                  <TH className="text-right">Price</TH>
                  <TH className="text-right">Inventory</TH>
                  <TH>Drop</TH>
                </TR>
              </THead>
              <TBody>
                {inlinePieces.map((p) => {
                  const status = computePieceStatus(p);
                  return (
                    <TR key={p.id} onClick={() => navigate(`/pieces/${p.id}`)} className="cursor-pointer">
                      <TD>
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="h-10 w-10 rounded-md object-cover border border-line" />
                        ) : (
                          <div className="h-10 w-10 rounded-md bg-accentSoft border border-line" />
                        )}
                      </TD>
                      <TD className="font-medium">{p.title}</TD>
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
          )}
        </Card>
      ) : null}
    </div>
  );
}

export default MakerFormPage;

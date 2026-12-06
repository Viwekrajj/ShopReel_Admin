import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import type { FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, ArrowRight, Eye, Plus, Trash2, Video, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { Input, Textarea, Field } from '@/ui/Input';
import { Select } from '@/ui/Select';
import { Card } from '@/ui/Card';
import { Stepper } from '@/ui/Stepper';
import { MultiVideoUpload } from '@/ui/MultiVideoUpload';
import { useCreatePiece, usePiece, useUpdatePiece } from '@/api/hooks';
import { MAX_PIECE_VIDEOS } from '@/api/types';
import { extractApiError } from '@/api/client';
import { datetimeLocalToSecondsFromNow, formatCurrency, isoToDatetimeLocal, secondsToTimeLeft } from '@/lib/format';
import { useAuth } from '@/auth/AuthProvider';
import { canEditPiece, canViewPiece, isSuperadmin } from '@/lib/pieceOwnership';
import { PIECE_SIZES } from '@/api/types';
import { fitOptions, neckOptions, occasionOptions, patternOptions, seasonOptions, sleeveOptions } from '@/lib/pieceEnums';
import type { AdminPieceDto, PieceSize } from '@/api/types';
import { ForbiddenPage } from '@/pages/ForbiddenPage';

const sizeOptions = PIECE_SIZES.map((s) => ({ value: s, label: s }));

const requiredNum = (msg: string) => z.number().refine((n) => Number.isFinite(n), { message: msg });
const optionalNum = z.number().optional();

const sizeRowSchema = z.object({
  size: z.enum(PIECE_SIZES),
  inventory: requiredNum('Inventory required').refine((n) => Number.isInteger(n) && n >= 0, {
    message: 'Must be a non-negative integer',
  }),
  total: requiredNum('Total required').refine((n) => Number.isInteger(n) && n > 0, {
    message: 'Must be a positive integer',
  }),
});

// Lenient: empty rows are fine — they're filtered out on submit. Same pattern as sizes.
const colorSchema = z.object({
  name: z.string(),
  hex: z.string(),
});

const videoSchema = z.object({
  url: z.string(),
  thumbnailUrl: z.string().optional(),
});

const enumOrEmpty = <T extends readonly string[]>(values: T) =>
  z.union([z.enum(values as unknown as [string, ...string[]]), z.literal('')]).optional();

const schema = z.object({
  // Basics
  title: z.string().min(1, 'Title required'),
  brand: z.string(),
  skuCode: z.string(),
  shortDescription: z.string(),
  description: z.string(),
  careInstructions: z.string(),
  note: z.string(),

  // Pricing
  price: requiredNum('Price required').refine((n) => n >= 0, { message: 'Price must be ≥ 0' }),
  mrp: z.number().optional(),
  hsnCode: z.string(),

  // Inventory & variants
  inventory: requiredNum('Inventory required').refine((n) => Number.isInteger(n) && n >= 0, {
    message: 'Inventory must be a non-negative integer',
  }),
  total: requiredNum('Total required').refine((n) => Number.isInteger(n) && n > 0, {
    message: 'Total must be a positive integer',
  }),
  sizes: z.array(sizeRowSchema),
  colors: z.array(colorSchema),

  // Media
  imageUrl: z.string(),
  videos: z.array(videoSchema).max(MAX_PIECE_VIDEOS, `Up to ${MAX_PIECE_VIDEOS} videos`),

  // Attributes
  pattern: enumOrEmpty(['SOLID', 'STRIPED', 'PRINTED', 'CHECKED', 'GRAPHIC', 'COLORBLOCK']),
  fit: enumOrEmpty(['SLIM', 'REGULAR', 'OVERSIZED', 'SKINNY', 'RELAXED', 'TAILORED']),
  sleeveType: enumOrEmpty(['FULL', 'HALF', 'THREE_QUARTER', 'SLEEVELESS']),
  neckType: enumOrEmpty(['ROUND', 'V_NECK', 'POLO', 'HENLEY', 'CREW', 'COLLARED', 'TURTLENECK']),
  occasion: enumOrEmpty(['CASUAL', 'PARTY', 'FORMAL', 'WORKOUT', 'TRAVEL', 'LOUNGE']),
  season: enumOrEmpty(['SUMMER', 'WINTER', 'MONSOON', 'ALL_SEASON']),
  distance: z.number(),
  hue: z.number().min(0).max(360),
  watching: z.number(),
  dropEndsAt: z.string().min(1, 'Drop end time required'),

  // Compliance & policy
  manufacturerName: z.string(),
  manufacturerAddress: z.string(),
  countryOfOrigin: z.string(),
  netQuantity: z.string(),
  customerCareEmail: z.string(),
  customerCarePhone: z.string(),
  weightGrams: optionalNum,
  dimensionsCm: z.string(),
  returnable: z.boolean(),
  returnWindowDays: optionalNum,
});

type FormValues = z.infer<typeof schema>;

const defaults: FormValues = {
  title: '',
  brand: '',
  skuCode: '',
  shortDescription: '',
  description: '',
  careInstructions: '',
  note: '',

  price: 0,
  mrp: undefined,
  hsnCode: '',

  inventory: 0,
  total: 1,
  sizes: [],
  colors: [],

  imageUrl: '',
  videos: [],

  pattern: '',
  fit: '',
  sleeveType: '',
  neckType: '',
  occasion: '',
  season: '',
  distance: 0,
  hue: 280,
  watching: 0,
  dropEndsAt: '',

  manufacturerName: '',
  manufacturerAddress: '',
  countryOfOrigin: 'India',
  netQuantity: '1 piece',
  customerCareEmail: '',
  customerCarePhone: '',
  weightGrams: undefined,
  dimensionsCm: '',
  returnable: true,
  returnWindowDays: 7,
};

const safeNum = (n: number | undefined | null) =>
  n == null || Number.isNaN(n) ? undefined : n;

const STEPS = [
  { value: 'basics', label: 'Basics' },
  { value: 'variants', label: 'Variants' },
  { value: 'media', label: 'Media' },
  { value: 'pricing', label: 'Pricing & Drop' },
  { value: 'attributes', label: 'Attributes' },
  { value: 'compliance', label: 'Compliance & Policy' },
] as const;

type StepValue = (typeof STEPS)[number]['value'];

// Fields validated when the user clicks "Next" on each step. Anything required
// in the schema must appear in the right step here, otherwise zod errors will
// only surface on the final submit.
const stepFields: Record<StepValue, FieldPath<FormValues>[]> = {
  basics: ['title', 'brand', 'skuCode', 'shortDescription', 'description', 'careInstructions', 'note'],
  variants: ['sizes', 'colors', 'inventory', 'total'],
  media: ['imageUrl', 'videos'],
  pricing: ['price', 'mrp', 'hsnCode', 'dropEndsAt', 'watching'],
  attributes: ['pattern', 'fit', 'sleeveType', 'neckType', 'occasion', 'season', 'distance', 'hue'],
  compliance: [
    'manufacturerName',
    'manufacturerAddress',
    'countryOfOrigin',
    'netQuantity',
    'customerCareEmail',
    'customerCarePhone',
    'weightGrams',
    'dimensionsCm',
    'returnable',
    'returnWindowDays',
  ],
};

export function PieceFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id && id !== 'new';
  const navigate = useNavigate();
  const { user, canEdit } = useAuth();
  const superadmin = isSuperadmin(user);
  const pieceQuery = usePiece(isEdit ? id : undefined);
  const createMutation = useCreatePiece();
  const updateMutation = useUpdatePiece(id ?? '');

  const [stepIdx, setStepIdx] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);

  const pieceOwnerCheck = isEdit && pieceQuery.data
    ? {
        canView: canViewPiece(user, pieceQuery.data),
        canEdit: canEditPiece(user, pieceQuery.data),
      }
    : { canView: true, canEdit: true };

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    control,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  const { fields: sizeFields, append: appendSize, remove: removeSize } = useFieldArray({
    control,
    name: 'sizes',
  });
  const { fields: colorFields, append: appendColor, remove: removeColor } = useFieldArray({
    control,
    name: 'colors',
  });

  useEffect(() => {
    if (!isEdit || !pieceQuery.data) return;
    const p = pieceQuery.data;
    const dropEndsAt = p.dropEndsSec
      ? isoToDatetimeLocal(new Date(Date.now() + p.dropEndsSec * 1000))
      : '';
    const initialVideos = p.videos && p.videos.length > 0
      ? p.videos
      : p.videoUrl
        ? [{ url: p.videoUrl, thumbnailUrl: p.imageUrl ?? undefined }]
        : [];
    reset({
      ...defaults,
      title: p.title,
      brand: p.brand ?? '',
      skuCode: p.skuCode ?? '',
      shortDescription: p.shortDescription ?? '',
      description: p.description ?? '',
      careInstructions: p.careInstructions ?? '',
      note: p.note ?? '',
      price: p.price,
      mrp: p.mrp,
      hsnCode: p.hsnCode ?? '',
      inventory: p.inventory,
      total: p.total,
      sizes: p.sizes ?? [],
      colors: p.colors ?? [],
      imageUrl: p.imageUrl ?? '',
      videos: initialVideos,
      pattern: p.pattern ?? '',
      fit: p.fit ?? '',
      sleeveType: p.sleeveType ?? '',
      neckType: p.neckType ?? '',
      occasion: p.occasion ?? '',
      season: p.season ?? '',
      distance: p.distance ?? 0,
      hue: p.hue ?? 280,
      watching: p.watching ?? 0,
      dropEndsAt,
      manufacturerName: p.manufacturerName ?? '',
      manufacturerAddress: p.manufacturerAddress ?? '',
      countryOfOrigin: p.countryOfOrigin ?? 'India',
      netQuantity: p.netQuantity ?? '1 piece',
      customerCareEmail: p.customerCareEmail ?? '',
      customerCarePhone: p.customerCarePhone ?? '',
      weightGrams: p.weightGrams,
      dimensionsCm: p.dimensionsCm ?? '',
      returnable: p.returnable ?? true,
      returnWindowDays: p.returnWindowDays ?? 7,
    });
    // When editing, mark all steps completed so the user can jump around freely.
    setCompleted(STEPS.map((_, i) => i));
  }, [isEdit, pieceQuery.data, reset]);

  const watched = watch();
  const usingSizes = (watched.sizes ?? []).length > 0;

  const sizeTotals = useMemo(() => {
    const sizes = watched.sizes ?? [];
    return sizes.reduce(
      (acc, s) => ({
        inventory: acc.inventory + (s.inventory ?? 0),
        total: acc.total + (s.total ?? 0),
      }),
      { inventory: 0, total: 0 },
    );
  }, [watched.sizes]);

  useEffect(() => {
    if (!usingSizes) return;
    setValue('inventory', sizeTotals.inventory, { shouldValidate: true });
    setValue('total', Math.max(1, sizeTotals.total), { shouldValidate: true });
  }, [usingSizes, sizeTotals.inventory, sizeTotals.total, setValue]);

  const usedSizes = new Set((watched.sizes ?? []).map((s) => s.size));
  const nextAvailableSize = (PIECE_SIZES.find((s) => !usedSizes.has(s)) ?? 'M') as PieceSize;

  const onSubmit = handleSubmit(async (values) => {
    const blank = (s: string) => (s.trim() === '' ? undefined : s);

    const payload: Partial<AdminPieceDto> = {
      title: values.title,
      // makerId and tag are no longer collected in the UI. Default makerId to
      // the seller (the EDITOR creating the piece) and tag to a sensible bucket.
      makerId: user?.id ?? '',
      tag: 'TOP',

      brand: blank(values.brand),
      skuCode: blank(values.skuCode),
      shortDescription: blank(values.shortDescription),
      description: blank(values.description),
      careInstructions: blank(values.careInstructions),
      note: blank(values.note),

      price: values.price,
      mrp: safeNum(values.mrp),
      hsnCode: blank(values.hsnCode),

      inventory: values.inventory,
      total: values.total,
      sizes: values.sizes.length > 0 ? values.sizes : undefined,
      // Drop blank color rows (empty name) so the user can click "Add color" without being forced to fill it.
      colors:
        values.colors.filter((c) => c.name.trim() !== '').length > 0
          ? values.colors.filter((c) => c.name.trim() !== '')
          : undefined,

      imageUrl: values.imageUrl || '',
      videos: values.videos.length > 0 ? values.videos : undefined,
      videoUrl: values.videos[0]?.url,

      pattern: (values.pattern as AdminPieceDto['pattern']) || undefined,
      fit: (values.fit as AdminPieceDto['fit']) || undefined,
      sleeveType: (values.sleeveType as AdminPieceDto['sleeveType']) || undefined,
      neckType: (values.neckType as AdminPieceDto['neckType']) || undefined,
      occasion: (values.occasion as AdminPieceDto['occasion']) || undefined,
      season: (values.season as AdminPieceDto['season']) || undefined,
      distance: values.distance,
      hue: values.hue,
      watching: values.watching,
      dropEndsSec: datetimeLocalToSecondsFromNow(values.dropEndsAt),

      manufacturerName: blank(values.manufacturerName),
      manufacturerAddress: blank(values.manufacturerAddress),
      countryOfOrigin: blank(values.countryOfOrigin),
      netQuantity: blank(values.netQuantity),
      customerCareEmail: blank(values.customerCareEmail),
      customerCarePhone: blank(values.customerCarePhone),
      weightGrams: safeNum(values.weightGrams),
      dimensionsCm: blank(values.dimensionsCm),
      returnable: values.returnable,
      returnWindowDays: safeNum(values.returnWindowDays),

      ...(isEdit ? {} : { createdById: user?.id, createdByName: user?.name }),
    };
    try {
      if (isEdit && pieceQuery.data) {
        await updateMutation.mutateAsync({ ...pieceQuery.data, ...payload } as AdminPieceDto);
        toast.success('Piece saved');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Piece created');
      }
      navigate('/pieces');
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  });

  const pending = createMutation.isPending || updateMutation.isPending || isSubmitting;
  const previewSecs = watched.dropEndsAt ? datetimeLocalToSecondsFromNow(watched.dropEndsAt) : 0;
  const readOnly = !canEdit || (isEdit && pieceQuery.data ? !pieceOwnerCheck.canEdit : false);
  const canAddSize = sizeFields.length < PIECE_SIZES.length;

  if (isEdit && pieceQuery.data && !pieceOwnerCheck.canView) {
    return <ForbiddenPage />;
  }

  const currentStep = STEPS[stepIdx];
  const isLastStep = stepIdx === STEPS.length - 1;

  // The user can only reach a step by passing prior ones (or by editing). On the last
  // step, the submit button is the validation gate — zod runs over the whole form.
  // So we don't gate the submit button on `allCompleted`; reaching it is enough.

  const goNext = async () => {
    const ok = await trigger(stepFields[currentStep.value]);
    if (!ok) {
      toast.error('Fix the highlighted fields before continuing.');
      return;
    }
    setCompleted((prev) => Array.from(new Set([...prev, stepIdx])));
    if (!isLastStep) setStepIdx(stepIdx + 1);
  };

  const goBack = () => {
    if (stepIdx > 0) setStepIdx(stepIdx - 1);
  };

  const jumpToStep = (i: number) => {
    // Allow jumping freely if editing or to any step the user has already passed.
    if (isEdit || completed.includes(i) || i <= stepIdx) setStepIdx(i);
  };

  const discountPct =
    watched.mrp && watched.mrp > watched.price && watched.price > 0
      ? Math.round(((watched.mrp - watched.price) / watched.mrp) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/pieces" className="text-xs text-inkDim hover:text-accent inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to pieces
        </Link>
        <h1 className="text-xl font-semibold text-ink mt-1">{isEdit ? 'Edit Piece' : 'New Piece'}</h1>
        {readOnly ? (
          <p className="text-xs text-inkFaint mt-1">
            {!canEdit
              ? "Read-only: your role doesn't have edit permission."
              : 'Read-only: this piece was created by another user. Only the owner or SUPERADMIN can edit.'}
          </p>
        ) : null}
        {isEdit && pieceQuery.data?.createdById && superadmin && pieceQuery.data.createdById !== user?.id ? (
          <p className="text-2xs text-accent mt-1 font-mono">
            Owner: {pieceQuery.data.createdByName ?? pieceQuery.data.createdById}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <Card className="p-4">
            <Stepper
              steps={[...STEPS]}
              currentIndex={stepIdx}
              completedIndices={completed}
              onJumpTo={jumpToStep}
            />
          </Card>

          <Card className="p-6">
            <form onSubmit={onSubmit} className="space-y-5">
              <fieldset disabled={readOnly} className="space-y-5">

                {currentStep.value === 'basics' && (
                  <div className="space-y-4">
                    <Field label="Title" required error={errors.title?.message}>
                      <Input invalid={!!errors.title} {...register('title')} />
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Brand">
                        <Input placeholder="e.g. Souled Store" {...register('brand')} />
                      </Field>
                      <Field label="SKU code" hint="Auto-generated if left empty">
                        <Input placeholder="e.g. SR-OUT-001" {...register('skuCode')} />
                      </Field>
                    </div>
                    <Field label="Short description" hint="Shown on product cards (1–2 lines)">
                      <Input placeholder="A one-liner that hooks the customer" {...register('shortDescription')} />
                    </Field>
                    <Field label="Long description" hint="Full product details, shown on the product page">
                      <Textarea rows={5} {...register('description')} />
                    </Field>
                    <Field label="Care instructions" hint='e.g. "Hand wash only · Dry in shade · Iron at low heat"'>
                      <Textarea rows={3} {...register('careInstructions')} />
                    </Field>
                    <Field label="Internal note" hint="Only visible to admins, never shown to customers">
                      <Textarea rows={2} {...register('note')} />
                    </Field>
                  </div>
                )}

                {currentStep.value === 'variants' && (
                  <div className="space-y-5">
                    <div className="rounded-lg border border-line p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-ink">Sizes & inventory</p>
                          <p className="text-2xs text-inkFaint">
                            {usingSizes
                              ? 'Add a row per size. Flat totals below auto-derive from these.'
                              : 'Optional. Add sizes for multi-size pieces; otherwise use the totals below.'}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                          disabled={readOnly || !canAddSize}
                          onClick={() => appendSize({ size: nextAvailableSize, inventory: 0, total: 1 })}
                        >
                          Add size
                        </Button>
                      </div>
                      {sizeFields.length === 0 ? (
                        <p className="text-2xs text-inkFaint italic">No sizes — using flat inventory/total below.</p>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2 text-2xs uppercase tracking-wider text-inkFaint px-1">
                            <span className="col-span-3">Size</span>
                            <span className="col-span-4">Inventory</span>
                            <span className="col-span-4">Total</span>
                            <span className="col-span-1" />
                          </div>
                          {sizeFields.map((field, idx) => (
                            <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                              <div className="col-span-3">
                                <Select
                                  options={sizeOptions}
                                  invalid={!!errors.sizes?.[idx]?.size}
                                  {...register(`sizes.${idx}.size`)}
                                />
                              </div>
                              <div className="col-span-4">
                                <Input
                                  type="number"
                                  min="0"
                                  invalid={!!errors.sizes?.[idx]?.inventory}
                                  {...register(`sizes.${idx}.inventory`, { valueAsNumber: true })}
                                />
                              </div>
                              <div className="col-span-4">
                                <Input
                                  type="number"
                                  min="1"
                                  invalid={!!errors.sizes?.[idx]?.total}
                                  {...register(`sizes.${idx}.total`, { valueAsNumber: true })}
                                />
                              </div>
                              <div className="col-span-1 flex items-start pt-1">
                                <button
                                  type="button"
                                  onClick={() => removeSize(idx)}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-md text-inkFaint hover:text-danger hover:bg-dangerSoft/40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                          <p className="text-2xs text-inkFaint pt-1">
                            Σ inventory <span className="font-mono text-ink">{sizeTotals.inventory}</span> · Σ total{' '}
                            <span className="font-mono text-ink">{sizeTotals.total}</span>
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Inventory" required hint={usingSizes ? 'Auto-derived from sizes' : undefined}>
                        <Input
                          type="number"
                          min="0"
                          disabled={usingSizes}
                          invalid={!!errors.inventory}
                          {...register('inventory', { valueAsNumber: true })}
                        />
                      </Field>
                      <Field label="Total" required hint={usingSizes ? 'Auto-derived from sizes' : undefined}>
                        <Input
                          type="number"
                          min="1"
                          disabled={usingSizes}
                          invalid={!!errors.total}
                          {...register('total', { valueAsNumber: true })}
                        />
                      </Field>
                    </div>

                    <div className="rounded-lg border border-line p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-ink">Color variants</p>
                          <p className="text-2xs text-inkFaint">Add the colors this piece is available in.</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                          disabled={readOnly}
                          onClick={() => appendColor({ name: '', hex: '#000000' })}
                        >
                          Add color
                        </Button>
                      </div>
                      {colorFields.length === 0 ? (
                        <p className="text-2xs text-inkFaint italic">No color variants.</p>
                      ) : (
                        <div className="space-y-2">
                          {colorFields.map((field, idx) => (
                            <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                              <div className="col-span-6">
                                <Input placeholder="Color name (e.g. Olive)" {...register(`colors.${idx}.name`)} />
                              </div>
                              <div className="col-span-5 flex items-center gap-2">
                                <input
                                  type="color"
                                  className="h-10 w-12 rounded border border-line bg-white cursor-pointer"
                                  {...register(`colors.${idx}.hex`)}
                                />
                                <Input className="flex-1" placeholder="#000000" {...register(`colors.${idx}.hex`)} />
                              </div>
                              <div className="col-span-1 flex items-start pt-1">
                                <button
                                  type="button"
                                  onClick={() => removeColor(idx)}
                                  className="h-8 w-8 inline-flex items-center justify-center rounded-md text-inkFaint hover:text-danger hover:bg-dangerSoft/40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {currentStep.value === 'media' && (
                  <div className="space-y-4">
                    <Field
                      label={`Reel videos (up to ${MAX_PIECE_VIDEOS})`}
                      hint="Drop or pick video files. The first reel's auto-extracted thumbnail becomes the cover image."
                      error={errors.videos?.message}
                    >
                      <MultiVideoUpload
                        videos={watched.videos ?? []}
                        maxCount={MAX_PIECE_VIDEOS}
                        disabled={readOnly}
                        onChange={(next) => {
                          setValue('videos', next, { shouldDirty: true, shouldValidate: true });
                          const firstThumb = next[0]?.thumbnailUrl ?? '';
                          const currentCover = watched.imageUrl ?? '';
                          const isAutoFilled = !currentCover || currentCover === watched.videos?.[0]?.thumbnailUrl;
                          if (isAutoFilled && firstThumb) {
                            setValue('imageUrl', firstThumb, { shouldDirty: true });
                          } else if (next.length === 0 && isAutoFilled) {
                            setValue('imageUrl', '', { shouldDirty: true });
                          }
                        }}
                      />
                    </Field>
                    <Field label="Cover image URL" hint="Auto-filled from the first reel's thumbnail. Override here if needed.">
                      <Input placeholder="https://…" {...register('imageUrl')} />
                    </Field>
                  </div>
                )}

                {currentStep.value === 'pricing' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <Field label="MRP (₹)" hint="Maximum retail price (legal req.)">
                        <Input type="number" step="0.01" min="0" {...register('mrp', { valueAsNumber: true })} />
                      </Field>
                      <Field label="Selling price (₹)" required error={errors.price?.message}>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          invalid={!!errors.price}
                          {...register('price', { valueAsNumber: true })}
                        />
                      </Field>
                      <Field label="HSN code" hint="GST classification">
                        <Input placeholder="e.g. 6109" {...register('hsnCode')} />
                      </Field>
                    </div>
                    {discountPct > 0 ? (
                      <p className="text-xs text-success">
                        Auto-discount: <span className="font-mono">{discountPct}% off</span>
                      </p>
                    ) : null}
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Drop ends at" required error={errors.dropEndsAt?.message}>
                        <Input type="datetime-local" invalid={!!errors.dropEndsAt} {...register('dropEndsAt')} />
                      </Field>
                      <Field label="Initial watching count" hint="Viewers shown when the drop opens">
                        <Input type="number" min="0" {...register('watching', { valueAsNumber: true })} />
                      </Field>
                    </div>
                  </div>
                )}

                {currentStep.value === 'attributes' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Pattern">
                        <Select options={patternOptions} {...register('pattern')} />
                      </Field>
                      <Field label="Fit">
                        <Select options={fitOptions} {...register('fit')} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Sleeve type">
                        <Select options={sleeveOptions} {...register('sleeveType')} />
                      </Field>
                      <Field label="Neck type">
                        <Select options={neckOptions} {...register('neckType')} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Occasion">
                        <Select options={occasionOptions} {...register('occasion')} />
                      </Field>
                      <Field label="Season">
                        <Select options={seasonOptions} {...register('season')} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Distance (km)">
                        <Input type="number" step="0.1" min="0" {...register('distance', { valueAsNumber: true })} />
                      </Field>
                      <div />
                    </div>
                    <Field label={`Hue · ${Math.round(watched.hue ?? 0)}°`} error={errors.hue?.message}>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="0"
                          max="360"
                          step="1"
                          value={watched.hue ?? 0}
                          onChange={(e) => setValue('hue', Number(e.target.value), { shouldDirty: true })}
                          className="flex-1 accent-accent"
                        />
                        <span
                          className="h-8 w-8 rounded-md border border-line shrink-0"
                          style={{ background: `hsl(${watched.hue ?? 0}, 70%, 60%)` }}
                        />
                      </div>
                    </Field>
                  </div>
                )}

                {currentStep.value === 'compliance' && (
                  <div className="space-y-4">
                    <p className="text-2xs text-inkFaint">
                      Required by India's Legal Metrology (Packaged Commodities) Rules. Must be visible on the listing.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Manufacturer name">
                        <Input {...register('manufacturerName')} />
                      </Field>
                      <Field label="Country of origin">
                        <Input placeholder="India" {...register('countryOfOrigin')} />
                      </Field>
                    </div>
                    <Field label="Manufacturer address">
                      <Textarea rows={2} {...register('manufacturerAddress')} />
                    </Field>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Net quantity" hint='e.g. "1 piece"'>
                        <Input {...register('netQuantity')} />
                      </Field>
                      <Field label="Customer care email">
                        <Input type="email" placeholder="support@brand.com" {...register('customerCareEmail')} />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <Field label="Customer care phone">
                        <Input placeholder="+91 …" {...register('customerCarePhone')} />
                      </Field>
                      <Field label="Weight (g)">
                        <Input type="number" min="0" {...register('weightGrams', { valueAsNumber: true })} />
                      </Field>
                    </div>
                    <Field label="Dimensions (LxWxH cm)">
                      <Input placeholder="e.g. 30x25x4" {...register('dimensionsCm')} />
                    </Field>
                    <div className="rounded-lg border border-line p-4 space-y-3">
                      <p className="text-xs font-medium text-ink">Returns</p>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" {...register('returnable')} className="accent-accent h-4 w-4" />
                        Returnable
                      </label>
                      <Field label="Return window (days)">
                        <Input
                          type="number"
                          min="0"
                          disabled={!watched.returnable}
                          {...register('returnWindowDays', { valueAsNumber: true })}
                        />
                      </Field>
                    </div>

                    {!isEdit ? (
                      <div className="rounded-lg border border-success/20 bg-successSoft/30 p-3 flex items-center gap-2 text-xs text-success">
                        <CheckCircle2 className="h-4 w-4" />
                        Final step. Click <span className="font-medium">Create piece</span> to save.
                      </div>
                    ) : null}
                  </div>
                )}

              </fieldset>

              <div className="flex items-center justify-between gap-2 pt-4 border-t border-line">
                <p className="text-2xs text-inkFaint font-mono">
                  Step {stepIdx + 1} / {STEPS.length} · {currentStep.label}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" onClick={() => navigate('/pieces')} type="button">
                    Cancel
                  </Button>
                  {stepIdx > 0 ? (
                    <Button variant="secondary" type="button" onClick={goBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                      Back
                    </Button>
                  ) : null}
                  {!isLastStep ? (
                    <Button type="button" onClick={goNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Next
                    </Button>
                  ) : (
                    <Button type="submit" loading={pending} disabled={readOnly}>
                      {isEdit ? 'Save changes' : 'Create piece'}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </Card>
        </div>

        <Card className="lg:col-span-2 p-6 self-start sticky top-6">
          <p className="text-2xs uppercase tracking-wider text-inkFaint mb-3">Live preview</p>
          <div
            className="aspect-[4/5] w-full rounded-lg border border-line overflow-hidden mb-4 relative"
            style={{ background: `hsl(${watched.hue ?? 0}, 60%, 92%)` }}
          >
            {watched.videos?.[0]?.url ? (
              <video
                src={watched.videos[0].url}
                className="w-full h-full object-cover"
                muted
                playsInline
                loop
                autoPlay
                poster={watched.videos[0].thumbnailUrl || watched.imageUrl || undefined}
              />
            ) : watched.imageUrl ? (
              <img src={watched.imageUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-inkFaint">No media</div>
            )}
            {watched.videos && watched.videos.length > 0 ? (
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 text-2xs font-mono bg-black/60 text-white rounded">
                <Video className="h-3 w-3" /> {watched.videos.length} reel{watched.videos.length === 1 ? '' : 's'}
              </span>
            ) : null}
            {discountPct > 0 ? (
              <span className="absolute top-2 right-2 inline-flex items-center px-2 py-0.5 text-2xs font-mono bg-danger text-white rounded">
                -{discountPct}%
              </span>
            ) : null}
          </div>
          {watched.videos && watched.videos.length > 1 ? (
            <div className="flex gap-1.5 mb-3 overflow-x-auto">
              {watched.videos.map((v, i) => (
                <div
                  key={`${v.url}-${i}`}
                  className="w-12 aspect-[9/16] rounded border border-line overflow-hidden bg-black/5 shrink-0"
                >
                  {v.thumbnailUrl ? (
                    <img src={v.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                  ) : v.url ? (
                    <video src={v.url} muted className="w-full h-full object-cover" />
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          <div className="flex items-center justify-between">
            <span className="font-mono text-2xs text-inkFaint">
              {watched.brand || (user?.name ?? 'Untitled brand')}
            </span>
            <span className="font-mono text-xs text-inkDim">{secondsToTimeLeft(previewSecs)}</span>
          </div>
          <h3 className="text-base font-semibold text-ink mt-2 truncate">{watched.title || 'Untitled piece'}</h3>
          {watched.shortDescription ? (
            <p className="text-xs text-inkDim mt-1">{watched.shortDescription}</p>
          ) : null}
          <div className="flex items-center justify-between mt-3 text-xs text-inkDim">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-base font-semibold text-ink">{formatCurrency(watched.price ?? 0)}</span>
              {watched.mrp && watched.mrp > (watched.price ?? 0) ? (
                <span className="font-mono text-xs text-inkFaint line-through">{formatCurrency(watched.mrp)}</span>
              ) : null}
            </div>
            <span className="font-mono">
              {watched.inventory ?? 0}/{watched.total ?? 0}
            </span>
          </div>
          {usingSizes ? (
            <div className="mt-3 pt-3 border-t border-line">
              <p className="text-2xs uppercase tracking-wider text-inkFaint mb-2">Sizes</p>
              <div className="flex flex-wrap gap-1.5">
                {(watched.sizes ?? []).map((s, i) => (
                  <span
                    key={`${s.size}-${i}`}
                    className="font-mono text-2xs px-1.5 py-0.5 rounded border border-line bg-white/60"
                  >
                    {s.size} · {s.inventory}/{s.total}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {watched.colors && watched.colors.length > 0 ? (
            <div className="mt-3 pt-3 border-t border-line">
              <p className="text-2xs uppercase tracking-wider text-inkFaint mb-2">Colors</p>
              <div className="flex flex-wrap gap-2">
                {watched.colors.map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-2xs">
                    <span
                      className="h-4 w-4 rounded-full border border-line"
                      style={{ background: c.hex }}
                    />
                    {c.name}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <div className="flex items-center gap-3 mt-3 text-xs text-inkFaint">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3 w-3" /> {watched.watching ?? 0}
            </span>
          </div>
          {watched.note ? (
            <p className="mt-3 pt-3 border-t border-line text-xs text-inkDim whitespace-pre-wrap">{watched.note}</p>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

export default PieceFormPage;

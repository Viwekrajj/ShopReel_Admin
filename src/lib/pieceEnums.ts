import {
  PIECE_PATTERNS,
  PIECE_FITS,
  PIECE_SLEEVE_TYPES,
  PIECE_NECK_TYPES,
  PIECE_OCCASIONS,
  PIECE_SEASONS,
} from '@/api/types';

const humanise = (s: string) =>
  s
    .split('_')
    .map((p) => p.charAt(0) + p.slice(1).toLowerCase())
    .join(' ');

export const optional = <T extends string>(values: readonly T[]) => [
  { value: '', label: '— Select —' },
  ...values.map((v) => ({ value: v, label: humanise(v) })),
];

export const patternOptions = optional(PIECE_PATTERNS);
export const fitOptions = optional(PIECE_FITS);
export const sleeveOptions = optional(PIECE_SLEEVE_TYPES);
export const neckOptions = optional(PIECE_NECK_TYPES);
export const occasionOptions = optional(PIECE_OCCASIONS);
export const seasonOptions = optional(PIECE_SEASONS);

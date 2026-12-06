import type { AdminMeDto, AdminPieceDto } from '@/api/types';

/**
 * Ownership rules for pieces:
 * - SUPERADMIN can see / edit / delete everything.
 * - EDITOR / VIEWER can see / edit / delete pieces they created.
 *
 * TRANSITIONAL fallback: pieces that arrive without a `createdById` (e.g. seeded
 * demo data, or backend versions that don't yet persist ownership) are treated
 * as "unowned" and visible to everyone. Once the backend reliably stamps
 * createdById on every save, this fallback stops matching and ownership
 * naturally tightens.
 *
 * Frontend gating is UX only — backend MUST also enforce these rules.
 */

export function isSuperadmin(user: AdminMeDto | null): boolean {
  return user?.role === 'SUPERADMIN';
}

export function isPieceOwner(user: AdminMeDto | null, piece: Pick<AdminPieceDto, 'createdById'>): boolean {
  return !!user && !!piece.createdById && piece.createdById === user.id;
}

/** True if the piece carries no owner data yet (pre-ownership migration / seed). */
export function isUnowned(piece: Pick<AdminPieceDto, 'createdById'>): boolean {
  return !piece.createdById;
}

export function canViewPiece(user: AdminMeDto | null, piece: Pick<AdminPieceDto, 'createdById'>): boolean {
  if (isSuperadmin(user)) return true;
  if (isUnowned(piece)) return true; // transitional: legacy / seeded data
  return isPieceOwner(user, piece);
}

export function canEditPiece(user: AdminMeDto | null, piece: Pick<AdminPieceDto, 'createdById'>): boolean {
  if (!user) return false;
  if (user.role === 'VIEWER') return false;
  if (isSuperadmin(user)) return true;
  if (isUnowned(piece)) return true; // transitional: anyone with edit role can claim legacy pieces
  return isPieceOwner(user, piece);
}

export function canDeletePiece(user: AdminMeDto | null, piece: Pick<AdminPieceDto, 'createdById'>): boolean {
  return canEditPiece(user, piece);
}

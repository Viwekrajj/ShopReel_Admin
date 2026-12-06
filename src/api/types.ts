export type AdminRole = 'SUPERADMIN' | 'EDITOR' | 'VIEWER';
export type AdminOrderStatus = 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PieceStatusFilter = 'live' | 'ending' | 'upcoming' | 'sold_out';
export type PieceTag = 'OUTER' | 'TOP' | 'KNIT' | 'BTM' | 'ACC';

export interface AdminMeDto {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

export interface LoginResponse {
  token: string;
  user: AdminMeDto;
}

export const PIECE_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'ONE_SIZE'] as const;
export type PieceSize = (typeof PIECE_SIZES)[number];

export interface PieceSizeStock {
  size: PieceSize;
  inventory: number;
  total: number;
}

export interface PieceColor {
  name: string;
  hex: string;
}

export const PIECE_PATTERNS = ['SOLID', 'STRIPED', 'PRINTED', 'CHECKED', 'GRAPHIC', 'COLORBLOCK'] as const;
export type PiecePattern = (typeof PIECE_PATTERNS)[number];

export const PIECE_FITS = ['SLIM', 'REGULAR', 'OVERSIZED', 'SKINNY', 'RELAXED', 'TAILORED'] as const;
export type PieceFit = (typeof PIECE_FITS)[number];

export const PIECE_SLEEVE_TYPES = ['FULL', 'HALF', 'THREE_QUARTER', 'SLEEVELESS'] as const;
export type PieceSleeveType = (typeof PIECE_SLEEVE_TYPES)[number];

export const PIECE_NECK_TYPES = ['ROUND', 'V_NECK', 'POLO', 'HENLEY', 'CREW', 'COLLARED', 'TURTLENECK'] as const;
export type PieceNeckType = (typeof PIECE_NECK_TYPES)[number];

export const PIECE_OCCASIONS = ['CASUAL', 'PARTY', 'FORMAL', 'WORKOUT', 'TRAVEL', 'LOUNGE'] as const;
export type PieceOccasion = (typeof PIECE_OCCASIONS)[number];

export const PIECE_SEASONS = ['SUMMER', 'WINTER', 'MONSOON', 'ALL_SEASON'] as const;
export type PieceSeason = (typeof PIECE_SEASONS)[number];

export interface PieceVideo {
  url: string;
  thumbnailUrl?: string;
}

export const MAX_PIECE_VIDEOS = 5;

export interface AdminPieceDto {
  id: string;
  title: string;
  makerId: string;
  price: number;
  distance: number;
  dropEndsSec: number;
  watching: number;
  inventory: number;
  total: number;
  tag: PieceTag;
  hue: number;
  fabric: string;
  imageUrl: string;
  /** @deprecated kept only to read legacy single-video payloads. New code uses `videos`. */
  videoUrl?: string;
  videos?: PieceVideo[];
  sizes?: PieceSizeStock[];
  colors?: PieceColor[];
  note?: string;

  // ---- Identity / classification
  skuCode?: string;
  brand?: string;

  // ---- Pricing (price = selling price; mrp = list price for discount calc)
  mrp?: number;
  hsnCode?: string;

  // ---- Description
  shortDescription?: string;
  description?: string;
  careInstructions?: string;

  // ---- Filterable attributes
  pattern?: PiecePattern;
  fit?: PieceFit;
  sleeveType?: PieceSleeveType;
  neckType?: PieceNeckType;
  occasion?: PieceOccasion;
  season?: PieceSeason;

  // ---- Compliance (Legal Metrology Act in India)
  manufacturerName?: string;
  manufacturerAddress?: string;
  countryOfOrigin?: string;
  netQuantity?: string;
  customerCareEmail?: string;
  customerCarePhone?: string;

  // ---- Logistics
  weightGrams?: number;
  dimensionsCm?: string;

  // ---- Returns / policy
  returnable?: boolean;
  returnWindowDays?: number;

  /** Admin user id of whoever created this piece. SUPERADMIN sees all; others only see their own. */
  createdById?: string;
  /** Display name for createdById (denormalized; backend can populate). */
  createdByName?: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface MakerDto {
  id: string;
  name: string;
  studio: string;
  hood: string;
  dist: number;
  follows: number;
  pieces: number;
  nextDrop: string;
  headHue: number;
  headshotUrl: string;
  philosophy: string;
  voiceLengthSec: number;
}

export interface AdminMakerDetailDto extends MakerDto {
  createdAt: string | null;
  updatedAt: string | null;
  pieceItems: AdminPieceDto[];
}

export interface AdminOrderDto {
  id: string;
  userId: string;
  title: string;
  maker: string;
  price: number;
  status: string;
  hue: number;
  imageUrl: string;
  createdAt: string | null;
}

export interface AdminOrderLineItem {
  title: string;
  maker: string;
  price: number;
  hue: number;
  imageUrl: string;
}

export interface AdminOrderDetailDto {
  id: string;
  userId: string;
  status: string;
  total: number;
  createdAt: string | null;
  lineItems: AdminOrderLineItem[];
  user: {
    userId: string;
    joinedAt: string | null;
    totalOrders: number;
    lifetimeRevenue: number;
  };
}

export interface AppUserListItem {
  id: string;
  name: string;
  email: string | null;
  savedCount: number;
  holdCount: number;
  orderCount: number;
  joinedAt: string | null;
}

export interface AppUserDetailDto extends AppUserListItem {
  lifetimeRevenue: number;
  recentOrders: AdminOrderDto[];
}

export interface AdminUserListItem {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  active: boolean;
  createdAt: string | null;
  lastLoginAt: string | null;
}

export interface DashboardDto {
  pieces: {
    total: number;
    live: number;
    endingSoon: number;
    upcoming: number;
    soldOut: number;
  };
  orders: {
    todayCount: number;
    todayRevenue: number;
    totalCount: number;
    byStatus: Record<AdminOrderStatus, number>;
  };
  makers: { total: number; withLivePieces: number };
  users: { total: number; newThisWeek: number };
  watchingRightNow: number;
}

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
}

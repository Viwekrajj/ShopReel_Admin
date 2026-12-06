import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  AdminMakerDetailDto,
  AdminMeDto,
  AdminOrderDetailDto,
  AdminOrderDto,
  AdminOrderStatus,
  AdminPieceDto,
  AdminRole,
  AdminUserListItem,
  AppUserDetailDto,
  AppUserListItem,
  DashboardDto,
  LoginResponse,
  MakerDto,
  PieceStatusFilter,
} from './types';

const cleanParams = (filters: object | undefined): Record<string, string | number> => {
  if (!filters) return {};
  const out: Record<string, string | number> = {};
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) out[k] = v as string | number;
  });
  return out;
};

// ---- Auth
export function useLogin() {
  return useMutation({
    mutationFn: async (payload: { email: string; password: string }) => {
      const { data } = await api.post<LoginResponse>('/admin/auth/login', payload);
      return data;
    },
  });
}

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await api.get<AdminMeDto>('/admin/me');
      return data;
    },
  });
}

// ---- Dashboard
export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const { data } = await api.get<DashboardDto>('/admin/dashboard');
      return data;
    },
  });
}

// ---- Pieces
export interface PiecesFilters {
  status?: PieceStatusFilter;
  q?: string;
  makerId?: string;
  /** Filter by the admin user who created the piece (ownership scoping). */
  createdById?: string;
  page?: number;
  size?: number;
}

export function usePieces(filters?: PiecesFilters) {
  return useQuery({
    queryKey: ['pieces', filters],
    queryFn: async () => {
      const { data } = await api.get<AdminPieceDto[]>('/admin/pieces', { params: cleanParams(filters) });
      return data;
    },
  });
}

export function usePiece(id: string | undefined) {
  return useQuery({
    queryKey: ['piece', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get<AdminPieceDto>(`/admin/pieces/${id}`);
      return data;
    },
  });
}

export function useCreatePiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<AdminPieceDto>) => {
      const { data } = await api.post<AdminPieceDto>('/admin/pieces', payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pieces'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdatePiece(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminPieceDto) => {
      const { data } = await api.put<AdminPieceDto>(`/admin/pieces/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pieces'] });
      qc.invalidateQueries({ queryKey: ['piece', id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeletePiece() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/pieces/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pieces'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// ---- Makers
export function useMakers(filters?: { q?: string }) {
  return useQuery({
    queryKey: ['makers', filters],
    queryFn: async () => {
      const { data } = await api.get<MakerDto[]>('/admin/makers', { params: cleanParams(filters) });
      return data;
    },
  });
}

export function useAllMakers() {
  return useQuery({
    queryKey: ['makers', 'all'],
    queryFn: async () => {
      const { data } = await api.get<MakerDto[]>('/admin/makers');
      return data;
    },
  });
}

export function useMaker(id: string | undefined) {
  return useQuery({
    queryKey: ['maker', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get<AdminMakerDetailDto>(`/admin/makers/${id}`);
      return data;
    },
  });
}

export function useCreateMaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<MakerDto>) => {
      const { data } = await api.post<MakerDto>('/admin/makers', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['makers'] }),
  });
}

export function useUpdateMaker(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: MakerDto) => {
      const { data } = await api.put<MakerDto>(`/admin/makers/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['makers'] });
      qc.invalidateQueries({ queryKey: ['maker', id] });
    },
  });
}

export function useDeleteMaker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/makers/${id}`);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['makers'] }),
  });
}

// ---- Orders
export interface OrdersFilters {
  status?: string;
  userId?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export function useOrders(filters?: OrdersFilters) {
  return useQuery({
    queryKey: ['orders', filters],
    queryFn: async () => {
      const { data } = await api.get<AdminOrderDto[]>('/admin/orders', { params: cleanParams(filters) });
      return data;
    },
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: ['order', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get<AdminOrderDetailDto>(`/admin/orders/${id}`);
      return data;
    },
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AdminOrderStatus }) => {
      const { data } = await api.put<AdminOrderDto>(`/admin/orders/${id}/status`, { status });
      return data;
    },
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['order', id] });
      const prev = qc.getQueryData<AdminOrderDetailDto>(['order', id]);
      if (prev) qc.setQueryData<AdminOrderDetailDto>(['order', id], { ...prev, status });
      return { prev };
    },
    onError: (_e, vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['order', vars.id], ctx.prev);
    },
    onSettled: (_d, _e, vars) => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['order', vars.id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// ---- App Users
export function useAppUsers(filters?: { q?: string; page?: number; size?: number }) {
  return useQuery({
    queryKey: ['users', filters],
    queryFn: async () => {
      const { data } = await api.get<AppUserListItem[]>('/admin/users', { params: cleanParams(filters) });
      return data;
    },
  });
}

export function useAppUser(id: string | undefined) {
  return useQuery({
    queryKey: ['user', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get<AppUserDetailDto>(`/admin/users/${id}`);
      return data;
    },
  });
}

// ---- Admin Users
export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await api.get<AdminUserListItem[]>('/admin/admin-users');
      return data;
    },
  });
}

export function useAdminUser(id: string | undefined) {
  return useQuery({
    queryKey: ['admin-user', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await api.get<AdminUserListItem[]>('/admin/admin-users');
      return data.find((u) => u.id === id) ?? null;
    },
  });
}

export interface AdminUserCreatePayload {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
}

export interface AdminUserUpdatePayload {
  name?: string;
  role?: AdminRole;
  active?: boolean;
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminUserCreatePayload) => {
      const { data } = await api.post<AdminUserListItem>('/admin/admin-users', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}

export function useUpdateAdminUser(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminUserUpdatePayload) => {
      const { data } = await api.put<AdminUserListItem>(`/admin/admin-users/${id}`, payload);
      return data;
    },
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: ['admin-users'] });
      const prev = qc.getQueryData<AdminUserListItem[]>(['admin-users']);
      if (prev) {
        qc.setQueryData<AdminUserListItem[]>(
          ['admin-users'],
          prev.map((u) => (u.id === id ? { ...u, ...payload } : u)),
        );
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['admin-users'], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      qc.invalidateQueries({ queryKey: ['admin-user', id] });
    },
  });
}

export function useSetAdminPassword(id: string) {
  return useMutation({
    mutationFn: async (payload: { password: string }) => {
      await api.put(`/admin/admin-users/${id}/password`, payload);
    },
  });
}

export function useDisableAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<AdminUserListItem>(`/admin/admin-users/${id}`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}

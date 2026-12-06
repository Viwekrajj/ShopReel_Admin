import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Pencil, Lock, ShieldOff, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/ui/Button';
import { Input, Field } from '@/ui/Input';
import { Select } from '@/ui/Select';
import { Card } from '@/ui/Card';
import { Badge } from '@/ui/Badge';
import { Pill } from '@/ui/Pill';
import { Avatar } from '@/ui/Avatar';
import { Table, THead, TBody, TR, TH, TD, EmptyState } from '@/ui/Table';
import { KebabMenu } from '@/ui/KebabMenu';
import { Modal } from '@/ui/Modal';
import { SkeletonRow } from '@/ui/Skeleton';
import {
  useAdminUsers,
  useCreateAdminUser,
  useDisableAdminUser,
  useUpdateAdminUser,
} from '@/api/hooks';
import { extractApiError } from '@/api/client';
import { formatDateTime } from '@/lib/format';
import { useAuth } from '@/auth/AuthProvider';
import type { AdminRole } from '@/api/types';

const roleOptions: Array<{ value: AdminRole; label: string }> = [
  { value: 'VIEWER', label: 'Viewer' },
  { value: 'EDITOR', label: 'Editor' },
  { value: 'SUPERADMIN', label: 'Superadmin' },
];

function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const createSchema = z.object({
  name: z.string().min(1, 'Name required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'At least 8 characters'),
  role: z.enum(['VIEWER', 'EDITOR', 'SUPERADMIN']),
});

type CreateValues = z.infer<typeof createSchema>;

function CreateAdminModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateAdminUser();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', email: '', password: '', role: 'EDITOR' },
  });

  useEffect(() => {
    if (!open) reset({ name: '', email: '', password: '', role: 'EDITOR' });
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await create.mutateAsync(values);
      toast.success('Admin created');
      onClose();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Admin"
      description="Create a new staff account."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button onClick={onSubmit} loading={create.isPending}>
            Create admin
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <Field label="Name" required error={errors.name?.message}>
          <Input invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="Email" required error={errors.email?.message}>
          <Input type="email" invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label="Password" required error={errors.password?.message}>
          <Input type="password" invalid={!!errors.password} {...register('password')} />
        </Field>
        <Field label="Role" required error={errors.role?.message}>
          <Select options={roleOptions.map((r) => ({ value: r.value, label: r.label }))} {...register('role')} />
        </Field>
      </form>
    </Modal>
  );
}

export function AdminsListPage({ defaultCreateOpen = false }: { defaultCreateOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [createOpen, setCreateOpen] = useState(defaultCreateOpen);
  const debouncedQ = useDebounced(q);
  const adminsQuery = useAdminUsers();
  const updateAdmin = useUpdateAdminUser('');
  const disableAdmin = useDisableAdminUser();

  const items = useMemo(() => {
    const all = adminsQuery.data ?? [];
    if (!debouncedQ) return all;
    const needle = debouncedQ.toLowerCase();
    return all.filter(
      (a) => a.name.toLowerCase().includes(needle) || a.email.toLowerCase().includes(needle),
    );
  }, [adminsQuery.data, debouncedQ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder="Search admins…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
          New Admin
        </Button>
      </div>

      <Card className="overflow-hidden">
        <Table>
          <THead>
            <TR hover={false}>
              <TH className="w-[60px]" />
              <TH>Name</TH>
              <TH>Email</TH>
              <TH>Role</TH>
              <TH>Active</TH>
              <TH className="text-right">Last login</TH>
              <TH className="w-[60px]" />
            </TR>
          </THead>
          <TBody>
            {adminsQuery.isLoading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={7} />)
              : items.map((a) => {
                  const isSelf = user?.id === a.id;
                  return (
                    <TR
                      key={a.id}
                      onClick={() => navigate(`/admin-users/${a.id}`)}
                      className="cursor-pointer"
                    >
                      <TD>
                        <Avatar name={a.name} size="md" />
                      </TD>
                      <TD className="font-medium">
                        {a.name}
                        {isSelf ? <span className="text-2xs text-inkFaint ml-2">you</span> : null}
                      </TD>
                      <TD className="text-inkDim text-xs">{a.email}</TD>
                      <TD>
                        <Badge tone={a.role === 'SUPERADMIN' ? 'accent' : 'neutral'}>{a.role}</Badge>
                      </TD>
                      <TD onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={async () => {
                            try {
                              if (a.active) {
                                await disableAdmin.mutateAsync(a.id);
                                toast.success('Admin disabled');
                              } else {
                                await updateAdmin.mutateAsync({ active: true });
                                toast.success('Admin enabled');
                              }
                            } catch (err) {
                              toast.error(extractApiError(err).message);
                            }
                          }}
                          title={isSelf ? "You can't disable your own account" : ''}
                          className="disabled:cursor-not-allowed"
                        >
                          <Pill status={a.active ? 'active' : 'inactive'}>
                            {a.active ? 'Active' : 'Disabled'}
                          </Pill>
                        </button>
                      </TD>
                      <TD className="text-right text-xs text-inkFaint font-mono">
                        {a.lastLoginAt ? formatDateTime(a.lastLoginAt) : '—'}
                      </TD>
                      <TD onClick={(e) => e.stopPropagation()}>
                        <KebabMenu
                          items={[
                            {
                              label: 'Edit',
                              icon: <Pencil className="h-3.5 w-3.5" />,
                              onClick: () => navigate(`/admin-users/${a.id}`),
                            },
                            {
                              label: 'Reset password',
                              icon: <Lock className="h-3.5 w-3.5" />,
                              onClick: () => navigate(`/admin-users/${a.id}#password`),
                            },
                            {
                              label: a.active ? 'Disable' : 'Enable',
                              icon: a.active ? (
                                <ShieldOff className="h-3.5 w-3.5" />
                              ) : (
                                <Shield className="h-3.5 w-3.5" />
                              ),
                              destructive: a.active,
                              disabled: isSelf,
                              onClick: () => navigate(`/admin-users/${a.id}`),
                            },
                          ]}
                        />
                      </TD>
                    </TR>
                  );
                })}
          </TBody>
        </Table>
        {!adminsQuery.isLoading && items.length === 0 ? (
          <EmptyState icon={<Shield className="h-6 w-6" />} title="No admins yet" />
        ) : null}
        <div className="flex items-center justify-between p-3 text-xs text-inkFaint">
          <span>{items.length === 0 ? 'No results' : `${items.length} ${items.length === 1 ? 'admin' : 'admins'}`}</span>
        </div>
      </Card>

      <CreateAdminModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}

export default AdminsListPage;

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Lock, ShieldOff, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/Button';
import { Input, Field } from '@/ui/Input';
import { Select } from '@/ui/Select';
import { Card, CardHeader } from '@/ui/Card';
import { Badge } from '@/ui/Badge';
import { Skeleton } from '@/ui/Skeleton';
import {
  useAdminUser,
  useDisableAdminUser,
  useSetAdminPassword,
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

const profileSchema = z.object({
  name: z.string().min(1, 'Name required'),
  role: z.enum(['VIEWER', 'EDITOR', 'SUPERADMIN']),
});

type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    password: z.string().min(8, 'At least 8 characters'),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });

type PasswordValues = z.infer<typeof passwordSchema>;

export function AdminFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const adminQuery = useAdminUser(id);
  const updateAdmin = useUpdateAdminUser(id ?? '');
  const setPassword = useSetAdminPassword(id ?? '');
  const disableAdmin = useDisableAdminUser();
  const [resetSuccess, setResetSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', role: 'EDITOR' },
  });

  useEffect(() => {
    if (!adminQuery.data) return;
    reset({ name: adminQuery.data.name, role: adminQuery.data.role });
  }, [adminQuery.data, reset]);

  const {
    register: registerPwd,
    handleSubmit: handleSubmitPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  });

  if (adminQuery.isLoading || !adminQuery.data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const a = adminQuery.data;
  const isSelf = user?.id === a.id;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateAdmin.mutateAsync(values);
      toast.success('Admin saved');
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  });

  const onSubmitPwd = handleSubmitPwd(async (values) => {
    try {
      await setPassword.mutateAsync({ password: values.password });
      toast.success('Password reset');
      resetPwd({ password: '', confirm: '' });
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 3000);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  });

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin-users" className="text-xs text-inkDim hover:text-accent inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to admins
        </Link>
        <div className="mt-1 flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-semibold text-ink">{a.name}</h1>
          <Badge tone={a.role === 'SUPERADMIN' ? 'accent' : 'neutral'}>{a.role}</Badge>
          <Badge tone={a.active ? 'success' : 'neutral'}>{a.active ? 'Active' : 'Disabled'}</Badge>
          {isSelf ? <span className="text-2xs text-inkFaint">this is you</span> : null}
        </div>
        <p className="text-xs text-inkFaint mt-1 font-mono">
          {a.email} · last login {a.lastLoginAt ? formatDateTime(a.lastLoginAt) : '—'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6">
          <CardHeader title="Profile" className="-mx-6 -mt-6 mb-6 px-6 py-5" />
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Name" required error={errors.name?.message}>
              <Input invalid={!!errors.name} {...register('name')} />
            </Field>
            <Field label="Email" hint="Email is set at creation and cannot be changed.">
              <Input value={a.email} disabled />
            </Field>
            <Field label="Role" required error={errors.role?.message}>
              <Select
                options={roleOptions.map((r) => ({ value: r.value, label: r.label }))}
                disabled={isSelf}
                {...register('role')}
              />
              {isSelf ? (
                <p className="text-xs text-inkFaint mt-1">You cannot change your own role.</p>
              ) : null}
            </Field>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => navigate('/admin-users')}>
                Cancel
              </Button>
              <Button type="submit" loading={updateAdmin.isPending || isSubmitting}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card id="password" className="p-6">
            <CardHeader title="Reset Password" className="-mx-6 -mt-6 mb-6 px-6 py-5" />
            <form onSubmit={onSubmitPwd} className="space-y-4">
              <Field label="New password" required error={pwdErrors.password?.message}>
                <Input type="password" invalid={!!pwdErrors.password} {...registerPwd('password')} />
              </Field>
              <Field label="Confirm password" required error={pwdErrors.confirm?.message}>
                <Input type="password" invalid={!!pwdErrors.confirm} {...registerPwd('confirm')} />
              </Field>
              {resetSuccess ? <p className="text-xs text-success">Password updated.</p> : null}
              <Button type="submit" loading={setPassword.isPending} leftIcon={<Lock className="h-4 w-4" />}>
                Reset password
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <CardHeader title="Account state" className="-mx-6 -mt-6 mb-4 px-6 py-5" />
            <p className="text-xs text-inkDim mb-3">
              {a.active
                ? 'Disabling this admin immediately revokes all access (soft delete).'
                : 'This admin is disabled and cannot sign in. Re-enable to restore access.'}
            </p>
            <Button
              variant={a.active ? 'danger' : 'primary'}
              disabled={isSelf}
              loading={disableAdmin.isPending || updateAdmin.isPending}
              leftIcon={a.active ? <ShieldOff className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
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
            >
              {a.active ? 'Disable account' : 'Enable account'}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default AdminFormPage;

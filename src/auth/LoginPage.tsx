import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/ui/Button';
import { Input, Field } from '@/ui/Input';
import { useLogin } from '@/api/hooks';
import { useAuth } from './AuthProvider';
import { extractApiError } from '@/api/client';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password required'),
});

type Values = z.infer<typeof schema>;

interface LocationState {
  from?: { pathname: string };
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const loginMutation = useLogin();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const result = await loginMutation.mutateAsync(values);
      login(result.token, result.user);
      const state = location.state as LocationState | null;
      const target = state?.from?.pathname && state.from.pathname !== '/login' ? state.from.pathname : '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err);
      setServerError(apiErr.message === 'Network Error' ? 'Cannot reach server' : 'Invalid email or password');
    }
  });

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white/95 backdrop-blur border border-line rounded-lg shadow-soft p-8">
        <div className="flex flex-col items-center mb-6">
          <div className="h-10 w-10 rounded-lg bg-accent flex items-center justify-center mb-3">
            <span className="text-white font-bold text-lg font-mono">S</span>
          </div>
          <h1 className="text-base font-semibold text-ink">Sign in to ShopReel Admin</h1>
          <p className="text-xs text-inkDim mt-1">Internal staff console</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Email" error={errors.email?.message} required>
            <Input
              type="email"
              autoComplete="email"
              placeholder="you@shopreel.app"
              leftIcon={<Mail className="h-4 w-4" />}
              invalid={!!errors.email}
              {...register('email')}
            />
          </Field>
          <Field label="Password" error={errors.password?.message} required>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                leftIcon={<Lock className="h-4 w-4" />}
                invalid={!!errors.password}
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md text-inkFaint hover:text-ink hover:bg-accentSoft"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          {serverError ? (
            <div className="text-xs text-danger bg-dangerSoft/40 border border-danger/20 rounded-md px-3 py-2">
              {serverError}
            </div>
          ) : null}

          <Button type="submit" className="w-full" loading={loginMutation.isPending}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}

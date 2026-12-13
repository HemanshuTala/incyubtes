import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser(values.name, values.email, values.password);
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(extractApiError(error).message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent)] font-semibold mb-2">
          Join Stagecraft
        </p>
        <h1 className="text-3xl font-semibold mb-2">Create your account</h1>
        <p className="text-sm text-[var(--color-ink-muted)] mb-6">
          Reserve seats in seconds and manage all of your bookings in one place.
        </p>

        {serverError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 p-3 bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/30 text-xs text-[var(--color-accent)]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            >
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              {...register('name')}
              className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
              placeholder="Priya Sharma"
            />
            {errors.name && (
              <p className="text-xs text-[var(--color-accent)] mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            >
              Email Address
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
              placeholder="priya@example.com"
            />
            {errors.email && (
              <p className="text-xs text-[var(--color-accent)] mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                {...register('password')}
                className="w-full px-3.5 py-2.5 pr-10 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
                placeholder="At least 8 chars with a letter and number"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-[var(--color-accent)] mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[var(--color-ink)] text-white text-sm font-semibold hover:bg-[var(--color-accent)] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 pt-5 border-t border-[var(--color-border)] text-xs text-[var(--color-ink-muted)] text-center">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

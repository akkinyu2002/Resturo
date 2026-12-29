import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { ROLE_LABELS } from '../constants/domain';
import { useStaffAuth } from '../context/StaffAuthContext';
import { restaurantApi } from '../services/api/client';
import type { StaffBootstrapStatus } from '../types/domain';
import { staffLoginSchema, staffOwnerSetupSchema } from '../utils/validation';

interface LoginValues {
  email: string;
  password: string;
}

interface SetupValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function StaffLoginPage() {
  const { login, setupOwner, isAuthenticated } = useStaffAuth();
  const navigate = useNavigate();

  const [bootstrap, setBootstrap] = useState<StaffBootstrapStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(staffLoginSchema),
    defaultValues: { email: 'owner@patanhearth.np', password: '' },
  });

  const setupForm = useForm<SetupValues>({
    resolver: zodResolver(staffOwnerSetupSchema),
    defaultValues: {
      name: 'Aakash Shrestha',
      email: 'owner@patanhearth.np',
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/staff', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    let active = true;
    restaurantApi
      .getStaffBootstrapStatus()
      .then((res) => {
        if (active) setBootstrap(res);
      })
      .catch(() => {
        if (active) {
          setBootstrap({
            needs_setup: false,
            mode: 'express',
            configured_via_env: false,
            staff_directory: [],
          });
        }
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (values: LoginValues) => {
    setErrorMsg(null);
    try {
      const auth = await login(values.email, values.password);
      toast.success(`Welcome back, ${auth.staff.name}`);
      navigate('/staff', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleOwnerSetup = async (values: SetupValues) => {
    setErrorMsg(null);
    try {
      const auth = await setupOwner(values);
      toast.success(`Owner account ready for ${auth.staff.name}`);
      navigate('/staff', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete owner setup.');
    }
  };

  const showFirstRunSetup = Boolean(bootstrap?.needs_setup && bootstrap.mode === 'express');

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1F1F1D]">
      <header className="border-b border-[#E4DFD5] bg-[#FAF8F5]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#5E5B55] hover:text-[#1F1F1D]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to tables
          </Link>
          <span className="font-display text-lg font-semibold text-[#1F1F1D]">Patan Hearth</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E4DFD5] bg-white p-7 sm:p-8">
          {loadingStatus ? (
            <p className="py-12 text-center text-sm text-[#5E5B55]">Checking authentication status…</p>
          ) : showFirstRunSetup ? (
            <>
              <div className="flex items-center gap-2 text-xs font-medium text-[#2F4F3E]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                First-run owner setup
              </div>
              <h1 className="mt-2 font-display text-2xl font-semibold text-[#1F1F1D]">
                Create your owner password
              </h1>
              <p className="mt-1.5 text-sm text-[#5E5B55]">
                No staff password has been configured yet. Choose a password to lock the dashboard — stored securely as a salted scrypt hash on the server.
              </p>

              <form onSubmit={setupForm.handleSubmit(handleOwnerSetup)} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="setup-name" className="block text-xs font-medium text-[#1F1F1D]">
                    Owner name
                  </label>
                  <input
                    id="setup-name"
                    type="text"
                    {...setupForm.register('name')}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-3 text-sm focus:border-[#2F4F3E] focus:bg-white focus:outline-none"
                  />
                  {setupForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{setupForm.formState.errors.name.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="setup-email" className="block text-xs font-medium text-[#1F1F1D]">
                    Owner email
                  </label>
                  <input
                    id="setup-email"
                    type="email"
                    {...setupForm.register('email')}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-3 text-sm focus:border-[#2F4F3E] focus:bg-white focus:outline-none"
                  />
                  {setupForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{setupForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="setup-password" className="block text-xs font-medium text-[#1F1F1D]">
                    New password (8+ characters)
                  </label>
                  <input
                    id="setup-password"
                    type="password"
                    autoComplete="new-password"
                    {...setupForm.register('password')}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-3 text-sm focus:border-[#2F4F3E] focus:bg-white focus:outline-none"
                  />
                  {setupForm.formState.errors.password && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{setupForm.formState.errors.password.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="setup-confirm" className="block text-xs font-medium text-[#1F1F1D]">
                    Confirm password
                  </label>
                  <input
                    id="setup-confirm"
                    type="password"
                    autoComplete="new-password"
                    {...setupForm.register('confirmPassword')}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-3 text-sm focus:border-[#2F4F3E] focus:bg-white focus:outline-none"
                  />
                  {setupForm.formState.errors.confirmPassword && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{setupForm.formState.errors.confirmPassword.message}</p>
                  )}
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 p-3 text-xs text-[#B91C1C]" role="alert">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={setupForm.formState.isSubmitting}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#2F4F3E] px-4 text-sm font-medium text-white transition-colors hover:bg-[#233C2E] disabled:opacity-60"
                >
                  {setupForm.formState.isSubmitting ? 'Saving…' : 'Set owner password & enter dashboard'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="font-display text-2xl font-semibold text-[#1F1F1D]">
                Staff &amp; kitchen sign in
              </h1>
              <p className="mt-1.5 text-sm text-[#5E5B55]">
                Access live orders, kitchen display, service requests, table sessions, and QR management.
              </p>

              <form onSubmit={loginForm.handleSubmit(handleLogin)} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="staff-email" className="block text-xs font-medium text-[#1F1F1D]">
                    Staff email
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    autoComplete="email"
                    {...loginForm.register('email')}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-3 text-sm focus:border-[#2F4F3E] focus:bg-white focus:outline-none"
                  />
                  {loginForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{loginForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="staff-password" className="block text-xs font-medium text-[#1F1F1D]">
                    Password
                  </label>
                  <input
                    id="staff-password"
                    type="password"
                    autoComplete="current-password"
                    {...loginForm.register('password')}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-3 text-sm focus:border-[#2F4F3E] focus:bg-white focus:outline-none"
                  />
                  {loginForm.formState.errors.password && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{loginForm.formState.errors.password.message}</p>
                  )}
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 p-3 text-xs text-[#B91C1C]" role="alert">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginForm.formState.isSubmitting}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#2F4F3E] px-4 text-sm font-medium text-white transition-colors hover:bg-[#233C2E] disabled:opacity-60"
                >
                  {loginForm.formState.isSubmitting ? 'Signing in…' : 'Sign in'}
                </button>
              </form>

              {bootstrap && bootstrap.staff_directory.length > 0 && (
                <div className="mt-6 border-t border-[#F0ECE4] pt-4">
                  <p className="text-xs font-medium text-[#5E5B55]">Configured staff roles</p>
                  <ul className="mt-2 space-y-1 text-xs text-[#5E5B55]">
                    {bootstrap.staff_directory.map((s) => (
                      <li key={s.staff_id} className="flex items-center justify-between">
                        <span className="font-mono text-[11px]">{s.email}</span>
                        <span>{ROLE_LABELS[s.role]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

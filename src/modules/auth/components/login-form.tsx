'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signIn } from '../actions';
import { signInSchema, type SignInInput } from '../schema';

const MAX_FAILURES = 5;
const LOCK_SECONDS = 60;

/** SCR-AUTH-01 (M00 §4.1). */
export function LoginForm({ next }: { next?: string | undefined }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', next },
    mode: 'onTouched',
  });

  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const locked = lockedUntil !== null && now < lockedUntil;
  const remaining = locked ? Math.ceil((lockedUntil - now) / 1000) : 0;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await signIn(values);
      if (result.ok) {
        router.replace(result.data.redirectTo);
        router.refresh();
        return;
      }
      form.resetField('password');
      setFormError(result.error.message);
      if (result.error.subCode === 'INVALID_CREDENTIALS') {
        const count = failures + 1;
        setFailures(count);
        if (count >= MAX_FAILURES) {
          setLockedUntil(Date.now() + LOCK_SECONDS * 1000);
          setNow(Date.now());
          setFailures(0);
        }
      }
    });
  });

  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField id="email" label="Adresse e-mail" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...form.register('email')}
        />
      </FormField>
      <FormField id="password" label="Mot de passe" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? 'password-error' : undefined}
          {...form.register('password')}
        />
      </FormField>

      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      {locked ? (
        <Alert tone="warning">
          Trop d&apos;échecs successifs. Nouvel essai possible dans{' '}
          <span className="tabular-nums">{remaining}</span> s.
        </Alert>
      ) : null}

      <Button type="submit" pending={pending} disabled={locked}>
        Se connecter
      </Button>
      <Link
        href="/login/reset"
        className="text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Mot de passe oublié ?
      </Link>
    </form>
  );
}

'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { updatePassword } from '../actions';
import { newPasswordSchema, PASSWORD_MIN_LENGTH, type NewPasswordInput } from '../schema';

/** SCR-AUTH-03 (FR-AUTH-004). */
export function NewPasswordForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const form = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
    mode: 'onTouched',
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await updatePassword(values);
      if (result.ok) {
        router.replace(result.data.redirectTo);
        router.refresh();
        return;
      }
      setExpired(result.error.subCode === 'LINK_EXPIRED');
      setFormError(result.error.message);
    });
  });

  const { errors } = form.formState;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField
        id="newPassword"
        label="Nouveau mot de passe"
        hint={`${PASSWORD_MIN_LENGTH} caractères minimum.`}
        error={errors.newPassword?.message}
      >
        <Input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.newPassword}
          aria-describedby={errors.newPassword ? 'newPassword-error' : 'newPassword-hint'}
          {...form.register('newPassword')}
        />
      </FormField>
      <FormField id="confirmPassword" label="Confirmation" error={errors.confirmPassword?.message}>
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.confirmPassword}
          aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
          {...form.register('confirmPassword')}
        />
      </FormField>
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      {expired ? (
        <Link
          href="/login/reset"
          className="text-center text-sm text-primary underline-offset-4 hover:underline"
        >
          Demander un nouveau lien
        </Link>
      ) : null}
      <Button type="submit" pending={pending}>
        Enregistrer le mot de passe
      </Button>
    </form>
  );
}

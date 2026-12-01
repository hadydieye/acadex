'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestPasswordReset } from '../actions';
import { passwordResetRequestSchema, type PasswordResetRequestInput } from '../schema';

/** SCR-AUTH-02. Message identique que l'adresse existe ou non. */
export function ResetRequestForm() {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<PasswordResetRequestInput>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await requestPasswordReset(values);
      if (result.ok) setSent(true);
      else setFormError(result.error.message);
    });
  });

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="success">
          Si cette adresse correspond au compte ACADEX, un lien de réinitialisation vient
          d&apos;être envoyé. Il est valable pour une durée limitée.
        </Alert>
        <Link
          href="/login"
          className="text-center text-sm text-primary underline-offset-4 hover:underline"
        >
          Retour à la connexion
        </Link>
      </div>
    );
  }

  const error = form.formState.errors.email?.message;
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField id="email" label="Adresse e-mail" error={error}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!error}
          aria-describedby={error ? 'email-error' : undefined}
          {...form.register('email')}
        />
      </FormField>
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      <Button type="submit" pending={pending}>
        Recevoir un lien
      </Button>
      <Link
        href="/login"
        className="text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Retour à la connexion
      </Link>
    </form>
  );
}

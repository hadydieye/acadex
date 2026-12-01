'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { FormField } from '@/components/shared/form-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { applyActionError } from '@/lib/form';
import { createAcademicYear, updateAcademicYear } from '../actions';
import { createAcademicYearSchema, type CreateAcademicYearInput } from '../schema';

type YearValues = { id: string; label: string; startDate: string; endDate: string };

/** SCR-ACAD-06 : création ou modification d'une année universitaire (FR-ACAD-001). */
export function YearFormDialog({
  year,
  suggestedLabel,
  trigger,
}: {
  year?: YearValues;
  suggestedLabel?: string;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateAcademicYearInput>({
    resolver: zodResolver(createAcademicYearSchema),
    mode: 'onTouched',
    defaultValues: {
      label: year?.label ?? suggestedLabel ?? '',
      startDate: year?.startDate ?? '',
      endDate: year?.endDate ?? '',
      isCurrent: false,
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = year
        ? await updateAcademicYear({ id: year.id, ...values })
        : await createAcademicYear(values);
      if (!result.ok) {
        setFormError(
          applyActionError(form, result.error, {
            DUPLICATE_NAME: 'label',
            DATE_OUT_OF_RANGE: 'startDate',
          }),
        );
        return;
      }
      toast.success(year ? 'Année modifiée.' : 'Année créée.');
      setOpen(false);
      if (!year) form.reset();
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={year ? 'Modifier l’année' : 'Nouvelle année universitaire'}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormField
            id="year-label"
            label="Libellé"
            hint="Format recommandé : 2026-2027"
            error={errors.label?.message}
          >
            <Input id="year-label" aria-invalid={!!errors.label} {...form.register('label')} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="year-start" label="Début" error={errors.startDate?.message}>
              <Input
                id="year-start"
                type="date"
                aria-invalid={!!errors.startDate}
                {...form.register('startDate')}
              />
            </FormField>
            <FormField id="year-end" label="Fin" error={errors.endDate?.message}>
              <Input
                id="year-end"
                type="date"
                aria-invalid={!!errors.endDate}
                {...form.register('endDate')}
              />
            </FormField>
          </div>
          {year ? null : (
            <label className="flex min-h-11 items-center gap-3 text-sm md:min-h-9">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                {...form.register('isCurrent')}
              />
              Définir comme année courante
            </label>
          )}
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Button type="submit" pending={pending}>
            {year ? 'Enregistrer' : 'Créer l’année'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

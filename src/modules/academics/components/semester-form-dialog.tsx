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
import { formatDate } from '@/lib/utils';
import { applyActionError } from '@/lib/form';
import { createSemester, updateSemester } from '../actions';
import { createSemesterSchema, type CreateSemesterInput } from '../schema';

type Year = { id: string; label: string; startDate: string; endDate: string; isCurrent: boolean };
type SemesterValues = {
  id: string;
  name: string;
  orderIndex: number;
  startDate: string;
  endDate: string;
};

/** SCR-ACAD-06 : création ou modification d'un semestre (FR-ACAD-002, BR-014). */
export function SemesterFormDialog({
  year,
  semester,
  nextOrderIndex = 1,
  trigger,
}: {
  year: Year;
  semester?: SemesterValues;
  nextOrderIndex?: number;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreateSemesterInput>({
    resolver: zodResolver(createSemesterSchema),
    mode: 'onTouched',
    defaultValues: {
      academicYearId: year.id,
      name: semester?.name ?? `Semestre ${nextOrderIndex}`,
      orderIndex: semester?.orderIndex ?? nextOrderIndex,
      startDate: semester?.startDate ?? '',
      endDate: semester?.endDate ?? '',
      isCurrent: false,
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = semester
        ? await updateSemester({
            id: semester.id,
            name: values.name,
            orderIndex: values.orderIndex,
            startDate: values.startDate,
            endDate: values.endDate,
          })
        : await createSemester(values);
      if (!result.ok) {
        setFormError(
          applyActionError(form, result.error, {
            DUPLICATE_NAME: 'name',
            DATE_OUT_OF_RANGE: 'startDate',
          }),
        );
        return;
      }
      toast.success(semester ? 'Semestre modifié.' : 'Semestre créé.');
      setOpen(false);
      if (!semester) form.reset();
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        title={semester ? 'Modifier le semestre' : 'Nouveau semestre'}
        description={`Année ${year.label} : du ${formatDate(year.startDate)} au ${formatDate(year.endDate)}.`}
      >
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_96px]">
            <FormField id="semester-name" label="Nom" error={errors.name?.message}>
              <Input id="semester-name" aria-invalid={!!errors.name} {...form.register('name')} />
            </FormField>
            <FormField id="semester-order" label="Ordre" error={errors.orderIndex?.message}>
              <Input
                id="semester-order"
                type="number"
                min={1}
                max={12}
                aria-invalid={!!errors.orderIndex}
                {...form.register('orderIndex')}
              />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="semester-start" label="Début" error={errors.startDate?.message}>
              <Input
                id="semester-start"
                type="date"
                min={year.startDate}
                max={year.endDate}
                aria-invalid={!!errors.startDate}
                {...form.register('startDate')}
              />
            </FormField>
            <FormField id="semester-end" label="Fin" error={errors.endDate?.message}>
              <Input
                id="semester-end"
                type="date"
                min={year.startDate}
                max={year.endDate}
                aria-invalid={!!errors.endDate}
                {...form.register('endDate')}
              />
            </FormField>
          </div>
          {semester || !year.isCurrent ? null : (
            <label className="flex min-h-11 items-center gap-3 text-sm md:min-h-9">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                {...form.register('isCurrent')}
              />
              Définir comme semestre courant
            </label>
          )}
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Button type="submit" pending={pending}>
            {semester ? 'Enregistrer' : 'Créer le semestre'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

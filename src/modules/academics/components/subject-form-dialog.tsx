'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { applyActionError } from '@/lib/form';
import { createSubject } from '../actions';
import { DEFAULT_SUBJECT_COLOR } from '../rules';
import { createSubjectSchema, type CreateSubjectInput } from '../schema';
import { SubjectFields } from './subject-fields';

export function subjectDefaults(semesterId: string): CreateSubjectInput {
  return {
    semesterId,
    name: '',
    code: '',
    professorName: '',
    credits: 3,
    colorHex: DEFAULT_SUBJECT_COLOR,
    targetMasteryPct: 80,
  };
}

/** SCR-ACAD-06 : création d'une matière dans le semestre (FR-ACAD-004). */
export function SubjectFormDialog({
  semesterId,
  trigger,
}: {
  semesterId: string;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateSubjectInput>({
    resolver: zodResolver(createSubjectSchema),
    mode: 'onTouched',
    defaultValues: subjectDefaults(semesterId),
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await createSubject(values);
      if (!result.ok) {
        setFormError(applyActionError(form, result.error, { DUPLICATE_NAME: 'name' }));
        return;
      }
      toast.success('Matière créée.');
      setOpen(false);
      form.reset(subjectDefaults(semesterId));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title="Nouvelle matière">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <SubjectFields form={form} idPrefix="subject" />
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Button type="submit" pending={pending}>
            Créer la matière
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

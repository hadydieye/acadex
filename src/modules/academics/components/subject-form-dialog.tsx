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
import { createSubject, updateSubject } from '../actions';
import { DEFAULT_SUBJECT_COLOR, SUBJECT_COLORS } from '../rules';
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

type SubjectValues = {
  id: string;
  name: string;
  code: string | null;
  professorName: string | null;
  credits: number;
  colorHex: string;
  targetMasteryPct: number;
};

function isPaletteColor(c: string): c is (typeof SUBJECT_COLORS)[number] {
  return (SUBJECT_COLORS as readonly string[]).includes(c);
}

/** SCR-ACAD-06 : création ou modification d'une matière (FR-ACAD-004). */
export function SubjectFormDialog({
  semesterId,
  subject,
  trigger,
}: {
  semesterId: string;
  subject?: SubjectValues;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateSubjectInput>({
    resolver: zodResolver(createSubjectSchema),
    mode: 'onTouched',
    defaultValues: subject
      ? {
          semesterId,
          name: subject.name,
          code: subject.code ?? '',
          professorName: subject.professorName ?? '',
          credits: subject.credits,
          colorHex: isPaletteColor(subject.colorHex) ? subject.colorHex : DEFAULT_SUBJECT_COLOR,
          targetMasteryPct: subject.targetMasteryPct,
        }
      : subjectDefaults(semesterId),
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = subject
        ? await updateSubject({ ...values, id: subject.id })
        : await createSubject(values);
      if (!result.ok) {
        setFormError(applyActionError(form, result.error, { DUPLICATE_NAME: 'name' }));
        return;
      }
      toast.success(subject ? 'Matière modifiée.' : 'Matière créée.');
      setOpen(false);
      if (!subject) form.reset(subjectDefaults(semesterId));
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={subject ? 'Modifier la matière' : 'Nouvelle matière'}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <SubjectFields form={form} idPrefix={subject ? 'subject-edit' : 'subject'} />
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Button type="submit" pending={pending}>
            {subject ? 'Enregistrer' : 'Créer la matière'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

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
import { formatDate } from '@/lib/utils';
import { upsertLesson } from '../actions';
import type { LessonRow } from '../queries';
import { LESSON_TYPE_LABELS } from '../rules';
import { upsertLessonSchema, type UpsertLessonInput } from '../schema';

const SELECT_CLASS =
  'flex min-h-11 w-full rounded-md border border-input bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-9 md:text-sm';

/** SCR-ACAD-06 : création, modification et déplacement d'une leçon (FR-ACAD-007, BR-013). */
export function LessonFormDialog({
  chapterId,
  siblings,
  semester,
  lesson,
  trigger,
}: {
  chapterId: string;
  siblings: Array<{ id: string; title: string }>;
  semester: { startDate: string; endDate: string };
  lesson?: LessonRow;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const defaults: UpsertLessonInput = {
    chapterId,
    title: lesson?.title ?? '',
    lessonType: lesson?.lessonType ?? 'cm',
    scheduledDate: lesson?.scheduledDate ?? '',
  };
  const form = useForm<UpsertLessonInput>({
    resolver: zodResolver(upsertLessonSchema),
    mode: 'onTouched',
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await upsertLesson(lesson ? { ...values, id: lesson.id } : values);
      if (!result.ok) {
        setFormError(applyActionError(form, result.error, { MOVE_OUTSIDE_SUBJECT: 'chapterId' }));
        return;
      }
      const moved = lesson && result.data.chapterId !== chapterId;
      toast.success(moved ? 'Leçon déplacée.' : lesson ? 'Leçon modifiée.' : 'Leçon créée.');
      if (result.data.warnings.includes('OUTSIDE_SEMESTER')) {
        toast.warning(
          `La date est hors du semestre (${formatDate(semester.startDate)} – ${formatDate(semester.endDate)}).`,
          { duration: 8000 },
        );
      }
      setOpen(false);
      if (!lesson) form.reset(defaults);
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={lesson ? 'Modifier la leçon' : 'Nouvelle leçon'}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormField id="lesson-title" label="Titre" error={errors.title?.message}>
            <Input id="lesson-title" aria-invalid={!!errors.title} {...form.register('title')} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="lesson-type" label="Type de séance" error={errors.lessonType?.message}>
              <select id="lesson-type" className={SELECT_CLASS} {...form.register('lessonType')}>
                {Object.entries(LESSON_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              id="lesson-date"
              label="Date (facultative)"
              error={errors.scheduledDate?.message}
            >
              <Input id="lesson-date" type="date" {...form.register('scheduledDate')} />
            </FormField>
          </div>
          {lesson && siblings.length > 1 ? (
            <FormField
              id="lesson-chapter"
              label="Chapitre"
              hint="Déplacement possible vers un autre chapitre de la même matière."
              error={errors.chapterId?.message}
            >
              <select id="lesson-chapter" className={SELECT_CLASS} {...form.register('chapterId')}>
                {siblings.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Button type="submit" pending={pending}>
            {lesson ? 'Enregistrer' : 'Créer la leçon'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

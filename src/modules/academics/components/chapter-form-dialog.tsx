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
import { createChapter, updateChapter } from '../actions';
import { createChapterSchema, type CreateChapterInput } from '../schema';

type ChapterValues = {
  id: string;
  title: string;
  description: string | null;
  difficulty: number;
  targetDate: string | null;
};

const DIFFICULTY_LABELS = ['Très facile', 'Facile', 'Moyen', 'Difficile', 'Très difficile'];

/** SCR-ACAD-06 : création ou modification d'un chapitre (FR-ACAD-005, BR-022). */
export function ChapterFormDialog({
  subjectId,
  semester,
  chapter,
  trigger,
}: {
  subjectId: string;
  semester: { startDate: string; endDate: string };
  chapter?: ChapterValues;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const defaults: CreateChapterInput = {
    subjectId,
    title: chapter?.title ?? '',
    description: chapter?.description ?? '',
    difficulty: chapter?.difficulty ?? 3,
    targetDate: chapter?.targetDate ?? '',
  };
  const form = useForm<CreateChapterInput>({
    resolver: zodResolver(createChapterSchema),
    mode: 'onTouched',
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = chapter
        ? await updateChapter({ ...values, id: chapter.id })
        : await createChapter(values);
      if (!result.ok) {
        setFormError(applyActionError(form, result.error, { DUPLICATE_NAME: 'title' }));
        return;
      }
      toast.success(chapter ? 'Chapitre modifié.' : 'Chapitre créé.');
      if (result.data.warnings.includes('OUTSIDE_SEMESTER')) {
        toast.warning(
          `La date cible est hors du semestre (${formatDate(semester.startDate)} – ${formatDate(semester.endDate)}).`,
          { duration: 8000 },
        );
      }
      setOpen(false);
      if (!chapter) form.reset(defaults);
      router.refresh();
    });
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={chapter ? 'Modifier le chapitre' : 'Nouveau chapitre'}>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormField id="chapter-title" label="Titre" error={errors.title?.message}>
            <Input id="chapter-title" aria-invalid={!!errors.title} {...form.register('title')} />
          </FormField>
          <FormField
            id="chapter-description"
            label="Description (facultative)"
            error={errors.description?.message}
          >
            <textarea
              id="chapter-description"
              rows={3}
              className="w-full rounded-md border border-input bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:text-sm"
              {...form.register('description')}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="chapter-difficulty"
              label="Difficulté"
              error={errors.difficulty?.message}
            >
              <select
                id="chapter-difficulty"
                className="flex min-h-11 w-full rounded-md border border-input bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-9 md:text-sm"
                {...form.register('difficulty')}
              >
                {DIFFICULTY_LABELS.map((label, i) => (
                  <option key={label} value={i + 1}>
                    {i + 1} — {label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              id="chapter-target"
              label="Date cible (facultative)"
              error={errors.targetDate?.message}
            >
              <Input id="chapter-target" type="date" {...form.register('targetDate')} />
            </FormField>
          </div>
          {formError ? <Alert tone="danger">{formError}</Alert> : null}
          <Button type="submit" pending={pending}>
            {chapter ? 'Enregistrer' : 'Créer le chapitre'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

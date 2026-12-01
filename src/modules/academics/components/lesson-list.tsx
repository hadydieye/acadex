'use client';

import { Check, GripVertical, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { StatusBadge, type StatusTone } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { cn, formatDate } from '@/lib/utils';
import { deleteLesson, reorderLessons, setLessonRead } from '../actions';
import type { LessonRow } from '../queries';
import { LESSON_TYPE_LABELS, lessonState, type LessonState } from '../rules';
import { DeleteEntityDialog } from './delete-entity-dialog';
import { LessonFormDialog } from './lesson-form-dialog';
import { ReorderButtons } from './reorder-buttons';
import { useReorderable } from './use-reorderable';

const STATE_META: Record<LessonState, { label: string; tone: StatusTone }> = {
  not_started: { label: 'Non commencée', tone: 'neutral' },
  in_progress: { label: 'En cours', tone: 'info' },
  read: { label: 'Lue', tone: 'success' },
};

/** Bouton « Marquer comme lue » : seule action qui marque une leçon (BR-087). */
export function ReadToggle({ lesson }: { lesson: LessonRow }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const result = await setLessonRead({ id: lesson.id, isRead: !lesson.isRead });
      if (!result.ok) {
        toast.error(result.error.message, { duration: 8000 });
        return;
      }
      router.refresh();
    });
  }

  return (
    <Button
      variant={lesson.isRead ? 'ghost' : 'outline'}
      size="sm"
      pending={pending}
      aria-pressed={lesson.isRead}
      onClick={toggle}
    >
      {lesson.isRead ? null : <Check strokeWidth={1.75} aria-hidden />}
      {lesson.isRead ? 'Marquer non lue' : 'Marquer comme lue'}
    </Button>
  );
}

/** Leçons ordonnables d'un chapitre (SCR-ACAD-04, FR-ACAD-006 à -008, M06 §4.4). */
export function LessonList({
  chapterId,
  siblings,
  semester,
  lessons,
}: {
  chapterId: string;
  siblings: Array<{ id: string; title: string }>;
  semester: { startDate: string; endDate: string };
  lessons: LessonRow[];
}) {
  const { items, dragIndex, announcement, moveBy, dragProps } = useReorderable(
    lessons,
    (orderedIds) => reorderLessons({ chapterId, orderedIds }),
  );

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <ol className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
        {items.map((l, index) => {
          const state = STATE_META[lessonState(l.isRead, l.notesCount)];
          return (
            <li
              key={l.id}
              {...dragProps(index)}
              className={cn(
                'flex flex-col gap-3 p-3 sm:flex-row sm:items-center',
                dragIndex === index && 'opacity-50',
              )}
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <GripVertical
                  className="mt-0.5 hidden size-4 shrink-0 cursor-grab text-muted-foreground sm:block"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span className="w-6 shrink-0 text-sm tabular-nums text-muted-foreground">
                  {index + 1}.
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/academics/lessons/${l.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {l.title}
                    </Link>
                    <StatusBadge label={state.label} tone={state.tone} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {LESSON_TYPE_LABELS[l.lessonType]}
                    {l.scheduledDate ? ` · ${formatDate(l.scheduledDate)}` : ''}
                    {l.notesCount ? ` · ${l.notesCount} note${l.notesCount > 1 ? 's' : ''}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 pl-8 sm:pl-0">
                <ReadToggle lesson={l} />
                <ReorderButtons
                  scope="lessons"
                  index={index}
                  count={items.length}
                  title={l.title}
                  onMove={(delta) => moveBy(index, delta, 'lessons')}
                />
                <LessonFormDialog
                  chapterId={chapterId}
                  siblings={siblings}
                  semester={semester}
                  lesson={l}
                  trigger={
                    <Button variant="ghost" size="icon" aria-label={`Modifier ${l.title}`}>
                      <Pencil strokeWidth={1.75} aria-hidden />
                    </Button>
                  }
                />
                <DeleteEntityDialog
                  entity="lesson"
                  id={l.id}
                  onDelete={() => deleteLesson({ id: l.id })}
                  trigger={
                    <Button variant="ghost" size="icon" aria-label={`Supprimer ${l.title}`}>
                      <Trash2 strokeWidth={1.75} aria-hidden />
                    </Button>
                  }
                />
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

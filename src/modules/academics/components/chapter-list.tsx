'use client';

import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { cn, formatDate } from '@/lib/utils';
import { deleteChapter, reorderChapters } from '../actions';
import type { ChapterRow } from '../queries';
import { ChapterFormDialog } from './chapter-form-dialog';
import { DeleteEntityDialog } from './delete-entity-dialog';
import { ReorderButtons } from './reorder-buttons';
import { useReorderable } from './use-reorderable';

/** Chapitres ordonnables d'une matière (SCR-ACAD-03, FR-ACAD-006, FR-ACAD-012). */
export function ChapterList({
  subjectId,
  semester,
  chapters,
}: {
  subjectId: string;
  semester: { startDate: string; endDate: string };
  chapters: ChapterRow[];
}) {
  const { items, dragIndex, announcement, moveBy, dragProps } = useReorderable(
    chapters,
    (orderedIds) => reorderChapters({ subjectId, orderedIds }),
  );

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <ol className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
        {items.map((c, index) => (
          <li
            key={c.id}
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
                    href={`/academics/chapters/${c.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {c.title}
                  </Link>
                  <StatusBadge label={c.statusLabel} tone={c.statusTone} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {c.lessonsRead}/{c.lessonsTotal} leçons lues · {c.documentsCount} document
                  {c.documentsCount > 1 ? 's' : ''} · difficulté {c.difficulty}/5
                  {c.targetDate ? ` · cible ${formatDate(c.targetDate)}` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 pl-8 sm:pl-0">
              <span className="mr-2 font-heading text-lg font-bold tabular-nums">
                {Math.round(c.masteryPct)} %
              </span>
              <ReorderButtons
                scope="chapters"
                index={index}
                count={items.length}
                title={c.title}
                onMove={(delta) => moveBy(index, delta, 'chapters')}
              />
              <ChapterFormDialog
                subjectId={subjectId}
                semester={semester}
                chapter={c}
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Modifier ${c.title}`}>
                    <Pencil strokeWidth={1.75} aria-hidden />
                  </Button>
                }
              />
              <DeleteEntityDialog
                entity="chapter"
                id={c.id}
                onDelete={() => deleteChapter({ id: c.id })}
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Supprimer ${c.title}`}>
                    <Trash2 strokeWidth={1.75} aria-hidden />
                  </Button>
                }
              />
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

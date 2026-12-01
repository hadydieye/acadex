'use client';

import { ArrowDown, ArrowUp, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { cn, formatDate } from '@/lib/utils';
import { deleteChapter, reorderChapters } from '../actions';
import type { ChapterRow } from '../queries';
import { ChapterFormDialog } from './chapter-form-dialog';
import { DeleteEntityDialog } from './delete-entity-dialog';

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

/**
 * Chapitres ordonnables (FR-ACAD-006) : glisser-déposer à la souris et boutons Monter /
 * Descendre au clavier et au toucher. L'ordre est appliqué tout de suite puis persisté ; en cas
 * d'échec, l'ordre précédent est restauré.
 */
export function ChapterList({
  subjectId,
  semester,
  chapters,
}: {
  subjectId: string;
  semester: { startDate: string; endDate: string };
  chapters: ChapterRow[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(chapters);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [, startTransition] = useTransition();

  useEffect(() => setItems(chapters), [chapters]);

  function persist(next: ChapterRow[], movedTitle: string, position: number) {
    const previous = items;
    setItems(next);
    setAnnouncement(`${movedTitle} déplacé en position ${position} sur ${next.length}.`);
    startTransition(async () => {
      const result = await reorderChapters({ subjectId, orderedIds: next.map((c) => c.id) });
      if (!result.ok) {
        setItems(previous);
        toast.error(result.error.message, { duration: 8000 });
        return;
      }
      router.refresh();
    });
  }

  function moveBy(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const title = items[index]?.title ?? '';
    persist(move(items, index, target), title, target + 1);
    // Le focus suit l'élément déplacé (même bouton dans sa nouvelle ligne).
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>(`[data-move="${delta}"][data-index="${target}"]`)
        ?.focus();
    });
  }

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <ol className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
        {items.map((c, index) => (
          <li
            key={c.id}
            draggable
            onDragStart={(e) => {
              setDragIndex(index);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              if (dragIndex !== null) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex === null || dragIndex === index) return;
              persist(move(items, dragIndex, index), items[dragIndex]?.title ?? '', index + 1);
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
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
                  <span className="font-medium">{c.title}</span>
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
              <Button
                variant="ghost"
                size="icon"
                data-move={-1}
                data-index={index}
                disabled={index === 0}
                aria-label={`Monter ${c.title}`}
                onClick={() => moveBy(index, -1)}
              >
                <ArrowUp strokeWidth={1.75} aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                data-move={1}
                data-index={index}
                disabled={index === items.length - 1}
                aria-label={`Descendre ${c.title}`}
                onClick={() => moveBy(index, 1)}
              >
                <ArrowDown strokeWidth={1.75} aria-hidden />
              </Button>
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

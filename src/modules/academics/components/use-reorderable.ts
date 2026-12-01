'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition, type DragEvent } from 'react';
import { toast } from 'sonner';
import type { ActionResult } from '@/lib/action';

function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

/**
 * Liste ordonnable (FR-ACAD-006) : glisser-déposer à la souris, boutons Monter / Descendre au
 * clavier et au toucher. L'ordre s'applique tout de suite puis est persisté ; en cas d'échec,
 * l'ordre précédent est restauré. Les déplacements sont annoncés aux lecteurs d'écran.
 */
export function useReorderable<T extends { id: string; title: string }>(
  initial: T[],
  save: (orderedIds: string[]) => Promise<ActionResult<unknown>>,
) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [, startTransition] = useTransition();

  useEffect(() => setItems(initial), [initial]);

  function apply(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const previous = items;
    const next = move(items, from, to);
    setItems(next);
    setAnnouncement(
      `${items[from]?.title ?? ''} déplacé en position ${to + 1} sur ${next.length}.`,
    );
    startTransition(async () => {
      const result = await save(next.map((i) => i.id));
      if (!result.ok) {
        setItems(previous);
        toast.error(result.error.message, { duration: 8000 });
        return;
      }
      router.refresh();
    });
  }

  function moveBy(index: number, delta: -1 | 1, scope: string) {
    const target = index + delta;
    apply(index, target);
    // Le focus suit l'élément déplacé (même bouton dans sa nouvelle ligne).
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>(
          `[data-reorder="${scope}"][data-move="${delta}"][data-index="${target}"]`,
        )
        ?.focus();
    });
  }

  function dragProps(index: number) {
    return {
      draggable: true,
      onDragStart: (e: DragEvent) => {
        setDragIndex(index);
        e.dataTransfer.effectAllowed = 'move';
      },
      onDragOver: (e: DragEvent) => {
        if (dragIndex !== null) e.preventDefault();
      },
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        if (dragIndex !== null) apply(dragIndex, index);
        setDragIndex(null);
      },
      onDragEnd: () => setDragIndex(null),
    };
  }

  return { items, dragIndex, announcement, moveBy, dragProps };
}

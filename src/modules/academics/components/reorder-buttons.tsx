'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Boutons Monter / Descendre d'une liste ordonnable (FR-ACAD-006, accès clavier). */
export function ReorderButtons({
  scope,
  index,
  count,
  title,
  onMove,
}: {
  scope: string;
  index: number;
  count: number;
  title: string;
  onMove: (delta: -1 | 1) => void;
}) {
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        data-reorder={scope}
        data-move={-1}
        data-index={index}
        disabled={index === 0}
        aria-label={`Monter ${title}`}
        onClick={() => onMove(-1)}
      >
        <ArrowUp strokeWidth={1.75} aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        data-reorder={scope}
        data-move={1}
        data-index={index}
        disabled={index === count - 1}
        aria-label={`Descendre ${title}`}
        onClick={() => onMove(1)}
      >
        <ArrowDown strokeWidth={1.75} aria-hidden />
      </Button>
    </>
  );
}

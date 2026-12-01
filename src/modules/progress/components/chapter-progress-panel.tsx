'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { setChapterStatus, updateSelfRating } from '../actions';
import { SELF_RATING_LEVELS } from '../schema';
import type { StatusOverride } from '../status';

const FORCEABLE: Array<{ value: StatusOverride; label: string }> = [
  { value: 'in_progress', label: 'En cours' },
  { value: 'read', label: 'Lu' },
  { value: 'to_review', label: 'À réviser' },
];

/**
 * Panneau de progression d'un chapitre (SCR-PROG-03, FR-PROG-004 et -005) : auto-évaluation
 * sur 5 niveaux et forçage manuel de l'état. « Maîtrisé » n'est jamais proposé (BR-083).
 */
export function ChapterProgressPanel({
  chapterId,
  selfRatingPct,
  statusOverride,
}: {
  chapterId: string;
  selfRatingPct: number;
  statusOverride: StatusOverride | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: { message: string } }>, done: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error?.message ?? 'Échec.', { duration: 8000 });
        return;
      }
      toast.success(done);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2" disabled={pending}>
        <legend className="mb-1 text-sm font-medium">Où en êtes-vous ?</legend>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Auto-évaluation">
          {SELF_RATING_LEVELS.map((level) => {
            const checked = level.value === selfRatingPct;
            return (
              <Button
                key={level.value}
                type="button"
                role="radio"
                aria-checked={checked}
                variant={checked ? 'default' : 'outline'}
                size="sm"
                onClick={() =>
                  checked
                    ? undefined
                    : run(
                        () => updateSelfRating({ chapterId, selfRatingPct: level.value }),
                        'Auto-évaluation enregistrée.',
                      )
                }
              >
                {level.label}
              </Button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Compte pour 20 % de la maîtrise, sans jamais lever le plafond de 40 %.
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-2" disabled={pending}>
        <legend className="mb-1 text-sm font-medium">Forcer l’état</legend>
        <div className="flex flex-wrap gap-2">
          {FORCEABLE.map((s) => (
            <Button
              key={s.value}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={statusOverride === s.value}
              className={cn(statusOverride === s.value && 'border-primary text-primary')}
              onClick={() =>
                run(
                  () => setChapterStatus({ chapterId, status: s.value }),
                  `État forcé : ${s.label}.`,
                )
              }
            >
              {s.label}
            </Button>
          ))}
          {statusOverride ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                run(() => setChapterStatus({ chapterId, status: null }), 'Forçage retiré.')
              }
            >
              Retirer le forçage
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          « Maîtrisé » ne se déclare pas : il s’obtient par un exercice ou un quiz réussi.
        </p>
      </fieldset>
    </div>
  );
}

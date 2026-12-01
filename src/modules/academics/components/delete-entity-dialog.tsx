'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';
import { toast } from 'sonner';
import { FormField } from '@/components/shared/form-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ActionResult } from '@/lib/action';
import { getDeletionImpact } from '../actions';
import type { DeletionEntity } from '../schema';
import type { DeletionImpact } from '../service';

const ENTITY_LABEL: Record<DeletionEntity, string> = {
  academic_year: 'l’année',
  semester: 'le semestre',
  subject: 'la matière',
  chapter: 'le chapitre',
  lesson: 'la leçon',
};

function plural(n: number, one: string, many: string) {
  return `${n} ${n > 1 ? many : one}`;
}

/** Phrase de récapitulatif : seuls les compteurs non nuls sont cités (M02 §6). */
export function describeImpact(entity: DeletionEntity, impact: DeletionImpact): string[] {
  const d = impact.deleted;
  const removed = [
    d.semesters && plural(d.semesters, 'semestre', 'semestres'),
    d.subjects && plural(d.subjects, 'matière', 'matières'),
    d.chapters && plural(d.chapters, 'chapitre', 'chapitres'),
    d.lessons && plural(d.lessons, 'leçon', 'leçons'),
    d.notes && plural(d.notes, 'note', 'notes'),
    d.assessments &&
      `${plural(d.assessments, 'évaluation', 'évaluations')}${d.attempts ? ` (${plural(d.attempts, 'tentative', 'tentatives')})` : ''}`,
    d.flashcards && plural(d.flashcards, 'flashcard', 'flashcards'),
    d.scheduleSlots &&
      plural(d.scheduleSlots, 'créneau d’emploi du temps', 'créneaux d’emploi du temps'),
  ].filter(Boolean);

  const lines = [
    removed.length
      ? `Supprimer ${ENTITY_LABEL[entity]} « ${impact.name} » supprimera ${removed.join(', ')}.`
      : `Supprimer ${ENTITY_LABEL[entity]} « ${impact.name} » ne supprimera aucun autre élément.`,
  ];
  if (impact.detached.documents) {
    lines.push(
      `${plural(impact.detached.documents, 'document sera conservé', 'documents seront conservés')} et ${impact.detached.documents > 1 ? 'déplacés' : 'déplacé'} dans « Non classés ».`,
    );
  }
  if (impact.detached.notes) {
    lines.push(
      `${plural(impact.detached.notes, 'note restera', 'notes resteront')} rattachée${impact.detached.notes > 1 ? 's' : ''} au chapitre.`,
    );
  }
  return lines;
}

/**
 * SCR-ACAD-07 (BR-018, FR-ACAD-011) : l'impact chiffré est chargé à l'ouverture ; pour une
 * année, un semestre ou une matière, le bouton reste désactivé tant que le nom exact n'est pas
 * saisi.
 */
export function DeleteEntityDialog({
  entity,
  id,
  trigger,
  onDelete,
  redirectTo,
}: {
  entity: DeletionEntity;
  id: string;
  trigger: ReactNode;
  onDelete: (confirmationName: string) => Promise<ActionResult<unknown>>;
  /** Page à ouvrir après suppression quand la page courante n'existe plus. */
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [impact, setImpact] = useState<DeletionImpact | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    setImpact(null);
    setLoadError(null);
    setTyped('');
    setError(null);
    void getDeletionImpact({ entity, id }).then((result) => {
      if (result.ok) setImpact(result.data);
      else setLoadError(result.error.message);
    });
  }

  const confirmed = !impact?.requiresNameConfirmation || typed.trim() === impact.name.trim();

  function onConfirm() {
    setError(null);
    startTransition(async () => {
      const result = await onDelete(typed);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      toast.success('Suppression effectuée.');
      setOpen(false);
      if (redirectTo) router.replace(redirectTo);
      else router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title="Confirmer la suppression">
        {loadError ? <Alert tone="danger">{loadError}</Alert> : null}
        {!impact && !loadError ? (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Calcul de l’impact">
            <div className="h-4 w-full animate-pulse rounded bg-surface-elevated" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-surface-elevated" />
          </div>
        ) : null}
        {impact ? (
          <>
            <div className="flex flex-col gap-2 text-sm">
              {describeImpact(entity, impact).map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p className="text-muted-foreground">Cette action est irréversible.</p>
            </div>
            {impact.requiresNameConfirmation ? (
              <FormField
                id="delete-confirmation"
                label={`Saisissez « ${impact.name} » pour confirmer`}
              >
                <Input
                  id="delete-confirmation"
                  autoComplete="off"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                />
              </FormField>
            ) : null}
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <Button
              variant="destructive"
              disabled={!confirmed}
              pending={pending}
              onClick={onConfirm}
            >
              Supprimer définitivement
            </Button>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { CalendarRange, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import {
  deleteAcademicYear,
  deleteSemester,
  setCurrentAcademicYear,
  setCurrentSemester,
} from '../actions';
import type { YearWithSemesters } from '../queries';
import { DeleteEntityDialog } from './delete-entity-dialog';
import { SemesterFormDialog } from './semester-form-dialog';
import { YearFormDialog } from './year-form-dialog';

function CurrentBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 px-2 py-0.5 text-xs text-primary">
      <Star className="size-3" strokeWidth={1.75} aria-hidden />
      Courant
    </span>
  );
}

function useSetCurrent() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return {
    pending,
    run(
      action: (input: { id: string }) => Promise<{ ok: boolean; error?: { message: string } }>,
      id: string,
    ) {
      startTransition(async () => {
        const result = await action({ id });
        if (!result.ok) {
          toast.error(result.error?.message ?? 'Échec.', { duration: 8000 });
          return;
        }
        toast.success('Élément courant mis à jour.');
        router.refresh();
      });
    },
  };
}

/** SCR-ACAD-02 : années et semestres imbriqués (FR-ACAD-001 à 003). */
export function YearsManager({
  years,
  suggestedLabel,
}: {
  years: YearWithSemesters[];
  suggestedLabel: string;
}) {
  const setCurrent = useSetCurrent();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <YearFormDialog
          suggestedLabel={suggestedLabel}
          trigger={
            <Button>
              <Plus strokeWidth={1.75} aria-hidden />
              Nouvelle année
            </Button>
          }
        />
      </div>

      {years.length === 0 ? (
        <Card className="text-sm text-muted-foreground">Aucune année universitaire.</Card>
      ) : null}

      {years.map((year) => (
        <Card key={year.id} className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-1">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                {year.label}
                {year.isCurrent ? <CurrentBadge /> : null}
              </h2>
              <p className="text-sm text-muted-foreground">
                Du {formatDate(year.startDate)} au {formatDate(year.endDate)}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {year.isCurrent ? null : (
                <Button
                  variant="outline"
                  size="sm"
                  pending={setCurrent.pending}
                  onClick={() => setCurrent.run(setCurrentAcademicYear, year.id)}
                >
                  Définir comme courante
                </Button>
              )}
              <YearFormDialog
                year={year}
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Modifier l’année ${year.label}`}>
                    <Pencil strokeWidth={1.75} aria-hidden />
                  </Button>
                }
              />
              {year.isCurrent ? null : (
                <DeleteEntityDialog
                  entity="academic_year"
                  id={year.id}
                  onDelete={(confirmationName) =>
                    deleteAcademicYear({ id: year.id, confirmationName })
                  }
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Supprimer l’année ${year.label}`}
                    >
                      <Trash2 strokeWidth={1.75} aria-hidden />
                    </Button>
                  }
                />
              )}
            </div>
          </div>

          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {year.semesters.map((s) => (
              <li
                key={s.id}
                className="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2">
                  <CalendarRange
                    className="size-4 text-muted-foreground"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span className="font-medium">{s.name}</span>
                  {s.isCurrent ? <CurrentBadge /> : null}
                  <span className="text-xs text-muted-foreground">
                    {formatDate(s.startDate)} → {formatDate(s.endDate)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {s.isCurrent || !year.isCurrent ? null : (
                    <Button
                      variant="outline"
                      size="sm"
                      pending={setCurrent.pending}
                      onClick={() => setCurrent.run(setCurrentSemester, s.id)}
                    >
                      Définir comme courant
                    </Button>
                  )}
                  <SemesterFormDialog
                    year={year}
                    semester={s}
                    trigger={
                      <Button variant="ghost" size="icon" aria-label={`Modifier ${s.name}`}>
                        <Pencil strokeWidth={1.75} aria-hidden />
                      </Button>
                    }
                  />
                  {s.isCurrent ? null : (
                    <DeleteEntityDialog
                      entity="semester"
                      id={s.id}
                      onDelete={(confirmationName) =>
                        deleteSemester({ id: s.id, confirmationName })
                      }
                      trigger={
                        <Button variant="ghost" size="icon" aria-label={`Supprimer ${s.name}`}>
                          <Trash2 strokeWidth={1.75} aria-hidden />
                        </Button>
                      }
                    />
                  )}
                </div>
              </li>
            ))}
            <li className="px-3 py-2">
              <SemesterFormDialog
                year={year}
                nextOrderIndex={year.semesters.length + 1}
                trigger={
                  <Button variant="link" size="sm" className="px-0">
                    <Plus strokeWidth={1.75} aria-hidden />
                    Ajouter un semestre
                  </Button>
                }
              />
            </li>
          </ul>
        </Card>
      ))}
    </div>
  );
}

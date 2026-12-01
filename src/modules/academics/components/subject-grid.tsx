import Link from 'next/link';
import { Card } from '@/components/ui/card';
import type { SubjectCard } from '../queries';

function formatCredits(credits: number) {
  return `${credits.toLocaleString('fr-FR')} crédit${credits > 1 ? 's' : ''}`;
}

/** Grille des matières du semestre (SCR-ACAD-01, FR-ACAD-012). */
export function SubjectGrid({ subjects }: { subjects: SubjectCard[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {subjects.map((s) => (
        <li key={s.id}>
          <Link
            href={`/academics/subjects/${s.id}`}
            className="block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Card
              className="flex h-full flex-col gap-3 border-l-4"
              style={{ borderLeftColor: s.colorHex }}
            >
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold">{s.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {[s.code, formatCredits(s.credits)].filter(Boolean).join(' · ')}
                </p>
              </div>
              <dl className="mt-auto grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Maîtrise</dt>
                  <dd className="font-heading text-xl font-bold tabular-nums">
                    {s.masteryPct === null ? '—' : `${Math.round(s.masteryPct)} %`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Chapitres</dt>
                  <dd className="font-heading text-xl font-bold tabular-nums">{s.chaptersCount}</dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">Objectif : {s.targetMasteryPct} %</p>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

import { Construction } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { PageHeader } from './page-header';

/** Écran honnête pour un module pas encore livré (IMPLEMENTATION_PLAN v1.1). */
export function UpcomingModule({
  title,
  phase,
  summary,
}: {
  title: string;
  phase: number;
  summary: string;
}) {
  return (
    <>
      <PageHeader title={title} />
      <Card className="flex flex-col items-start gap-3">
        <Construction className="size-6 text-info" strokeWidth={1.75} aria-hidden />
        <p className="font-medium">Ce module arrive en phase {phase}.</p>
        <p className="text-sm text-muted-foreground">{summary}</p>
      </Card>
    </>
  );
}

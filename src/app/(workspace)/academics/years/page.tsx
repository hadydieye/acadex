import type { Metadata } from 'next';
import { PageHeader } from '@/components/shared/page-header';
import { requireOwnerSession } from '@/db/context';
import { systemClock } from '@/lib/clock';
import { listAcademicYears, suggestYearLabel } from '@/modules/academics';
import { YearsManager } from '@/modules/academics/components/years-manager';

export const metadata: Metadata = { title: 'Années et semestres' };

/** SCR-ACAD-02 : gestion des années universitaires et des semestres. */
export default async function YearsPage() {
  const { userId } = await requireOwnerSession();
  const years = await listAcademicYears(userId);
  const today = systemClock.now().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader
        title="Années et semestres"
        description="Une seule année et un seul semestre courants à la fois."
      />
      <YearsManager years={years} suggestedLabel={suggestYearLabel(today)} />
    </>
  );
}

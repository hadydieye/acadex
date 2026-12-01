import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Planning' };

export default function Page() {
  return (
    <UpcomingModule
      title="Planning"
      phase={4}
      summary="Emploi du temps, imprévus, tâches, tickets professionnels et propositions de sessions."
    />
  );
}

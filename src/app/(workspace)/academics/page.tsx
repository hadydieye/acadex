import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Cursus' };

export default function Page() {
  return (
    <UpcomingModule
      title="Cursus"
      phase={2}
      summary="Années, semestres, matières, chapitres, leçons et notes structurées."
    />
  );
}

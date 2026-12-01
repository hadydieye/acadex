import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Automatisations' };

export default function Page() {
  return (
    <UpcomingModule
      title="Automatisations"
      phase={6}
      summary="Règles déterministes, rappels et approbations."
    />
  );
}

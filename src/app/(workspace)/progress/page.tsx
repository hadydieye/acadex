import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Progrès' };

export default function Page() {
  return (
    <UpcomingModule
      title="Progrès"
      phase={5}
      summary="Maîtrise par chapitre et par matière, distinction entre lecture et maîtrise."
    />
  );
}

import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Assistant' };

export default function Page() {
  return (
    <UpcomingModule
      title="Assistant"
      phase={5}
      summary="Modes Professeur, Exercices, Révision et Résumé, pont ChatGPT / Gemini à 0 $."
    />
  );
}

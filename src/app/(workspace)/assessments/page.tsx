import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Exercices' };

export default function Page() {
  return (
    <UpcomingModule
      title="Exercices"
      phase={5}
      summary="Quiz, exercices, examens blancs et flashcards à répétition espacée."
    />
  );
}

import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Documents' };

export default function Page() {
  return (
    <UpcomingModule
      title="Documents"
      phase={3}
      summary="Import, extraction du texte, classement assisté, aperçu et recherche."
    />
  );
}

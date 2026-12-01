import type { Metadata } from 'next';
import { UpcomingModule } from '@/components/shared/upcoming-module';

export const metadata: Metadata = { title: 'Paramètres' };

export default function Page() {
  return (
    <UpcomingModule
      title="Paramètres"
      phase={6}
      summary="Profil, préférences d'étude, apparence, export et suppression du compte."
    />
  );
}

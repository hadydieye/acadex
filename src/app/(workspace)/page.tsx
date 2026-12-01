import { GraduationCap } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/shared/page-header';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Tableau de bord' };

/**
 * Dashboard (M01). Phase 1 : écran d'accueil « Bienvenue » (P01) ; les zones Z1–Z10 sont
 * ajoutées avec leurs modules sources (CAHIER_DES_CHARGES §18).
 */
export default function DashboardPage() {
  return (
    <div className="aurora-halo -mx-4 -mt-6 px-4 pt-6 md:-mx-6 md:px-6">
      <PageHeader
        title="Bienvenue sur ACADEX"
        description="Votre espace académique personnel et privé."
      />
      <Card className="flex flex-col gap-4">
        <GraduationCap className="size-6 text-primary" strokeWidth={1.75} aria-hidden />
        <h2 className="text-lg font-semibold">Configurez votre environnement</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Votre profil</li>
          <li>Votre année universitaire et votre semestre</li>
          <li>Vos matières</li>
        </ol>
        <p className="text-sm text-muted-foreground">
          L&apos;assistant de configuration arrive avec la gestion académique (phase 2).
        </p>
      </Card>
    </div>
  );
}

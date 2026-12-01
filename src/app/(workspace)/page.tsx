import { GraduationCap } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { requireOwnerSession } from '@/db/context';
import { getAcademicContext } from '@/modules/academics';

export const metadata: Metadata = { title: 'Tableau de bord' };

/**
 * Dashboard (M01). Écran d'accueil « Bienvenue » tant que le cursus n'est pas configuré (P01) ;
 * les zones Z1–Z10 arrivent avec leurs modules sources (CAHIER_DES_CHARGES §18).
 */
export default async function DashboardPage() {
  const { userId } = await requireOwnerSession();
  const { currentYear, currentSemester, subjectsInCurrentSemester } =
    await getAcademicContext(userId);
  const configured = currentYear && currentSemester && subjectsInCurrentSemester > 0;

  return (
    <div className="aurora-halo -mx-4 -mt-6 px-4 pt-6 md:-mx-6 md:px-6">
      <PageHeader
        title="Bienvenue sur ACADEX"
        description="Votre espace académique personnel et privé."
      />
      {configured ? (
        <Card className="flex flex-col items-start gap-3">
          <GraduationCap className="size-6 text-primary" strokeWidth={1.75} aria-hidden />
          <h2 className="text-lg font-semibold">
            {currentYear.label} · {currentSemester.name}
          </h2>
          <p className="text-sm text-muted-foreground">
            {subjectsInCurrentSemester} matière{subjectsInCurrentSemester > 1 ? 's' : ''} dans le
            semestre courant.
          </p>
          <Button asChild variant="outline">
            <Link href="/academics">Ouvrir le cursus</Link>
          </Button>
        </Card>
      ) : (
        <Card className="flex flex-col items-start gap-4">
          <GraduationCap className="size-6 text-primary" strokeWidth={1.75} aria-hidden />
          <h2 className="text-lg font-semibold">Configurez votre environnement</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Votre profil</li>
            <li>Votre année universitaire et votre semestre</li>
            <li>Vos matières</li>
          </ol>
          <Button asChild>
            <Link href="/academics/setup">Commencer la configuration</Link>
          </Button>
        </Card>
      )}
    </div>
  );
}

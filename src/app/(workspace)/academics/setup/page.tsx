import type { Metadata } from 'next';
import { SetupWizard } from '@/components/onboarding/setup-wizard';
import { PageHeader } from '@/components/shared/page-header';
import { requireOwnerSession } from '@/db/context';
import { DEFAULT_TIMEZONE, systemClock } from '@/lib/clock';
import { getAcademicContext, suggestYearLabel } from '@/modules/academics';
import { getProfile } from '@/modules/settings';

export const metadata: Metadata = { title: 'Configuration initiale' };

/**
 * Assistant P03. Route dédiée : les Server Actions revalident la page courante ; l'état de
 * l'assistant (étape, écran final) est conservé côté client entre ces rendus.
 */
export default async function SetupPage() {
  const { userId } = await requireOwnerSession();
  const [profile, context] = await Promise.all([getProfile(userId), getAcademicContext(userId)]);
  const today = systemClock.now().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title="Configuration initiale" />
      <SetupWizard
        profile={
          profile ?? {
            fullName: '',
            university: 'UGANC',
            program: 'Licence 1 — Intelligence Artificielle et Analyse Prédictive',
            timezone: DEFAULT_TIMEZONE,
          }
        }
        currentYear={context.currentYear}
        currentSemesterId={context.currentSemester?.id ?? null}
        subjectsInCurrentSemester={context.subjectsInCurrentSemester}
        suggestedLabel={suggestYearLabel(today)}
      />
    </>
  );
}

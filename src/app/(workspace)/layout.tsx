import { redirect } from 'next/navigation';
import type * as React from 'react';
import { BottomNav } from '@/components/layout/bottom-nav';
import { Sidebar } from '@/components/layout/sidebar';
import { Topbar } from '@/components/layout/topbar';
import { requireOwnerSession } from '@/db/context';
import { AppError } from '@/lib/errors';
import { getAcademicContext } from '@/modules/academics';
import { getProfileSummary } from '@/modules/settings';

/** Coquille protégée (SCR-NAV-01). Seconde vérification serveur après le middleware (ADR-014). */
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  let userId: string;
  try {
    ({ userId } = await requireOwnerSession());
  } catch (err) {
    if (err instanceof AppError && err.code === 'FORBIDDEN') redirect('/acces-refuse');
    redirect('/login');
  }
  const [profile, academic] = await Promise.all([
    getProfileSummary(userId),
    getAcademicContext(userId),
  ]);
  // En-tête de la Sidebar : semestre courant (SPECIFICATIONS_UI_UX §2.1).
  const semesterLabel =
    academic.currentYear && academic.currentSemester
      ? `${academic.currentSemester.name} · ${academic.currentYear.label}`
      : undefined;

  return (
    <div className="flex min-h-dvh">
      <Sidebar semesterLabel={semesterLabel} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar initials={profile?.initials ?? '?'} />
        <main
          id="contenu"
          className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 md:px-6 md:pb-10"
        >
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}

import { CalendarRange, Plus, Sparkles } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { requireOwnerSession } from '@/db/context';
import { getAcademicContext, listSubjectCards } from '@/modules/academics';
import { SubjectFormDialog } from '@/modules/academics/components/subject-form-dialog';
import { SubjectGrid } from '@/modules/academics/components/subject-grid';

export const metadata: Metadata = { title: 'Cursus' };

/** SCR-ACAD-01 : vue d'ensemble du semestre courant (M02 §2 et §8). */
export default async function AcademicsPage() {
  const { userId } = await requireOwnerSession();
  const context = await getAcademicContext(userId);
  const { currentYear, currentSemester } = context;

  const yearsLink = (
    <Button asChild variant="outline">
      <Link href="/academics/years">
        <CalendarRange strokeWidth={1.75} aria-hidden />
        Années et semestres
      </Link>
    </Button>
  );

  if (!currentYear || !currentSemester) {
    return (
      <>
        <PageHeader title="Cursus" actions={currentYear ? yearsLink : undefined} />
        <Card className="flex flex-col items-start gap-3">
          <Sparkles className="size-6 text-primary" strokeWidth={1.75} aria-hidden />
          <h2 className="text-lg font-semibold">
            {currentYear ? 'Aucun semestre courant' : 'Configurez votre cursus'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {currentYear
              ? `Définissez le semestre courant de l'année ${currentYear.label} pour afficher vos matières.`
              : 'Trois étapes : votre profil, votre année et votre semestre, puis vos matières.'}
          </p>
          <Button asChild>
            <Link href="/academics/setup">Commencer la configuration</Link>
          </Button>
        </Card>
      </>
    );
  }

  const subjects = await listSubjectCards(userId, currentSemester.id);
  const addSubject = (
    <SubjectFormDialog
      semesterId={currentSemester.id}
      trigger={
        <Button>
          <Plus strokeWidth={1.75} aria-hidden />
          Nouvelle matière
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader
        title="Cursus"
        description={`${currentYear.label} · ${currentSemester.name}`}
        actions={
          <>
            {yearsLink}
            {addSubject}
          </>
        }
      />
      {subjects.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">Aucune matière dans ce semestre.</p>
          {addSubject}
        </Card>
      ) : (
        <SubjectGrid subjects={subjects} />
      )}
    </>
  );
}

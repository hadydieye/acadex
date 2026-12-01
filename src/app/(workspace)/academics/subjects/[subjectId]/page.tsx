import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { requireOwnerSession } from '@/db/context';
import { deleteSubject } from '@/modules/academics/actions';
import { getSubjectDetail } from '@/modules/academics';
import { ChapterFormDialog } from '@/modules/academics/components/chapter-form-dialog';
import { ChapterList } from '@/modules/academics/components/chapter-list';
import { DeleteEntityDialog } from '@/modules/academics/components/delete-entity-dialog';
import { SubjectFormDialog } from '@/modules/academics/components/subject-form-dialog';

export const metadata: Metadata = { title: 'Matière' };

/** SCR-ACAD-03 : détail d'une matière et de ses chapitres (FR-ACAD-005, -006, -012). */
export default async function SubjectPage({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  const { userId } = await requireOwnerSession();
  const subject = /^[0-9a-f-]{36}$/i.test(subjectId)
    ? await getSubjectDetail(userId, subjectId)
    : null;
  if (!subject) notFound();

  // Action serveur liée à cette matière, transmise au composant client de suppression.
  async function onDeleteSubject(confirmationName: string) {
    'use server';
    return deleteSubject({ id: subjectId, confirmationName });
  }

  const addChapter = (
    <ChapterFormDialog
      subjectId={subject.id}
      semester={subject.semester}
      trigger={
        <Button>
          <Plus strokeWidth={1.75} aria-hidden />
          Nouveau chapitre
        </Button>
      }
    />
  );
  const details = [
    subject.code,
    subject.professorName,
    `${subject.credits.toLocaleString('fr-FR')} crédit${subject.credits > 1 ? 's' : ''}`,
    subject.semester.name,
  ].filter(Boolean);

  return (
    <>
      <Link
        href="/academics"
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:min-h-0"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        Cursus
      </Link>
      <PageHeader
        title={subject.name}
        description={details.join(' · ')}
        actions={
          <>
            <SubjectFormDialog
              semesterId={subject.semester.id}
              subject={subject}
              trigger={
                <Button variant="outline" size="icon" aria-label="Modifier la matière">
                  <Pencil strokeWidth={1.75} aria-hidden />
                </Button>
              }
            />
            <DeleteEntityDialog
              entity="subject"
              id={subject.id}
              redirectTo="/academics"
              onDelete={onDeleteSubject}
              trigger={
                <Button variant="outline" size="icon" aria-label="Supprimer la matière">
                  <Trash2 strokeWidth={1.75} aria-hidden />
                </Button>
              }
            />
            {addChapter}
          </>
        }
      />

      <Card
        className="mb-6 grid grid-cols-2 gap-4 border-l-4 sm:grid-cols-3"
        style={{ borderLeftColor: subject.colorHex }}
      >
        <div>
          <p className="text-xs text-muted-foreground">Maîtrise</p>
          <p className="font-heading text-2xl font-bold tabular-nums">
            {subject.masteryPct === null ? '—' : `${Math.round(subject.masteryPct)} %`}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Objectif</p>
          <p className="font-heading text-2xl font-bold tabular-nums">
            {subject.targetMasteryPct} %
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Chapitres</p>
          <p className="font-heading text-2xl font-bold tabular-nums">{subject.chapters.length}</p>
        </div>
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Chapitres</h2>
      {subject.chapters.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            Ajoutez le premier chapitre de cette matière.
          </p>
          {addChapter}
        </Card>
      ) : (
        <ChapterList
          subjectId={subject.id}
          semester={subject.semester}
          chapters={subject.chapters}
        />
      )}
    </>
  );
}

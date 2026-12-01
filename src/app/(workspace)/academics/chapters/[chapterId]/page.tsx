import { ArrowLeft, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { requireOwnerSession } from '@/db/context';
import { formatDate } from '@/lib/utils';
import { getChapterDetail, listNotes } from '@/modules/academics';
import { LessonFormDialog } from '@/modules/academics/components/lesson-form-dialog';
import { LessonList } from '@/modules/academics/components/lesson-list';
import { NotesPanel } from '@/modules/academics/components/notes-panel';
import { READING_CAP_PCT } from '@/modules/progress';
import { ChapterProgressPanel } from '@/modules/progress/components/chapter-progress-panel';

export const metadata: Metadata = { title: 'Chapitre' };

/** SCR-ACAD-04 : détail d'un chapitre, progression expliquée et leçons (M02, M06). */
export default async function ChapterPage({ params }: { params: Promise<{ chapterId: string }> }) {
  const { chapterId } = await params;
  const { userId } = await requireOwnerSession();
  const chapter = /^[0-9a-f-]{36}$/i.test(chapterId)
    ? await getChapterDetail(userId, chapterId)
    : null;
  if (!chapter) notFound();
  const notes = await listNotes(userId, { chapterId: chapter.id });

  const read = chapter.lessons.filter((l) => l.isRead).length;
  const capped = !chapter.hasPracticalValidation;
  const addLesson = (
    <LessonFormDialog
      chapterId={chapter.id}
      siblings={chapter.siblings}
      semester={chapter.semester}
      trigger={
        <Button>
          <Plus strokeWidth={1.75} aria-hidden />
          Nouvelle leçon
        </Button>
      }
    />
  );

  return (
    <>
      <Link
        href={`/academics/subjects/${chapter.subject.id}`}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:min-h-0"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        {chapter.subject.name}
      </Link>
      <PageHeader
        title={chapter.title}
        description={chapter.description ?? undefined}
        actions={addLesson}
      />

      <Card
        className="mb-6 flex flex-col gap-4 border-l-4"
        style={{ borderLeftColor: chapter.subject.colorHex }}
      >
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted-foreground">État</p>
            <div>
              <StatusBadge label={chapter.statusLabel} tone={chapter.statusTone} />
            </div>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Maîtrise</p>
            <p className="font-heading text-2xl font-bold tabular-nums">
              {Math.round(chapter.masteryPct)} %
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Leçons lues</p>
            <p className="font-heading text-2xl font-bold tabular-nums">
              {read}/{chapter.lessons.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Difficulté</p>
            <p className="font-heading text-2xl font-bold tabular-nums">{chapter.difficulty}/5</p>
          </div>
        </div>
        {chapter.targetDate ? (
          <p className="text-sm text-muted-foreground">
            Date cible : {formatDate(chapter.targetDate)}
          </p>
        ) : null}
        {capped ? (
          <Alert tone="info">
            Maîtrise plafonnée à {READING_CAP_PCT} % : aucun exercice ni quiz réalisé. La lecture ne
            suffit pas à prouver la maîtrise.
          </Alert>
        ) : null}
        <ChapterProgressPanel
          chapterId={chapter.id}
          selfRatingPct={chapter.selfRatingPct}
          statusOverride={chapter.statusOverride}
        />
      </Card>

      <h2 className="mb-3 text-lg font-semibold">Leçons</h2>
      {chapter.lessons.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">Aucune leçon dans ce chapitre.</p>
          {addLesson}
        </Card>
      ) : (
        <LessonList
          chapterId={chapter.id}
          siblings={chapter.siblings}
          semester={chapter.semester}
          lessons={chapter.lessons}
        />
      )}
      <div className="mt-8">
        <NotesPanel chapterId={chapter.id} notes={notes} />
      </div>
    </>
  );
}

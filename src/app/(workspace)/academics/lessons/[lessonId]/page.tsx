import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { requireOwnerSession } from '@/db/context';
import { formatDate } from '@/lib/utils';
import { getLessonDetail, listNotes } from '@/modules/academics';
import { ReadToggle } from '@/modules/academics/components/lesson-list';
import { NotesPanel } from '@/modules/academics/components/notes-panel';
import { LESSON_TYPE_LABELS } from '@/modules/academics/rules';

export const metadata: Metadata = { title: 'Leçon' };

/** SCR-ACAD-05 : détail d'une leçon, lecture explicite et notes rattachées. */
export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const { userId } = await requireOwnerSession();
  const lesson = /^[0-9a-f-]{36}$/i.test(lessonId) ? await getLessonDetail(userId, lessonId) : null;
  if (!lesson) notFound();
  const notes = await listNotes(userId, { chapterId: lesson.chapter.id, lessonId: lesson.id });

  return (
    <>
      <Link
        href={`/academics/chapters/${lesson.chapter.id}`}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:min-h-0"
      >
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
        {lesson.chapter.title}
      </Link>
      <PageHeader
        title={lesson.title}
        description={[
          lesson.subject.name,
          LESSON_TYPE_LABELS[lesson.lessonType],
          lesson.scheduledDate ? formatDate(lesson.scheduledDate) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={<ReadToggle lesson={lesson} />}
      />
      <NotesPanel
        chapterId={lesson.chapter.id}
        lessonId={lesson.id}
        notes={notes}
        showLesson={false}
      />
    </>
  );
}

import { ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireOwnerSession } from '@/db/context';
import { getNote } from '@/modules/academics';
import { NoteEditor } from '@/modules/academics/components/editor/note-editor';
import { DeleteNoteButton } from '@/modules/academics/components/notes-panel';

export const metadata: Metadata = { title: 'Note' };

/** Éditeur de note (SCR-ACAD-05, FR-ACAD-009 à -010, -014). */
export default async function NotePage({ params }: { params: Promise<{ noteId: string }> }) {
  const { noteId } = await params;
  const { userId } = await requireOwnerSession();
  const note = /^[0-9a-f-]{36}$/i.test(noteId) ? await getNote(userId, noteId) : null;
  if (!note) notFound();

  const back = note.lesson
    ? `/academics/lessons/${note.lesson.id}`
    : `/academics/chapters/${note.chapter.id}`;
  const crumbs = [
    { href: `/academics/subjects/${note.subject.id}`, label: note.subject.name },
    { href: `/academics/chapters/${note.chapter.id}`, label: note.chapter.title },
    ...(note.lesson
      ? [{ href: `/academics/lessons/${note.lesson.id}`, label: note.lesson.title }]
      : []),
  ];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <nav aria-label="Fil d’Ariane">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-1">
                {i > 0 ? <ChevronRight className="size-3" strokeWidth={1.75} aria-hidden /> : null}
                <Link href={c.href} className="hover:text-foreground">
                  {c.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <DeleteNoteButton id={note.id} title={note.title} redirectTo={back} />
      </div>
      <h1 className="sr-only">{note.title}</h1>
      <NoteEditor
        note={{
          id: note.id,
          chapterId: note.chapter.id,
          lessonId: note.lesson?.id ?? null,
          title: note.title,
          contentJson: note.contentJson,
          updatedAt: note.updatedAt,
        }}
      />
    </div>
  );
}

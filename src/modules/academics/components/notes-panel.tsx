'use client';

import { FileText, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';
import { deleteNote, saveNote } from '../actions';
import { EMPTY_DOC } from '../markdown';
import type { NoteSummary } from '../queries';
import { defaultNoteTitle } from '../rules';

function localToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Crée une note vide puis ouvre l'éditeur (FR-ACAD-009). */
export function NewNoteButton({
  chapterId,
  lessonId,
  variant = 'default',
}: {
  chapterId: string;
  lessonId?: string;
  variant?: 'default' | 'outline';
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function create() {
    startTransition(async () => {
      const result = await saveNote({
        chapterId,
        lessonId: lessonId ?? null,
        title: defaultNoteTitle(localToday()),
        contentJson: EMPTY_DOC,
        contentMarkdown: '',
      });
      if (!result.ok) {
        toast.error(result.error.message, { duration: 8000 });
        return;
      }
      router.push(`/academics/notes/${result.data.id}`);
    });
  }

  return (
    <Button variant={variant} pending={pending} onClick={create}>
      <Plus strokeWidth={1.75} aria-hidden />
      Nouvelle note
    </Button>
  );
}

/** Confirmation simple : une note n'a pas d'élément dépendant (pas de récapitulatif d'impact). */
export function DeleteNoteButton({
  id,
  title,
  redirectTo,
}: {
  id: string;
  title: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await deleteNote({ id });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      toast.success('Note supprimée.');
      setOpen(false);
      if (redirectTo) router.replace(redirectTo);
      else router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Supprimer la note ${title}`}>
          <Trash2 strokeWidth={1.75} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent title="Supprimer la note ?">
        <p className="text-sm">« {title} » sera définitivement supprimée.</p>
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <Button variant="destructive" pending={pending} onClick={confirm}>
          Supprimer définitivement
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** Liste des notes d'un chapitre ou d'une leçon. */
export function NotesPanel({
  chapterId,
  lessonId,
  notes,
  showLesson = true,
}: {
  chapterId: string;
  lessonId?: string;
  notes: NoteSummary[];
  showLesson?: boolean;
}) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="notes-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="notes-title" className="text-lg font-semibold">
          Notes
        </h2>
        <NewNoteButton
          chapterId={chapterId}
          {...(lessonId ? { lessonId } : {})}
          variant="outline"
        />
      </div>
      {notes.length === 0 ? (
        <Card className="text-sm text-muted-foreground">Aucune note pour l’instant.</Card>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {notes.map((n) => (
            <li key={n.id} className="flex items-center gap-3 p-3">
              <FileText
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  href={`/academics/notes/${n.id}`}
                  className="truncate font-medium underline-offset-4 hover:underline"
                >
                  {n.title}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {showLesson && n.lessonTitle ? `${n.lessonTitle} · ` : ''}
                  Modifiée le {formatDate(n.updatedAt.toISOString().slice(0, 10))}
                </span>
              </div>
              <DeleteNoteButton id={n.id} title={n.title} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

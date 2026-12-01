'use client';

import 'katex/dist/katex.min.css';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Sigma,
  SquareCode,
  SquareFunction,
  Table as TableIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { saveNote } from '../../actions';
import { CALLOUT_KINDS, tiptapToMarkdown, type CalloutKind, type TiptapNode } from '../../markdown';
import { Callout } from './callout';
import { MathBlock, MathInline } from './math';

/** Délai d'enregistrement après la dernière frappe (FR-ACAD-010). */
const AUTOSAVE_MS = 2000;

type Draft = { title: string; contentJson: TiptapNode; at: string };
type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; at: Date }
  | { kind: 'error'; message: string };

const draftKey = (id: string) => `acadex:note-draft:${id}`;

// Le stockage local peut être indisponible (navigation privée, quota) : jamais bloquant.
function readDraft(id: string): Draft | null {
  try {
    const raw = window.localStorage.getItem(draftKey(id));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}
function writeDraft(id: string, draft: Draft) {
  try {
    window.localStorage.setItem(draftKey(id), JSON.stringify(draft));
  } catch {
    // Brouillon non conservé : l'indicateur d'échec reste affiché.
  }
}
function clearDraft(id: string) {
  try {
    window.localStorage.removeItem(draftKey(id));
  } catch {
    // Rien à nettoyer.
  }
}

function formatTime(d: Date) {
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(active && 'bg-accent text-primary')}
      // Garde la sélection de l'éditeur au clic.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const chain = () => editor.chain().focus();
  return (
    <div
      role="toolbar"
      aria-label="Mise en forme"
      className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-0.5 border-b border-border bg-background/95 px-1 py-1 backdrop-blur"
    >
      {([1, 2, 3] as const).map((level) => {
        const Icon = { 1: Heading1, 2: Heading2, 3: Heading3 }[level];
        return (
          <ToolButton
            key={level}
            label={`Titre ${level}`}
            active={editor.isActive('heading', { level })}
            onClick={() => chain().toggleHeading({ level }).run()}
          >
            <Icon strokeWidth={1.75} aria-hidden />
          </ToolButton>
        );
      })}
      <ToolButton
        label="Gras"
        active={editor.isActive('bold')}
        onClick={() => chain().toggleBold().run()}
      >
        <Bold strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton
        label="Italique"
        active={editor.isActive('italic')}
        onClick={() => chain().toggleItalic().run()}
      >
        <Italic strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton
        label="Code"
        active={editor.isActive('code')}
        onClick={() => chain().toggleCode().run()}
      >
        <Code strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton
        label="Liste à puces"
        active={editor.isActive('bulletList')}
        onClick={() => chain().toggleBulletList().run()}
      >
        <List strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton
        label="Liste numérotée"
        active={editor.isActive('orderedList')}
        onClick={() => chain().toggleOrderedList().run()}
      >
        <ListOrdered strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton
        label="Bloc de code"
        active={editor.isActive('codeBlock')}
        onClick={() => chain().toggleCodeBlock().run()}
      >
        <SquareCode strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton
        label="Tableau"
        onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      >
        <TableIcon strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton label="Formule en ligne" onClick={() => chain().insertMath(false).run()}>
        <Sigma strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <ToolButton label="Formule centrée" onClick={() => chain().insertMath(true).run()}>
        <SquareFunction strokeWidth={1.75} aria-hidden />
      </ToolButton>
      <span className="mx-1 h-6 w-px bg-border" aria-hidden />
      {(Object.entries(CALLOUT_KINDS) as Array<[CalloutKind, string]>).map(([kind, label]) => (
        <Button
          key={kind}
          type="button"
          variant="ghost"
          size="sm"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => chain().setCallout(kind).run()}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  const text =
    state.kind === 'saving'
      ? 'Enregistrement…'
      : state.kind === 'saved'
        ? `Enregistré à ${formatTime(state.at)}`
        : state.kind === 'error'
          ? 'Échec de l’enregistrement — brouillon conservé localement'
          : '';
  return (
    <p
      className={cn(
        'min-h-5 text-xs',
        state.kind === 'error' ? 'text-danger' : 'text-muted-foreground',
      )}
      role="status"
      aria-live={state.kind === 'error' ? 'assertive' : 'polite'}
    >
      {text}
    </p>
  );
}

/**
 * Éditeur de note (SCR-ACAD-05, FR-ACAD-009, -010, -014) : enregistrement 2 s après la dernière
 * frappe, à la perte de focus et avant de quitter la page ; brouillon local à chaque
 * modification, effacé après un enregistrement réussi et proposé à la réouverture sinon.
 */
export function NoteEditor({
  note,
}: {
  note: {
    id: string;
    chapterId: string;
    lessonId: string | null;
    title: string;
    contentJson: Record<string, unknown>;
    updatedAt: string;
  };
}) {
  const [title, setTitle] = useState(note.title);
  const [state, setState] = useState<SaveState>({ kind: 'idle' });
  const [pendingDraft, setPendingDraft] = useState<Draft | null>(null);
  const titleRef = useRef(note.title);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const editorRef = useRef<Editor | null>(null);

  const save = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const editor = editorRef.current;
    if (!editor || !dirty.current) return;
    if (inFlight.current) {
      await inFlight.current;
      if (!dirty.current) return;
    }
    dirty.current = false;
    const contentJson = editor.getJSON() as TiptapNode;
    const payload = {
      id: note.id,
      chapterId: note.chapterId,
      lessonId: note.lessonId,
      title: titleRef.current.trim() || note.title,
      contentJson,
      contentMarkdown: tiptapToMarkdown(contentJson),
    };
    setState({ kind: 'saving' });
    inFlight.current = (async () => {
      try {
        const result = await saveNote(payload);
        if (result.ok) {
          if (!dirty.current) clearDraft(note.id);
          setState({ kind: 'saved', at: new Date() });
        } else {
          dirty.current = true;
          setState({ kind: 'error', message: result.error.message });
        }
      } catch {
        // Réseau coupé ou session expirée : le brouillon local est conservé (FR-ACAD-014).
        dirty.current = true;
        setState({ kind: 'error', message: 'Réseau indisponible.' });
      } finally {
        inFlight.current = null;
      }
    })();
    await inFlight.current;
  }, [note.id, note.chapterId, note.lessonId, note.title]);

  const onChange = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    dirty.current = true;
    writeDraft(note.id, {
      title: titleRef.current,
      contentJson: editor.getJSON() as TiptapNode,
      at: new Date().toISOString(),
    });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), AUTOSAVE_MS);
  }, [note.id, save]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder:
          'Commencez à écrire… La barre d’outils insère titres, formules, tableaux et blocs Définition / Théorème.',
      }),
      Link.configure({ openOnClick: false, autolink: true, protocols: ['http', 'https'] }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Callout,
      MathInline,
      MathBlock,
    ],
    content: note.contentJson,
    editorProps: {
      attributes: {
        class: 'note-content',
        'aria-label': 'Contenu de la note',
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
    onUpdate: onChange,
    onBlur: () => void save(),
  });
  editorRef.current = editor;

  // Brouillon plus récent que la version serveur : proposition de restauration (AC-ACAD-018).
  useEffect(() => {
    const draft = readDraft(note.id);
    if (draft && draft.at > note.updatedAt) setPendingDraft(draft);
    else if (draft) clearDraft(note.id);
  }, [note.id, note.updatedAt]);

  // Avant de quitter : enregistrement immédiat ; avertissement du navigateur si non enregistré.
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        void save();
        e.preventDefault();
      }
    };
    const hidden = () => {
      if (document.visibilityState === 'hidden') void save();
    };
    window.addEventListener('beforeunload', beforeUnload);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      document.removeEventListener('visibilitychange', hidden);
      void save(); // navigation interne (démontage)
    };
  }, [save]);

  function restore() {
    if (!pendingDraft || !editor) return;
    editor.commands.setContent(pendingDraft.contentJson);
    setTitle(pendingDraft.title);
    titleRef.current = pendingDraft.title;
    setPendingDraft(null);
    onChange();
  }

  return (
    <div className="flex flex-col gap-3">
      {pendingDraft ? (
        <Alert tone="warning">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>Un brouillon local non enregistré a été trouvé.</span>
            <span className="flex gap-2">
              <Button size="sm" onClick={restore}>
                Restaurer
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  clearDraft(note.id);
                  setPendingDraft(null);
                }}
              >
                Ignorer
              </Button>
            </span>
          </div>
        </Alert>
      ) : null}
      <Input
        aria-label="Titre de la note"
        className="h-auto border-transparent bg-transparent px-0 font-heading text-2xl font-semibold focus-visible:ring-0 focus-visible:ring-offset-0 md:text-2xl"
        value={title}
        maxLength={200}
        onChange={(e) => {
          setTitle(e.target.value);
          titleRef.current = e.target.value;
          onChange();
        }}
        onBlur={() => void save()}
      />
      <SaveIndicator state={state} />
      {editor ? (
        <>
          <Toolbar editor={editor} />
          <EditorContent editor={editor} />
        </>
      ) : (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Chargement de l’éditeur">
          <div className="h-10 animate-pulse rounded bg-surface-elevated" />
          <div className="h-64 animate-pulse rounded bg-surface-elevated" />
        </div>
      )}
    </div>
  );
}

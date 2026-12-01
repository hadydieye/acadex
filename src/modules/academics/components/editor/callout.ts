import { mergeAttributes, Node } from '@tiptap/react';
import { CALLOUT_KINDS, type CalloutKind } from '../../markdown';

declare module '@tiptap/react' {
  interface Commands<ReturnType> {
    callout: {
      /** Enveloppe la sélection dans un bloc Définition / Théorème / Exemple / Attention. */
      setCallout: (kind: CalloutKind) => ReturnType;
    };
  }
}

/** Bloc sémantique (FR-ACAD-009) ; source des flashcards déterministes (M08). */
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      kind: {
        default: 'definition',
        parseHTML: (el) => el.getAttribute('data-callout') ?? 'definition',
        renderHTML: (attrs) => ({ 'data-callout': attrs.kind as string }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-callout]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const kind = node.attrs.kind as CalloutKind;
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: 'note-callout',
        'data-label': CALLOUT_KINDS[kind] ?? CALLOUT_KINDS.definition,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setCallout:
        (kind) =>
        ({ commands }) =>
          commands.wrapIn(this.name, { kind }),
    };
  },
});

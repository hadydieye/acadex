'use client';

import {
  mergeAttributes,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from '@tiptap/react';
import katex from 'katex';
import { useEffect, useRef, useState } from 'react';

declare module '@tiptap/react' {
  interface Commands<ReturnType> {
    math: {
      insertMath: (display: boolean) => ReturnType;
    };
  }
}

function render(latex: string, displayMode: boolean): string {
  // trust: false et throwOnError: false — une formule invalide s'affiche en rouge, sans exécuter
  // de commande dangereuse (NFR-SEC-008).
  return katex.renderToString(latex || '\\square', {
    displayMode,
    throwOnError: false,
    trust: false,
  });
}

/** Formule éditable : rendu KaTeX ; un clic ouvre le champ LaTeX (H-07). */
function MathView({ node, updateAttributes, selected, editor }: NodeViewProps) {
  const display = node.type.name === 'mathBlock';
  const latex = (node.attrs.latex as string) ?? '';
  const [editing, setEditing] = useState(latex === '');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const close = () => {
    setEditing(false);
    editor.commands.focus();
  };

  return (
    <NodeViewWrapper
      as={display ? 'div' : 'span'}
      className={display ? 'note-math-block' : 'note-math-inline'}
      data-selected={selected || undefined}
    >
      {editing && editor.isEditable ? (
        <input
          ref={inputRef}
          className="rounded border border-input bg-surface px-2 py-1 font-mono text-sm"
          aria-label="Formule LaTeX"
          value={latex}
          placeholder="\\frac{a}{b}"
          onChange={(e) => updateAttributes({ latex: e.target.value })}
          onBlur={close}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') {
              e.preventDefault();
              close();
            }
          }}
        />
      ) : (
        <span
          role="button"
          tabIndex={0}
          aria-label={`Formule ${latex || 'vide'}, modifier`}
          onClick={() => setEditing(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setEditing(true);
          }}
          // Rendu KaTeX (HTML généré à partir du LaTeX, sans commandes de confiance).
          dangerouslySetInnerHTML={{ __html: render(latex, display) }}
        />
      )}
    </NodeViewWrapper>
  );
}

function mathNode(name: 'mathInline' | 'mathBlock') {
  const inline = name === 'mathInline';
  return Node.create({
    name,
    group: inline ? 'inline' : 'block',
    inline,
    atom: true,
    selectable: true,

    addAttributes() {
      return {
        latex: {
          default: '',
          parseHTML: (el) => el.getAttribute('data-latex') ?? '',
          renderHTML: (attrs) => ({ 'data-latex': attrs.latex as string }),
        },
      };
    },

    parseHTML() {
      return [{ tag: `${inline ? 'span' : 'div'}[data-math="${name}"]` }];
    },

    renderHTML({ HTMLAttributes }) {
      return [inline ? 'span' : 'div', mergeAttributes(HTMLAttributes, { 'data-math': name })];
    },

    addNodeView() {
      return ReactNodeViewRenderer(MathView);
    },
  });
}

export const MathInline = mathNode('mathInline').extend({
  addCommands() {
    return {
      insertMath:
        (display) =>
        ({ commands }) =>
          commands.insertContent({
            type: display ? 'mathBlock' : 'mathInline',
            attrs: { latex: '' },
          }),
    };
  },
});
export const MathBlock = mathNode('mathBlock');

import { describe, expect, it } from 'vitest';
import { saveNoteSchema } from './schema';
import { defaultNoteTitle } from './rules';
import { tiptapToMarkdown, type TiptapNode } from './markdown';

const text = (t: string, marks?: TiptapNode['marks']): TiptapNode => ({
  type: 'text',
  text: t,
  ...(marks ? { marks } : {}),
});
const p = (...content: TiptapNode[]): TiptapNode => ({ type: 'paragraph', content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: 'doc', content });

describe('tiptapToMarkdown', () => {
  it('titres, marques et liens', () => {
    expect(
      tiptapToMarkdown(
        doc(
          { type: 'heading', attrs: { level: 2 }, content: [text('Suites')] },
          p(
            text('Une suite '),
            text('converge', [{ type: 'bold' }]),
            text(' si '),
            text('lim', [{ type: 'code' }]),
            text(' existe, voir '),
            text('cours', [{ type: 'link', attrs: { href: 'https://example.org' } }]),
            text('.'),
          ),
        ),
      ),
    ).toBe(
      '## Suites\n\nUne suite **converge** si `lim` existe, voir [cours](https://example.org).',
    );
  });

  it('listes imbriquées, numérotées et citation', () => {
    const md = tiptapToMarkdown(
      doc(
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [p(text('a'))] },
            {
              type: 'listItem',
              content: [
                p(text('b')),
                {
                  type: 'orderedList',
                  attrs: { start: 1 },
                  content: [{ type: 'listItem', content: [p(text('b1'))] }],
                },
              ],
            },
          ],
        },
        { type: 'blockquote', content: [p(text('cité'))] },
      ),
    );
    expect(md).toBe('- a\n- b\n  \n  1. b1\n\n> cité');
  });

  it('formules KaTeX en ligne et en bloc', () => {
    expect(
      tiptapToMarkdown(
        doc(p(text('Soit '), { type: 'mathInline', attrs: { latex: 'x^2' } }, text('.')), {
          type: 'mathBlock',
          attrs: { latex: '\\int_0^1 f' },
        }),
      ),
    ).toBe('Soit $x^2$.\n\n$$\n\\int_0^1 f\n$$');
  });

  it('callouts Définition / Théorème', () => {
    expect(
      tiptapToMarkdown(
        doc({ type: 'callout', attrs: { kind: 'theorem' }, content: [p(text('Bolzano'))] }),
      ),
    ).toBe('> **Théorème.** Bolzano');
  });

  it('bloc de code et tableau', () => {
    const cell = (type: string, t: string): TiptapNode => ({ type, content: [p(text(t))] });
    expect(
      tiptapToMarkdown(
        doc(
          { type: 'codeBlock', attrs: { language: 'python' }, content: [text('print(1)')] },
          {
            type: 'table',
            content: [
              { type: 'tableRow', content: [cell('tableHeader', 'x'), cell('tableHeader', 'y')] },
              { type: 'tableRow', content: [cell('tableCell', '1'), cell('tableCell', 'a|b')] },
            ],
          },
        ),
      ),
    ).toBe('```python\nprint(1)\n```\n\n| x | y |\n| --- | --- |\n| 1 | a\\|b |');
  });

  it('document vide : chaîne vide', () => {
    expect(tiptapToMarkdown(doc({ type: 'paragraph' }))).toBe('');
  });
});

describe('notes', () => {
  it('titre par défaut', () => {
    expect(defaultNoteTitle('2026-12-01')).toBe('Note du 01/12/2026');
  });

  it('saveNoteSchema : doc Tiptap obligatoire, 1 Mo maximum', () => {
    const base = {
      chapterId: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      title: 'Note',
      contentMarkdown: '',
    };
    expect(saveNoteSchema.safeParse({ ...base, contentJson: { type: 'doc' } }).success).toBe(true);
    expect(saveNoteSchema.safeParse({ ...base, contentJson: { type: 'x' } }).success).toBe(false);
    const huge = { type: 'doc', content: [{ type: 'text', text: 'a'.repeat(1_000_001) }] };
    expect(saveNoteSchema.safeParse({ ...base, contentJson: huge }).success).toBe(false);
  });
});

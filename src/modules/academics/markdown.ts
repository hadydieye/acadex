/**
 * Conversion d'un document Tiptap (JSON) en Markdown pour `notes.content_markdown` (FR-ACAD-009,
 * recherche plein texte, export, assistant). Fonction pure, sans dépendance à l'éditeur.
 * Blocs propres à ACADEX : callouts (`> **Définition.** …`) et formules KaTeX (`$…$`, `$$…$$`).
 */

export type TiptapMark = { type: string; attrs?: Record<string, unknown> };
export type TiptapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  text?: string;
  marks?: TiptapMark[];
};

export const CALLOUT_KINDS = {
  definition: 'Définition',
  theorem: 'Théorème',
  example: 'Exemple',
  warning: 'Attention',
} as const;
export type CalloutKind = keyof typeof CALLOUT_KINDS;

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function inline(nodes: TiptapNode[] = []): string {
  return nodes
    .map((n) => {
      if (n.type === 'hardBreak') return '  \n';
      if (n.type === 'mathInline') return `$${str(n.attrs?.latex)}$`;
      if (n.type !== 'text') return inline(n.content);
      let text = n.text ?? '';
      const marks = n.marks ?? [];
      if (marks.some((m) => m.type === 'code')) return `\`${text}\``;
      if (marks.some((m) => m.type === 'bold')) text = `**${text}**`;
      if (marks.some((m) => m.type === 'italic')) text = `*${text}*`;
      if (marks.some((m) => m.type === 'strike')) text = `~~${text}~~`;
      const link = marks.find((m) => m.type === 'link');
      if (link) text = `[${text}](${str(link.attrs?.href)})`;
      return text;
    })
    .join('');
}

function prefixLines(text: string, first: string, rest: string): string {
  return text
    .split('\n')
    .map((line, i) => (i === 0 ? first : rest) + line)
    .join('\n');
}

function cellText(cell: TiptapNode): string {
  return (cell.content ?? [])
    .map((p) => inline(p.content))
    .join(' ')
    .replace(/\|/g, '\\|');
}

function table(node: TiptapNode): string {
  const rows = (node.content ?? []).map((row) => (row.content ?? []).map(cellText));
  if (rows.length === 0) return '';
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => [...r, ...Array<string>(width - r.length).fill('')];
  const [head = [], ...body] = rows.map(pad);
  return [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...body.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');
}

function block(node: TiptapNode): string {
  switch (node.type) {
    case 'paragraph':
      return inline(node.content);
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
      return `${'#'.repeat(level)} ${inline(node.content)}`;
    }
    case 'bulletList':
    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1);
      return (node.content ?? [])
        .map((item, i) => {
          const marker = node.type === 'bulletList' ? '- ' : `${start + i}. `;
          return prefixLines(blocks(item.content), marker, ' '.repeat(marker.length));
        })
        .join('\n');
    }
    case 'blockquote':
      return prefixLines(blocks(node.content), '> ', '> ');
    case 'codeBlock':
      return `\`\`\`${str(node.attrs?.language)}\n${inline(node.content)}\n\`\`\``;
    case 'horizontalRule':
      return '---';
    case 'mathBlock':
      return `$$\n${str(node.attrs?.latex)}\n$$`;
    case 'callout': {
      const kind = str(node.attrs?.kind) as CalloutKind;
      const label = CALLOUT_KINDS[kind] ?? CALLOUT_KINDS.definition;
      return prefixLines(`**${label}.** ${blocks(node.content)}`, '> ', '> ');
    }
    case 'table':
      return table(node);
    default:
      return blocks(node.content);
  }
}

function blocks(nodes: TiptapNode[] = []): string {
  return nodes
    .map(block)
    .filter((b) => b.length > 0)
    .join('\n\n');
}

export function tiptapToMarkdown(doc: TiptapNode): string {
  return blocks(doc.content).trim();
}

/** Document Tiptap vide (une note fraîchement créée). */
export const EMPTY_DOC: TiptapNode = { type: 'doc', content: [{ type: 'paragraph' }] };

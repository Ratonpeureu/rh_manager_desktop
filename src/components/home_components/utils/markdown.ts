import type { DocBlock } from '../types/extension';

export type InlineToken =
{kind: 'text';text: string;} |
{kind: 'strong';text: string;} |
{kind: 'em';text: string;} |
{kind: 'code';text: string;};

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;

/** Gras / italique / code inline du Markdown servi . */
export function parseInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const parts = text.split(INLINE_PATTERN).filter((part) => part !== '');

  parts.forEach((part) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      tokens.push({ kind: 'strong', text: part.slice(2, -2) });
      return;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      tokens.push({ kind: 'code', text: part.slice(1, -1) });
      return;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      tokens.push({ kind: 'em', text: part.slice(1, -1) });
      return;
    }
    tokens.push({ kind: 'text', text: part });
  });

  return tokens;
}

function splitRow(line: string): string[] {
  return line.
  split('|').
  slice(1, -1).
  map((cell) => cell.trim());
}

/**
 * Sous-ensemble Markdown utilisé par les guides d'extensions :
 * `### titre`, paragraphes, `- liste`, `1. liste`, `> note`, tables `| a | b |`.
 */
export function parseMarkdownBlocks(body: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  const chunks = body.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean);

  chunks.forEach((chunk) => {
    const lines = chunk.split('\n').map((line) => line.trim()).filter(Boolean);

    if (lines.every((line) => line.startsWith('|') && line.endsWith('|'))) {
      const [head, ...rows] = lines;
      blocks.push({ kind: 'table', head: splitRow(head), rows: rows.map(splitRow) });
      return;
    }

    if (lines.every((line) => line.startsWith('> '))) {
      blocks.push({ kind: 'note', text: lines.map((line) => line.slice(2)).join(' ') });
      return;
    }

    if (lines.every((line) => /^[-*]\s+/.test(line))) {
      blocks.push({ kind: 'ul', items: lines.map((line) => line.replace(/^[-*]\s+/, '')) });
      return;
    }

    if (lines.every((line) => /^\d+\.\s+/.test(line))) {
      blocks.push({ kind: 'ol', items: lines.map((line) => line.replace(/^\d+\.\s+/, '')) });
      return;
    }

    if (lines.length === 1 && lines[0].startsWith('### ')) {
      blocks.push({ kind: 'h3', text: lines[0].slice(4) });
      return;
    }

    blocks.push({ kind: 'p', text: lines.join(' ') });
  });

  return blocks;
}
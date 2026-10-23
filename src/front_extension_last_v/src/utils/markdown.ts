import type { DocBlock } from '../types/extension';

/**
 * Le backend sert le corps des sections du guide en Markdown (guide.yaml).
 * Ce module le convertit en blocs de rendu — il ne fabrique, ne complète et ne
 * réécrit aucun contenu : chaque bloc provient d'une ligne réellement reçue.
 */

const TABLE_SEPARATOR = /^\|?[\s:|-]+\|[\s:|-]*$/;

function tableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableLine(line: string): boolean {
  return line.trim().startsWith('|');
}

function isUnorderedItem(line: string): boolean {
  return /^\s*[-*•]\s+/.test(line);
}

function isOrderedItem(line: string): boolean {
  return /^\s*\d+[.)]\s+/.test(line);
}

function isNoteLine(line: string): boolean {
  return /^\s*(>|⚠️|⚠)\s*/.test(line);
}

function isHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  if (/^#{1,6}\s+/.test(trimmed)) return true;
  // Ligne entièrement en gras : utilisée comme sous-titre dans les guides.
  return /^\*\*[^*]+\*\*:?$/.test(trimmed);
}

function headingText(line: string): string {
  return line.
  trim().
  replace(/^#{1,6}\s+/, '').
  replace(/^\*\*/, '').
  replace(/\*\*:?$/, '').
  trim();
}

/** Convertit le Markdown d'une section de guide en blocs affichables. */
export function parseMarkdownBlocks(body: string): DocBlock[] {
  if (!body) return [];

  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const blocks: DocBlock[] = [];

  let paragraph: string[] = [];
  let list: {kind: 'ul' | 'ol';items: string[];} | null = null;
  let table: string[][] | null = null;

  function flushParagraph() {
    if (paragraph.length === 0) return;
    blocks.push({ kind: 'p', text: paragraph.join(' ').trim() });
    paragraph = [];
  }

  function flushList() {
    if (!list || list.items.length === 0) {
      list = null;
      return;
    }
    blocks.push({ kind: list.kind, items: list.items });
    list = null;
  }

  function flushTable() {
    if (!table || table.length === 0) {
      table = null;
      return;
    }
    const [head, ...rows] = table;
    blocks.push({ kind: 'table', head, rows });
    table = null;
  }

  function flushAll() {
    flushParagraph();
    flushList();
    flushTable();
  }

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');

    if (line.trim() === '') {
      flushAll();
      continue;
    }

    if (isTableLine(line)) {
      flushParagraph();
      flushList();
      if (TABLE_SEPARATOR.test(line)) continue;
      if (!table) table = [];
      table.push(tableCells(line));
      continue;
    }
    flushTable();

    if (isNoteLine(line)) {
      flushParagraph();
      flushList();
      blocks.push({ kind: 'note', text: line.replace(/^\s*(>|⚠️|⚠)\s*/, '').trim() });
      continue;
    }

    if (isHeadingLine(line)) {
      flushAll();
      blocks.push({ kind: 'h3', text: headingText(line) });
      continue;
    }

    if (isUnorderedItem(line)) {
      flushParagraph();
      if (!list || list.kind !== 'ul') {
        flushList();
        list = { kind: 'ul', items: [] };
      }
      list.items.push(line.replace(/^\s*[-*•]\s+/, '').trim());
      continue;
    }

    if (isOrderedItem(line)) {
      flushParagraph();
      if (!list || list.kind !== 'ol') {
        flushList();
        list = { kind: 'ol', items: [] };
      }
      list.items.push(line.replace(/^\s*\d+[.)]\s+/, '').trim());
      continue;
    }

    // Continuation d'un item de liste (indentation) ou paragraphe courant.
    if (list && /^\s{2,}\S/.test(rawLine)) {
      list.items[list.items.length - 1] = `${list.items[list.items.length - 1]} ${line.trim()}`;
      continue;
    }

    flushList();
    paragraph.push(line.trim());
  }

  flushAll();
  return blocks;
}

export type InlineToken =
{kind: 'text';text: string;} |
{kind: 'strong';text: string;} |
{kind: 'em';text: string;} |
{kind: 'code';text: string;};

const INLINE_PATTERN = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\n]+\*)/g;

/** Découpe le gras / italique / code inline d'une chaîne Markdown. */
export function parseInline(text: string): InlineToken[] {
  if (!text) return [];
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  const pattern = new RegExp(INLINE_PATTERN.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const value = match[0];
    const start = match.index;
    if (start > lastIndex) {
      tokens.push({ kind: 'text', text: text.slice(lastIndex, start) });
    }
    if (value.startsWith('**') || value.startsWith('__')) {
      tokens.push({ kind: 'strong', text: value.slice(2, -2) });
    } else if (value.startsWith('`')) {
      tokens.push({ kind: 'code', text: value.slice(1, -1) });
    } else {
      tokens.push({ kind: 'em', text: value.slice(1, -1) });
    }
    lastIndex = start + value.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', text: text.slice(lastIndex) });
  }
  return tokens;
}
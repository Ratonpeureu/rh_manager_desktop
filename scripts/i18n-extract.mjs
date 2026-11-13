#!/usr/bin/env node
// node scripts/i18n-extract.mjs            → écrit i18n-source.json
// INTERNAL_API_TOKEN=xxx node scripts/i18n-extract.mjs --push   → envoie au backend + lance la traduction IA
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';
import traverseMod from '@babel/traverse';

const traverse = traverseMod.default ?? traverseMod;
const PUSH = process.argv.includes('--push');
const API = process.env.I18N_API || 'https://rhmanager.site';
const TOKEN = process.env.INTERNAL_API_TOKEN;
const found = new Map();

function scan(f) {
  const code = fs.readFileSync(f, 'utf8');
  if (!/\b(tt|ttRich|N_)\(/.test(code)) return;
  let ast;
  try {
    ast = parse(code, { sourceType: 'module', errorRecovery: true,
      plugins: ['typescript', ...(/\.[jt]sx$/.test(f) ? ['jsx'] : [])] });
  } catch { return; }
  traverse(ast, {
    CallExpression(p) {
      const c = p.node.callee;
      if (c.type !== 'Identifier' || !['tt', 'ttRich', 'N_'].includes(c.name)) return;
      const a = p.node.arguments[0];
      let text = null;
      if (a?.type === 'StringLiteral') text = a.value;
      else if (a?.type === 'TemplateLiteral' && a.expressions.length === 0) text = a.quasis[0].value.cooked;
      if (text && text.trim()) { if (!found.has(text)) found.set(text, f); }
    },
  });
}
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (/node_modules|\.d\.ts$/.test(f)) continue;
    e.isDirectory() ? walk(f) : /\.(tsx|ts|jsx|js)$/.test(e.name) && scan(f);
  }
})('src');

const list = [...found].map(([text, file]) => ({ text, file }));
fs.writeFileSync('i18n-source.json', JSON.stringify(list, null, 2));
console.log(`${list.length} chaînes uniques → i18n-source.json`);

if (PUSH) {
  if (!TOKEN) { console.error('INTERNAL_API_TOKEN manquant'); process.exit(1); }
  const SIZE = 1000;
  for (let i = 0; i < list.length; i += SIZE) {
    const last = i + SIZE >= list.length;
    const r = await fetch(`${API}/api/i18n/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Token': TOKEN },
      body: JSON.stringify({ origin: 'front', strings: list.slice(i, i + SIZE), enqueue: last }),
    });
    if (!r.ok) { console.error('Échec', r.status, await r.text()); process.exit(1); }
    console.log(`lot ${i / SIZE + 1} OK`, await r.json());
  }
}
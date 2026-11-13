#!/usr/bin/env node
// node scripts/i18n-codemod.mjs [--dry] [dossier ...]
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';
import traverseMod from '@babel/traverse';
import MagicString from 'magic-string';

const traverse = traverseMod.default ?? traverseMod;
const argv = process.argv.slice(2);
const DRY = argv.includes('--dry');
const ROOTS = argv.filter((a) => !a.startsWith('--'));
if (!ROOTS.length) ROOTS.push('src');

const SKIP = [/[\\/]i18n[\\/]/, /[\\/]assets[\\/]/, /[\\/]lib[\\/]/, /\.d\.ts$/, /extensionsFallback/, /node_modules/];
const TEXT_ATTRS = new Set(['placeholder', 'title', 'alt', 'aria-label', 'label', 'description', 'subtitle', 'eyebrow',
  'highlight', 'hint', 'text', 'desc', 'tooltip', 'emptyText', 'sublabel', 'summary', 'cta', 'ctaLabel', 'helper', 'loadingLabel']);
const LABEL_KEY = /^(label|l|desc|sub|sublabel|subtitle|title|description|hint|tagline|text|message|placeholder|short|eyebrow|highlight|cta|summary|\w+(Label|Placeholder|Title|Hint|Description|Text))$/;
const ARRAY_KEYS = new Set(['tags', 'badges', 'bullets']);
const TOAST_FN = new Set(['success', 'error', 'loading', 'custom']);
const SETTER = /^set\w*(Error|Message|Notice|Feedback)$/;
const RESERVED = new Set(['count', 'context', 'defaultValue', 'lng', 'ns', 'replace', 'returnObjects', 'joinArrays', 'postProcess', 'interpolation', 'ordinal']);
const INLINE = new Set(['strong', 'b', 'em', 'i', 'span', 'a', 'code', 'kbd', 'u', 'small', 'mark', 'sup', 'sub']);
const RAW_TAGS = new Set(['style', 'script', 'code', 'pre', 'kbd']);
const PLURAL_SUFFIX = new Set(['s', 'x', 'es']);
const LOCALE_RE = /(toLocale(?:Date|Time)?String|Intl\.(?:NumberFormat|DateTimeFormat))\(\s*(['"])fr-FR\2/g;

const report = { changedFiles: [], pluralSuspects: [], fragmented: [], skipped: [], errors: [] };

/* ───────── helpers texte ───────── */
const hasLetter = (s) => /\p{L}/u.test(s);
function translatable(raw) {
  const s = raw.replace(/\{\{\s*\w+\s*\}\}/g, '').trim();
  if (!s || !hasLetter(s)) return false;
  if (/^(https?:|mailto:|tel:|\/|#|\.{1,2}\/|@\/)/i.test(s)) return false;
  if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(s)) return false;
  if (/^[a-z0-9_.:/#\-[\]]+$/.test(s)) return false;
  const toks = s.split(/\s+/);
  if (toks.length > 1 && toks.every((t) => /^[a-z0-9:/\-[\]._#%!()]+$/.test(t)) && toks.some((t) => /[-:]/.test(t))) return false;
  return true;
}
function cleanJsx(v) {
  const lines = v.split(/\r\n|\n|\r/);
  let last = -1;
  lines.forEach((l, i) => { if (/[^ \t]/.test(l)) last = i; });
  let out = '';
  lines.forEach((l, i) => {
    let t = l.replace(/\t/g, ' ');
    if (i !== 0) t = t.replace(/^ +/, '');
    if (i !== lines.length - 1) t = t.replace(/ +$/, '');
    if (t) { if (i !== last) t += ' '; out += t; }
  });
  return out;
}

function processFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  if (!/[\u00C0-\u017F]|\b(le|la|les|des|du|une?|vous|votre|pour|avec)\b/i.test(code)) return;
  let ast;
  try {
    ast = parse(code, { sourceType: 'module', errorRecovery: true,
      plugins: ['typescript', ...(/\.[jt]sx$/.test(file) ? ['jsx'] : [])] });
  } catch (e) { report.errors.push(`${file}: ${e.message}`); return; }

  const s = new MagicString(code);
  const taken = [];
  let changed = 0;
  const src = (n) => code.slice(n.start, n.end);
  const loc = (n) => `${file}:${n.loc?.start.line}`;
  const free = (a, b) => !taken.some(([x, y]) => a < y && b > x);
  const edit = (a, b, txt) => { if (!free(a, b)) return false; s.overwrite(a, b, txt); taken.push([a, b]); changed++; return true; };

  const simple = (e) => {
    if (!e) return false;
    switch (e.type) {
      case 'Identifier': case 'NumericLiteral': case 'StringLiteral': case 'ThisExpression': return e.name !== 'children';
      case 'MemberExpression': case 'OptionalMemberExpression': return simple(e.object) && (!e.computed || simple(e.property));
      case 'CallExpression': case 'OptionalCallExpression': return simple(e.callee) && e.arguments.every(simple);
      case 'BinaryExpression': return simple(e.left) && simple(e.right);
      case 'TSNonNullExpression': return simple(e.expression);
      default: return false;
    }
  };
  const pluralCond = (e) => {
    if (e?.type !== 'ConditionalExpression') return null;
    const { test, consequent: c, alternate: a } = e;
    if (c.type === 'StringLiteral' && PLURAL_SUFFIX.has(c.value) && a.type === 'StringLiteral' && a.value === ''
      && test.type === 'BinaryExpression' && ['>', '>=', '!==', '!='].includes(test.operator)) return test.left;
    return null;
  };
  const exprName = (node, args) => {
    const text = src(node);
    for (const [k, v] of args) if (v === text) return k;
    let base = 'v';
    if (node.type === 'Identifier') base = node.name;
    else if (/Member/.test(node.type) && !node.computed && node.property.type === 'Identifier') base = node.property.name;
    else if (/Call/.test(node.type)) {
      const c = node.callee;
      base = c.type === 'Identifier' ? c.name : (/Member/.test(c.type) && c.property?.name) || 'v';
    }
    if (RESERVED.has(base)) base = `v_${base}`;
    let name = base, i = 2;
    while (args.has(name)) name = `${base}${i++}`;
    args.set(name, text);
    return name;
  };
  const callStr = (key, args) =>
    `tt(${JSON.stringify(key)}${args.size ? `, { ${[...args].map(([k, v]) => (k === v ? k : `${k}: ${v}`)).join(', ')} }` : ''})`;

  function fromTemplate(tpl) {
    const args = new Map();
    for (const e of tpl.expressions) { const c = pluralCond(e); if (c) { args.set('count', src(c)); break; } }
    let key = '';
    tpl.quasis.forEach((q, i) => {
      key += q.value.cooked ?? q.value.raw;
      const e = tpl.expressions[i];
      if (!e) return;
      if (pluralCond(e)) { key += '(s)'; return; }
      if (e.type === 'StringLiteral') { key += e.value; return; }
      if (!simple(e)) throw new Error('expression complexe');
      key += `{{${exprName(e, args)}}}`;
    });
    return { key: key.trim(), args };
  }

  function processExpr(n, parent) {
    if (!n) return;
    switch (n.type) {
      case 'StringLiteral':
        if (translatable(n.value)) edit(n.start, n.end, `tt(${JSON.stringify(n.value)})`);
        break;
      case 'TemplateLiteral':
        try { const { key, args } = fromTemplate(n); if (translatable(key)) edit(n.start, n.end, callStr(key, args)); }
        catch { report.skipped.push(`template: ${loc(n)}`); }
        break;
      case 'ConditionalExpression':
        if (pluralCond(n)) { report.pluralSuspects.push(loc(n)); break; }
        processExpr(n.consequent); processExpr(n.alternate); break;
      case 'LogicalExpression': processExpr(n.right); break;
      case 'TSAsExpression': processExpr(n.expression); break;
      default: break;
    }
  }

  const isRaw = (el) => el.openingElement.name.type === 'JSXIdentifier' && RAW_TAGS.has(el.openingElement.name.name);

  function processChildren(el) {
    const ch = el.children;
    let i = 0;
    while (i < ch.length) {
      const run = [];
      let j = i, hasText = false;
      while (j < ch.length) {
        const c = ch[j];
        if (c.type === 'JSXText') { run.push(c); if (hasLetter(cleanJsx(c.value))) hasText = true; j++; continue; }
        if (c.type === 'JSXExpressionContainer') {
          const e = c.expression;
          if (e.type !== 'JSXEmptyExpression' && (e.type === 'StringLiteral' || pluralCond(e) || simple(e))) { run.push(c); j++; continue; }
        }
        break;
      }
      if (!run.length) { i++; continue; }
      if (hasText) {
        const args = new Map();
        for (const c of run) if (c.type === 'JSXExpressionContainer') { const p = pluralCond(c.expression); if (p) { args.set('count', src(p)); break; } }
        let key = '';
        for (const c of run) {
          if (c.type === 'JSXText') { key += cleanJsx(c.value); continue; }
          const e = c.expression;
          if (e.type === 'StringLiteral') { key += e.value; continue; }
          if (pluralCond(e)) { key += '(s)'; continue; }
          key += `{{${exprName(e, args)}}}`;
        }
        const lead = /^ /.test(key), trail = / $/.test(key);
        key = key.trim();
        if (translatable(key)) {
          const rep = `${lead ? '{" "}' : ''}{${callStr(key, args)}}${trail ? '{" "}' : ''}`;
          if (edit(run[0].start, run[run.length - 1].end, rep)) {
            const prev = ch[i - 1], next = ch[j];
            for (const nb of [prev, next])
              if (nb?.type === 'JSXElement' && nb.openingElement.name.type === 'JSXIdentifier' && INLINE.has(nb.openingElement.name.name))
                report.fragmented.push(loc(nb));
          }
        }
      }
      i = j;
    }
  }

  traverse(ast, {
    JSXElement(p) { if (!isRaw(p.node)) processChildren(p.node); },
    JSXFragment(p) { processChildren(p.node); },
    JSXAttribute(p) {
      const n = p.node;
      if (n.name.type !== 'JSXIdentifier' || !TEXT_ATTRS.has(n.name.name) || !n.value) return;
      if (n.value.type === 'StringLiteral') {
        if (translatable(n.value.value)) edit(n.value.start, n.value.end, `{tt(${JSON.stringify(n.value.value)})}`);
      } else if (n.value.type === 'JSXExpressionContainer') processExpr(n.value.expression);
    },
    JSXExpressionContainer(p) {
      const par = p.parent;
      if (par.type !== 'JSXElement' && par.type !== 'JSXFragment') return;
      if (par.type === 'JSXElement' && isRaw(par)) return;
      processExpr(p.node.expression);
    },
    CallExpression(p) {
      const c = p.node.callee;
      let hit = false;
      if (c.type === 'Identifier' && (['toast', 'confirm', 'alert'].includes(c.name) || SETTER.test(c.name))) hit = true;
      if (c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.property.type === 'Identifier') {
        if (c.object.name === 'toast' && TOAST_FN.has(c.property.name)) hit = true;
        if (c.object.name === 'window' && ['confirm', 'alert'].includes(c.property.name)) hit = true;
      }
      if (hit && p.node.arguments[0]) processExpr(p.node.arguments[0]);
    },
    NewExpression(p) {
      const c = p.node.callee;
      if (c.type === 'Identifier' && c.name === 'Error' && p.node.arguments[0]) processExpr(p.node.arguments[0]);
    },
    ObjectProperty(p) {
      const k = p.node.key;
      const name = k.type === 'Identifier' ? k.name : k.type === 'StringLiteral' ? k.value : null;
      if (!name) return;
      if (LABEL_KEY.test(name)) processExpr(p.node.value);
      else if (ARRAY_KEYS.has(name) && p.node.value.type === 'ArrayExpression') p.node.value.elements.forEach((e) => processExpr(e));
    },
  });

  const needLocale = LOCALE_RE.test(code); LOCALE_RE.lastIndex = 0;
  if (!changed && !needLocale) return;

  const imports = ast.program.body.filter((n) => n.type === 'ImportDeclaration');
  const pos = imports.length ? imports[imports.length - 1].end : 0;
  const add = [];
  if (changed && !/@\/i18n\/translate/.test(code)) add.push(`import { tt } from '@/i18n/translate';`);
  if (needLocale && !/@\/i18n\/format/.test(code)) add.push(`import { appLocale } from '@/i18n/format';`);
  if (add.length) s.appendLeft(pos, (pos ? '\n' : '') + add.join('\n') + (pos ? '' : '\n'));

  const out = s.toString().replace(LOCALE_RE, '$1(appLocale()');
  if (!DRY) fs.writeFileSync(file, out);
  report.changedFiles.push(`${file} (${changed} edits${needLocale ? ', locale' : ''})`);
}

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (SKIP.some((r) => r.test(f))) continue;
    if (e.isDirectory()) walk(f);
    else if (/\.(tsx|ts|jsx|js)$/.test(e.name)) processFile(f);
  }
}

ROOTS.forEach(walk);
fs.writeFileSync('i18n-report.json', JSON.stringify(report, null, 2));
console.log(`${DRY ? '[DRY] ' : ''}${report.changedFiles.length} fichiers modifiés — voir i18n-report.json`);
console.log(`phrases fragmentées à revoir (ttRich): ${report.fragmented.length} | pluriels non convertis: ${report.pluralSuspects.length} | erreurs: ${report.errors.length}`);
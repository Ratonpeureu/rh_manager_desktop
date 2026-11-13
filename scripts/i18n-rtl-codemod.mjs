#!/usr/bin/env node
// node scripts/i18n-rtl-codemod.mjs [--dry] [dossier ...]
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const DRY = argv.includes('--dry');
const ROOTS = argv.filter((a) => !a.startsWith('--')); if (!ROOTS.length) ROOTS.push('src');
const SKIP = [/node_modules/, /[\\/]assets[\\/]/, /\.d\.ts$/];

const V = String.raw`(?=[\d\[]|auto|px|full)`;
const B = String.raw`(?<![\w-])`;
const RULES = [
  [new RegExp(`${B}(-?)(pl)-${V}`, 'g'), '$1ps-'], [new RegExp(`${B}(-?)(pr)-${V}`, 'g'), '$1pe-'],
  [new RegExp(`${B}(-?)(ml)-${V}`, 'g'), '$1ms-'], [new RegExp(`${B}(-?)(mr)-${V}`, 'g'), '$1me-'],
  [new RegExp(`${B}(-?)left-(?!1/2\\b)(?=[\\d\\[]|auto|px|full)`, 'g'), '$1start-'],
  [new RegExp(`${B}(-?)right-(?!1/2\\b)(?=[\\d\\[]|auto|px|full)`, 'g'), '$1end-'],
  [new RegExp(`${B}text-left(?![\\w-])`, 'g'), 'text-start'], [new RegExp(`${B}text-right(?![\\w-])`, 'g'), 'text-end'],
  [new RegExp(`${B}border-l(?=[-\\s"'\`])`, 'g'), 'border-s'], [new RegExp(`${B}border-r(?=[-\\s"'\`])`, 'g'), 'border-e'],
  [new RegExp(`${B}rounded-l(?=[-\\s"'\`])`, 'g'), 'rounded-s'], [new RegExp(`${B}rounded-r(?=[-\\s"'\`])`, 'g'), 'rounded-e'],
  [new RegExp(`${B}rounded-tl(?=[-\\s"'\`])`, 'g'), 'rounded-ss'], [new RegExp(`${B}rounded-tr(?=[-\\s"'\`])`, 'g'), 'rounded-se'],
  [new RegExp(`${B}rounded-bl(?=[-\\s"'\`])`, 'g'), 'rounded-es'], [new RegExp(`${B}rounded-br(?=[-\\s"'\`])`, 'g'), 'rounded-ee'],
  [new RegExp(`${B}float-left(?![\\w-])`, 'g'), 'float-start'], [new RegExp(`${B}float-right(?![\\w-])`, 'g'), 'float-end'],
  [new RegExp(`${B}(-?space-x-(?:[\\d.]+|px|\\[[^\\]]+\\]))(?![\\w-])(?! rtl:space-x-reverse)`, 'g'), '$1 rtl:space-x-reverse'],
];
const WARN = [/translate-x-/, /bg-gradient-to-[rl]/, /style=\{\{[^}]*\b(left|right)\s*:/, /(marginLeft|marginRight|paddingLeft|paddingRight)/];

let files = 0; const warns = [];
function run(f) {
  const src = fs.readFileSync(f, 'utf8');
  let out = src;
  for (const [re, rep] of RULES) out = out.replace(re, rep);
  src.split('\n').forEach((l, i) => WARN.forEach((w) => w.test(l) && warns.push(`${f}:${i + 1}  ${l.trim().slice(0, 110)}`)));
  if (out !== src) { files++; if (!DRY) fs.writeFileSync(f, out); }
}
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (SKIP.some((r) => r.test(f))) continue;
    e.isDirectory() ? walk(f) : /\.(tsx|ts|jsx|js)$/.test(e.name) && run(f);
  }
}
ROOTS.forEach(walk);
fs.writeFileSync('i18n-rtl-todo.txt', warns.join('\n'));
console.log(`${DRY ? '[DRY] ' : ''}${files} fichiers modifiés — à vérifier à la main : i18n-rtl-todo.txt (${warns.length} lignes)`);
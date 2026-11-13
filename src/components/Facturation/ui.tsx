import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { comptaVersion } from '@/lib/api_routes/compta_api';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

export const C = { accent: '#F5C518', blue: '#2563EB', emerald: '#059669', amber: '#F59E0B', red: '#DC2626', violet: '#7C3AED', ink: '#0F0E0A', grid: '#E7E5E0', slate: '#64748B', cyan: '#0891B2' };
export const PALETTE = [C.accent, C.blue, C.emerald, C.violet, C.red, C.cyan, C.amber, C.slate];
export const inputCls = 'w-full h-9 rounded-md border border-ink-200 bg-white px-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400';
export const selectCls = inputCls;

/* ── Formats ── */
export const fcfa = (n?: number | null) => (n == null || Number.isNaN(Number(n)) ? '—' : new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F');
export const nombre = (n?: number | null, d = 2) => (n == null || Number.isNaN(Number(n)) ? '—' : new Intl.NumberFormat(appLocale(), { maximumFractionDigits: d }).format(Number(n)));
export const fcfaCompact = (n: number) => { const v = Math.round(Number(n) || 0); return Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)} M` : Math.abs(v) >= 1e3 ? `${Math.round(v / 1e3)} k` : String(v); };
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => ymd(new Date());
export const periodeAnnee = () => ({ du: `${new Date().getFullYear()}-01-01`, au: today() });
export const humanize = (k: string) => { const s = k.replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ── Hooks ── */
export function useAsync<T>(fn: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0); const fnRef = useRef(fn); fnRef.current = fn;
  const reload = useCallback(() => {
    const id = ++seq.current; setLoading(true); setError(null);
    fnRef.current().then((r) => { if (id === seq.current) setData(r); })
      .catch((e) => { if (id === seq.current) setError(e?.message ?? tt("Erreur de chargement")); })
      .finally(() => { if (id === seq.current) setLoading(false); });
  }, []);
  useEffect(() => { reload(); /* eslint-disable-next-line */ }, deps);
  return { data, loading, error, reload, setData };
}

/** Interroge /api/compta/version toutes les ~20 s : si le compteur change, onChange() recharge les widgets. */
export function useLiveVersion(onChange: () => void, ms = 20000) {
  const last = useRef<number | null>(null); const cb = useRef(onChange); cb.current = onChange;
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try { const { version } = await comptaVersion(); if (!alive) return; if (last.current !== null && version !== last.current) cb.current(); last.current = version; } catch { /* silencieux */ }
    };
    tick(); const id = setInterval(() => { if (document.visibilityState === 'visible') tick(); }, ms);
    return () => { alive = false; clearInterval(id); };
  }, [ms]);
}

/* ── Atomes UI ── */
export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-14 text-ink-500"><Loader2 className="h-5 w-5 animate-spin" /> {label}</div>;
}
export function ErrorBox({ msg, onRetry }: { msg: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
      <AlertCircle className="h-4 w-4 shrink-0" /><span className="flex-1">{msg}</span>
      {onRetry && <button onClick={onRetry} className="inline-flex items-center gap-1 font-semibold hover:underline"><RefreshCw className="h-3.5 w-3.5" />{" "}{tt("Réessayer")}</button>}
    </div>
  );
}
export function Empty({ text = 'Aucune donnée.' }: { text?: string }) {
  return <div className="flex flex-col items-center gap-2 py-12 text-ink-400"><Inbox className="h-8 w-8" /><p className="text-sm">{text}</p></div>;
}
export function Async<T>({ s, children }: { s: { data: T | null; loading: boolean; error: string | null; reload: () => void }; children: (d: T) => ReactNode }) {
  if (s.loading && !s.data) return <Loading />;
  if (s.error && !s.data) return <ErrorBox msg={s.error} onRetry={s.reload} />;
  if (!s.data) return null;
  return <div className={`transition-opacity ${s.loading ? 'opacity-60' : ''}`}>{children(s.data)}</div>;
}

type Tone = 'ink' | 'success' | 'warn' | 'danger' | 'info' | 'accent' | 'violet';
const TONES: Record<Tone, string> = {
  ink: 'bg-ink-100 text-ink-700 border-ink-200', success: 'bg-emerald-50 text-emerald-700 border-emerald-200', warn: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-danger border-red-200', info: 'bg-blue-50 text-blue-700 border-blue-200', accent: 'bg-accent-100 text-ink-900 border-accent-300', violet: 'bg-violet-50 text-violet-700 border-violet-200',
};
export const Tag = ({ tone = 'ink', children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
);

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`flex flex-col gap-1 ${className}`}><span className="label-micro">{label}</span>{children}</label>;
}

export function Kpi({ label, value, icon: Icon, grad, tone, hint }: { label: string; value: string; icon: any; grad: string; tone?: 'danger' | 'success'; hint?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="panel panel-hover p-4 flex items-center gap-3">
      <div className="h-11 w-11 rounded-md flex items-center justify-center shadow-raise shrink-0" style={{ background: grad }}><Icon className="h-5 w-5 text-white" strokeWidth={2.4} /></div>
      <div className="min-w-0">
        <div className="label-micro">{label}</div>
        <div className={`font-display text-2xl leading-tight truncate ${tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-emerald-700' : 'text-ink-900'}`}>{value}</div>
        {hint && <div className="text-[11px] text-ink-500 mt-0.5">{hint}</div>}
      </div>
    </motion.div>
  );
}

export function Panel({ title, kicker, icon: Icon, grad = 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', action, children, className = '' }:
  { title: string; kicker?: string; icon?: any; grad?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel p-5 animate-slide-up ${className}`}>
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-3">
          {Icon && <div className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise shrink-0" style={{ background: grad }}><Icon className="h-4 w-4" strokeWidth={2.6} /></div>}
          <div>{kicker && <div className="label-micro">{kicker}</div>}<div className="font-display text-lg text-ink-900 leading-tight">{title}</div></div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: any }[] }) {
  return (
    <div className="inline-flex rounded-md border border-ink-200 overflow-hidden bg-white">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`px-3 h-9 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${value === o.value ? 'bg-accent-100 text-ink-900' : 'text-ink-500 hover:bg-ink-50'}`}>
          {o.icon && <o.icon className="h-3.5 w-3.5" />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function PeriodeBar({ value, onChange, single }: { value: { du: string; au: string }; onChange: (v: { du: string; au: string }) => void; single?: boolean }) {
  const now = new Date(); const y = now.getFullYear(); const m = now.getMonth();
  const presets: [string, string, string][] = [
    ['Ce mois', ymd(new Date(y, m, 1)), ymd(now)], ['Mois préc.', ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))],
    ['Trimestre', ymd(new Date(y, Math.floor(m / 3) * 3, 1)), ymd(now)], ['Année', `${y}-01-01`, ymd(now)], [String(y - 1), `${y - 1}-01-01`, `${y - 1}-12-31`],
  ];
  return (
    <div className="flex items-end gap-2 flex-wrap">
      {!single && <Field label={tt("Du")}><input type="date" value={value.du} onChange={(e) => onChange({ ...value, du: e.target.value })} className={inputCls} /></Field>}
      <Field label={single ? tt("À la date du") : tt("Au")}><input type="date" value={value.au} onChange={(e) => onChange({ ...value, au: e.target.value })} className={inputCls} /></Field>
      <div className="flex gap-1 flex-wrap pb-0.5">
        {presets.filter(() => !single).map(([l, du, au]) => (
          <button key={l} type="button" onClick={() => onChange({ du, au })} className="h-8 rounded-md border border-ink-200 bg-white px-2.5 text-xs font-semibold text-ink-600 hover:bg-accent-50 hover:border-accent-300">{l}</button>
        ))}
      </div>
    </div>
  );
}

export interface Col<T> { key: string; label: string; align?: 'left' | 'right' | 'center'; money?: boolean; mono?: boolean; render?: (r: T, i: number) => ReactNode }
export function DataTable<T extends Record<string, any>>({ cols, rows, footer, maxH = '480px', empty = 'Aucune donnée.', onRow }:
  { cols: Col<T>[]; rows: T[]; footer?: Record<string, ReactNode>; maxH?: string; empty?: string; onRow?: (r: T) => void }) {
  if (!rows.length) return <Empty text={empty} />;
  const al = (c: Col<T>) => (c.align === 'right' || c.money ? 'text-end' : c.align === 'center' ? 'text-center' : 'text-start');
  return (
    <div className="overflow-auto rounded-md border border-ink-200" style={{ maxHeight: maxH }}>
      <table className="w-full text-sm border-separate border-spacing-0">
        <thead className="sticky top-0 z-10"><tr className="bg-ink-50">
          {cols.map((c) => <th key={c.key} className={`px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-500 border-b border-ink-200 whitespace-nowrap ${al(c)}`}>{c.label}</th>)}
        </tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} onClick={onRow ? () => onRow(r) : undefined} className={`hover:bg-accent-50/40 transition-colors ${onRow ? 'cursor-pointer' : ''}`}>
              {cols.map((c) => (
                <td key={c.key} className={`px-3 py-2 border-b border-ink-100 ${al(c)} ${c.mono ? 'font-mono' : ''} ${c.money ? 'font-mono tabular-nums' : ''}`}>
                  {c.render ? c.render(r, i) : c.money ? fcfa(r[c.key]) : (r[c.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot className="sticky bottom-0"><tr className="bg-accent-50">
          {cols.map((c, i) => <td key={c.key} className={`px-3 py-2 font-semibold border-t-2 border-ink-300 ${al(c)} ${c.money ? 'font-mono tabular-nums' : ''}`}>{footer[c.key] ?? (i === 0 ? tt("TOTAL") : '')}</td>)}
        </tr></tfoot>}
      </table>
    </div>
  );
}

export function MoneyTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-ink-200 bg-white px-3 py-2 shadow-raise text-xs">
      <div className="font-semibold text-ink-900 mb-1">{label}</div>
      {payload.filter((p: any) => p.value != null).map((p: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-600"><span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />{p.name}</span>
          <span className="font-mono font-semibold text-ink-900">{Array.isArray(p.value) ? `${fcfaCompact(p.value[0])} – ${fcfaCompact(p.value[1])}` : p.dataKey === 'nb_factures' ? p.value : fcfa(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function KvList({ items, total, totalLabel }: { items: [string, number][]; total?: number; totalLabel?: string }) {
  return (
    <div>
      {items.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1.5 border-b border-ink-100 text-sm"><span className="text-ink-600">{humanize(k)}</span><span className="font-mono tabular-nums text-ink-900">{fcfa(v)}</span></div>)}
      {total != null && <div className="flex justify-between gap-4 py-2 mt-1 text-sm font-bold bg-accent-50 px-2 rounded"><span>{totalLabel ?? tt("Total")}</span><span className="font-mono tabular-nums">{fcfa(total)}</span></div>}
    </div>
  );
}
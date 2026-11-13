import React from "react";
import { ChevronRight, CornerDownRight, Keyboard, BoxIcon } from "lucide-react";
import { IconTile } from "@/components/ui/Primitives";
import { tt } from '@/i18n/translate';
/* ════════════════════════════════════════════════════════════════
   DOC BLOCKS — briques de documentation partagées par les chapitres
   16 → 41. À copier à côté des autres fichiers Chapter*.tsx.
   Couleurs en inline style pour rester indépendantes du thème Tailwind.
   ════════════════════════════════════════════════════════════════ */

export type Tone = 'success' | 'info' | 'accent' | 'danger' | 'warning' | 'neutral';

/* Dégradés signature, identiques à ceux des chapitres 01 → 15 */
export const GRAD = {
  yellow: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
  gold: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)',
  green: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
  blue: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
  violet: 'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
  red: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
  orange: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
  indigo: 'linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)',
  ink: 'linear-gradient(135deg, #494638 0%, #0F0E0A 100%)',
  cyan: 'linear-gradient(135deg, #22D3EE 0%, #0891B2 100%)'
};
const TONES: Record<Tone, {
  fg: string;
  bg: string;
  bd: string;
  dot: string;
}> = {
  success: {
    fg: '#065F46',
    bg: '#ECFDF5',
    bd: '#A7F3D0',
    dot: '#10B981'
  },
  info: {
    fg: '#1E40AF',
    bg: '#EFF6FF',
    bd: '#BFDBFE',
    dot: '#3B82F6'
  },
  accent: {
    fg: '#8A6500',
    bg: '#FFF8D6',
    bd: '#F5C518',
    dot: '#F5C518'
  },
  danger: {
    fg: '#991B1B',
    bg: '#FEF2F2',
    bd: '#FECACA',
    dot: '#EF4444'
  },
  warning: {
    fg: '#9A3412',
    bg: '#FFF7ED',
    bd: '#FED7AA',
    dot: '#F97316'
  },
  neutral: {
    fg: '#494638',
    bg: '#F7F5EC',
    bd: '#E3DFC9',
    dot: '#928E7C'
  }
};

/* ─────────── Badge de statut ─────────── */
export function Tag({
  tone = 'neutral',
  children



}: {tone?: Tone;children: React.ReactNode;}) {
  const t = TONES[tone];
  return <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.04em] px-2 py-[3px] rounded border whitespace-nowrap" style={{
    color: t.fg,
    background: t.bg,
    borderColor: t.bd
  }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{
      background: t.dot
    }} />
      {children}
    </span>;
}

/* ─────────── Libellé de bouton / élément d'interface cité dans un texte ─────────── */
export function Ui({
  children


}: {children: React.ReactNode;}) {
  return <span className="inline-flex items-center px-1.5 py-[1px] rounded-[5px] text-[12.5px] font-semibold whitespace-nowrap align-baseline" style={{
    background: '#FFFFFF',
    border: '1px solid #D9D6C6',
    color: '#0F0E0A',
    boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.06)'
  }}>
      {children}
    </span>;
}

/* ─────────── Touche clavier ─────────── */
export function Kbd({
  children


}: {children: React.ReactNode;}) {
  return <kbd className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded font-mono text-[11px] font-bold" style={{
    background: '#F7F5EC',
    border: '1px solid #D9D6C6',
    borderBottomWidth: 2,
    color: '#2F2D24'
  }}>
      {children}
    </kbd>;
}

/* ─────────── Fil d'Ariane : où trouver la fonctionnalité ─────────── */
export function WhereToFind({
  path,
  route



}: {path: string[];route?: string;}) {
  return <div className="panel px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="label-micro">{tt("Où la trouver")}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {path.map((p, i) => <React.Fragment key={p + i}>
            {i > 0 && <ChevronRight className="h-3.5 w-3.5" style={{
          color: '#928E7C'
        }} />}
            <span className="text-[13px] font-semibold" style={{
          color: i === path.length - 1 ? '#0F0E0A' : '#494638'
        }}>
              {p}
            </span>
          </React.Fragment>)}
      </div>
      {route && <code className="ms-auto font-mono text-[11px] px-2 py-0.5 rounded" style={{
      background: '#F7F5EC',
      border: '1px solid #E3DFC9',
      color: '#494638'
    }}>
          {route}
        </code>}
    </div>;
}

/* ─────────── Carte des onglets d'une page ─────────── */
export function TabsOverview({
  title = "Les onglets de la page",
  tabs







}: {title?: string;tabs: {name: string;Icon: BoxIcon;desc: React.ReactNode;}[];}) {
  return <div>
      <div className="label-micro mb-3">{title}</div>
      <ol className="grid grid-cols-1 md:grid-cols-2 gap-px rounded-xl overflow-hidden" style={{
      background: '#E3DFC9',
      border: '1px solid #E3DFC9'
    }}>
        {tabs.map(({
        name,
        Icon,
        desc
      }, i) => <li key={name} className="flex items-start gap-3 p-4" style={{
        background: '#FFFFFF'
      }}>
            <span className="font-mono text-[10px] font-bold w-7 h-6 shrink-0 flex items-center justify-center rounded" style={{
          background: '#FFF8D6',
          color: '#8A6500'
        }}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0" style={{
              color: '#B88800'
            }} strokeWidth={2.2} />
                <span className="font-display text-[15px] text-ink-900 leading-tight">{name}</span>
              </div>
              <p className="text-[13px] text-ink-600 leading-relaxed mt-1">{desc}</p>
            </div>
          </li>)}
      </ol>
    </div>;
}

/* ─────────── Bloc de section (sous-partie d'un chapitre) ─────────── */
export function DocSection({
  letter,
  Icon,
  eyebrow,
  title,
  gradient,
  intro,
  children








}: {letter: string;Icon: BoxIcon;eyebrow: string;title: string;gradient: string;intro?: React.ReactNode;children?: React.ReactNode;}) {
  return <section className="panel p-5 md:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <IconTile Icon={Icon} gradient={gradient} size="md" badge={letter} />
        <div className="min-w-0">
          <div className="label-micro">{eyebrow}</div>
          <h3 className="font-display text-xl text-ink-900 leading-tight">{title}</h3>
          {intro && <p className="text-[13.5px] text-ink-600 leading-relaxed mt-1.5 max-w-3xl">{intro}</p>}
        </div>
      </div>
      {children}
    </section>;
}

/* ─────────── Tableau des champs d'un formulaire ─────────── */
export function FieldTable({
  title,
  rows








}: {title?: string;rows: {field: string;type: string;required?: boolean;detail: React.ReactNode;}[];}) {
  return <div>
      {title && <div className="label-micro mb-2">{title}</div>}
      <div className="rounded-xl overflow-x-auto" style={{
      border: '1px solid #D9D6C6'
    }}>
        <table className="table-base">
          <thead>
            <tr>
              <th style={{
              width: '26%'
            }}>{tt("Champ")}</th>
              <th style={{
              width: '18%'
            }}>{tt("Type")}</th>
              <th>{tt("Rôle, valeurs & règles")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => <tr key={r.field}>
                <td>
                  <span className="font-semibold text-ink-900">{r.field}</span>
                  {r.required && <span className="ms-1.5 font-mono text-[9px] font-bold uppercase" style={{
                color: '#B91C1C'
              }}>
                      requis
                    </span>}
                </td>
                <td>
                  <span className="font-mono text-[11px]" style={{
                color: '#6E6B5C'
              }}>
                    {r.type}
                  </span>
                </td>
                <td className="text-[13px] leading-relaxed">{r.detail}</td>
              </tr>)}
          </tbody>
        </table>
      </div>
    </div>;
}

/* ─────────── Tableau des boutons / actions ─────────── */
export function ActionTable({
  title = 'Boutons & actions',
  rows







}: {title?: string;rows: {action: string;effect: React.ReactNode;danger?: boolean;}[];}) {
  return <div>
      <div className="label-micro mb-2">{title}</div>
      <ul className="divide-y rounded-xl overflow-hidden" style={{
      border: '1px solid #D9D6C6',
      borderColor: '#D9D6C6'
    }}>
        {rows.map((r) => <li key={r.action} className="grid grid-cols-1 sm:grid-cols-[minmax(0,220px)_1fr] gap-2 sm:gap-4 px-4 py-3" style={{
        background: '#FFFFFF',
        borderColor: '#EDEAD8'
      }}>
            <div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[12.5px] font-semibold" style={r.danger ? {
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B'
          } : {
            background: '#FBF9EF',
            border: '1px solid #D9D6C6',
            color: '#0F0E0A'
          }}>
                {r.action}
              </span>
            </div>
            <div className="text-[13px] text-ink-700 leading-relaxed">{r.effect}</div>
          </li>)}
      </ul>
    </div>;
}

/* ─────────── Cycle de vie / statuts ─────────── */
export function StatusFlow({
  title = 'Statuts possibles',
  states,
  linear = false








}: {title?: string;states: {label: string;tone: Tone;desc: React.ReactNode;}[];linear?: boolean;}) {
  return <div>
      <div className="label-micro mb-3">{title}</div>
      <div className={linear ? 'flex flex-col md:flex-row md:items-stretch gap-2' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2'}>
        {states.map((s, i) => <React.Fragment key={s.label}>
            {linear && i > 0 && <div className="hidden md:flex items-center">
                <ChevronRight className="h-4 w-4" style={{
            color: '#928E7C'
          }} />
              </div>}
            <div className="flex-1 rounded-lg p-3" style={{
          background: '#FFFFFF',
          border: '1px solid #E3DFC9'
        }}>
              <Tag tone={s.tone}>{s.label}</Tag>
              <p className="text-[12.5px] text-ink-600 leading-relaxed mt-2">{s.desc}</p>
            </div>
          </React.Fragment>)}
      </div>
    </div>;
}

/* ─────────── Procédure pas-à-pas (exemple de processus) ─────────── */
export function Procedure({
  title,
  context,
  steps,
  result





}: {title: string;context?: React.ReactNode;steps: React.ReactNode[];result?: React.ReactNode;}) {
  return <div className="rounded-xl overflow-hidden" style={{
    border: '1px solid #D9D6C6',
    background: '#FFFFFF'
  }}>
      <div className="px-5 py-3.5 flex items-start gap-3" style={{
      background: '#FBF9EF',
      borderBottom: '1px solid #E3DFC9'
    }}>
        <span className="label-micro mt-1 shrink-0" style={{
        color: '#8A6500'
      }}>{tt("Procédure")}</span>
        <div className="min-w-0">
          <div className="font-display text-[16px] text-ink-900 leading-tight">{title}</div>
          {context && <p className="text-[12.5px] text-ink-600 mt-1 leading-relaxed">{context}</p>}
        </div>
      </div>
      <ol className="px-5 py-4 space-y-3">
        {steps.map((s, i) => <li key={i} className="flex gap-3">
            <span className="h-6 w-6 shrink-0 rounded-full flex items-center justify-center font-mono text-[11px] font-bold" style={{
          background: '#0F0E0A',
          color: '#FFE26B'
        }}>
              {i + 1}
            </span>
            <div className="text-[13.5px] text-ink-700 leading-relaxed pt-0.5">{s}</div>
          </li>)}
      </ol>
      {result && <div className="px-5 py-3 flex items-start gap-2" style={{
      background: '#ECFDF5',
      borderTop: '1px solid #A7F3D0'
    }}>
          <CornerDownRight className="h-4 w-4 mt-0.5 shrink-0" style={{
        color: '#065F46'
      }} />
          <p className="text-[13px] leading-relaxed" style={{
        color: '#065F46'
      }}>
            <strong>{tt("Résultat :")}{" "}</strong>
            {result}
          </p>
        </div>}
    </div>;
}

/* ─────────── Messages affichés (notifications toast) ─────────── */
export function Messages({
  title = "Messages que vous pouvez voir",
  items







}: {title?: string;items: {tone: 'success' | 'error' | 'info';text: string;when: React.ReactNode;}[];}) {
  const map = {
    success: 'success',
    error: 'danger',
    info: 'info'
  } as const;
  const label = {
    success: 'Succès',
    error: 'Erreur',
    info: 'Info'
  };
  return <div>
      <div className="label-micro mb-2">{title}</div>
      <div className="rounded-xl overflow-x-auto" style={{
      border: '1px solid #D9D6C6'
    }}>
        <table className="table-base">
          <thead>
            <tr>
              <th style={{
              width: '12%'
            }}>{tt("Type")}</th>
              <th style={{
              width: '40%'
            }}>{tt("Message affiché")}</th>
              <th>{tt("Quand / que faire")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => <tr key={m.text}>
                <td>
                  <Tag tone={map[m.tone]}>{label[m.tone]}</Tag>
                </td>
                <td>
                  <span className="font-semibold text-ink-900">« {m.text} »</span>
                </td>
                <td className="text-[13px] leading-relaxed">{m.when}</td>
              </tr>)}
          </tbody>
        </table>
      </div>
    </div>;
}

/* ─────────── Raccourcis clavier ─────────── */
export function Shortcuts({
  items





}: {items: {keys: string[];action: string;}[];}) {
  return <div className="panel p-4">
      <div className="flex items-center gap-2 mb-3">
        <Keyboard className="h-4 w-4" style={{
        color: '#B88800'
      }} />
        <span className="label-micro">{tt("Raccourcis clavier")}</span>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        {items.map((it) => <li key={it.action} className="flex items-center justify-between gap-3 text-[13px] text-ink-700">
            <span>{it.action}</span>
            <span className="flex items-center gap-1">
              {it.keys.map((k) => <Kbd key={k}>{k}</Kbd>)}
            </span>
          </li>)}
      </ul>
    </div>;
}

/* ─────────── Liste de valeurs (énumérations) ─────────── */
export function EnumList({
  title,
  items,
  columns = 3








}: {title: string;items: {label: string;desc?: React.ReactNode;tone?: Tone;}[];columns?: 2 | 3 | 4;}) {
  const cols = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'sm:grid-cols-2 lg:grid-cols-4'
  }[columns];
  return <div>
      <div className="label-micro mb-2">{title}</div>
      <ul className={`grid grid-cols-1 ${cols} gap-2`}>
        {items.map((it) => <li key={it.label} className="rounded-lg px-3 py-2.5" style={{
        background: '#FBF9EF',
        border: '1px solid #EDEAD8'
      }}>
            <div className="flex items-center gap-2">
              {it.tone ? <Tag tone={it.tone}>{it.label}</Tag> : <span className="text-[13px] font-semibold text-ink-900">{it.label}</span>}
            </div>
            {it.desc && <p className="text-[12.5px] text-ink-600 leading-relaxed mt-1">{it.desc}</p>}
          </li>)}
      </ul>
    </div>;
}

/* ─────────── Indicateurs (KPI) affichés en tête de page ─────────── */
export function KpiDoc({
  items





}: {items: {label: string;desc: React.ReactNode;}[];}) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px rounded-xl overflow-hidden" style={{
    background: '#E3DFC9',
    border: '1px solid #E3DFC9'
  }}>
      {items.map((k) => <div key={k.label} className="p-4" style={{
      background: '#FFFFFF'
    }}>
          <div className="label-micro">{tt("Indicateur")}</div>
          <div className="font-display text-[17px] text-ink-900 leading-tight mt-1">{k.label}</div>
          <p className="text-[12.5px] text-ink-600 leading-relaxed mt-1">{k.desc}</p>
        </div>)}
    </div>;
}
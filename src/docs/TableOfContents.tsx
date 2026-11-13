import React, { useEffect, useState } from 'react'
import {
  Sparkles,
  Play,
  SlidersHorizontal,
  Scale,
  Users2,
  CreditCard,
  Clock,
  Receipt,
  GitBranch,
  FileText,
  PiggyBank,
  Zap,
  ShieldCheck,
  Wand2,
} from 'lucide-react'
import { NEW_TOC_ENTRIES, NEW_CHAPTERS } from '@/docs/docs-modules/index.ts';
import { tt } from '@/i18n/translate';



const ENTRIES = [
  {
    id: 'ch-01',
    n: '01',
    title: tt("Bienvenue"),
    Icon: Sparkles,
  },
  {
    id: 'ch-02',
    n: '02',
    title: tt("Initialiser le module"),
    Icon: Play,
  },
  {
    id: 'ch-03',
    n: '03',
    title: tt("Configuration légale"),
    Icon: SlidersHorizontal,
  },
  {
    id: 'ch-04',
    n: '04',
    title: tt("Règles de paie"),
    Icon: Scale,
  },
  {
    id: 'ch-05',
    n: '05',
    title: tt("Régimes"),
    Icon: Users2,
  },
  {
    id: 'ch-06',
    n: '06',
    title: tt("Moyens de paiement"),
    Icon: CreditCard,
  },
  {
    id: 'ch-07',
    n: '07',
    title: tt("Heures supplémentaires"),
    Icon: Clock,
  },
  {
    id: 'ch-08',
    n: '08',
    title: tt("Calculer les bulletins"),
    Icon: Receipt,
  },
  {
    id: 'ch-09',
    n: '09',
    title: tt("Workflow de validation"),
    Icon: GitBranch,
  },
  {
    id: 'ch-10',
    n: '10',
    title: tt("Éléments manuels"),
    Icon: FileText,
  },
  {
    id: 'ch-11',
    n: '11',
    title: tt("Masse salariale"),
    Icon: PiggyBank,
  },
  {
    id: 'ch-12',
    n: '12',
    title: tt("Automatisations"),
    Icon: Zap,
  },
  {
    id: 'ch-13',
    n: '13',
    title: tt("Sécurité & chiffrement"),
    Icon: ShieldCheck,
  },
  {
    id: 'ch-14',
    n: '14',
    title: tt("Cas d'usage avancés"),
    Icon: Wand2,
  },
  ...NEW_TOC_ENTRIES,
]
export function TableOfContents() {
  const [active, setActive] = useState<string>('ch-01')
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0]
        if (visible) setActive(visible.target.id)
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: 0,
      },
    )
    ENTRIES.forEach((e) => {
      const el = document.getElementById(e.id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])
  return (
    <nav
      className="panel p-4 sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto"
      aria-label={tt("Sommaire")}
    >
      <div className="label-micro mb-3 flex items-center gap-1.5">
        <BookSpine />{tt("Sommaire")}</div>
      <ul className="space-y-0.5">
        {ENTRIES.map(({ id, n, title, Icon }) => {
          const isActive = active === id
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                className="group flex items-center gap-2.5 px-2 py-2 rounded-md transition-all"
                style={{
                  background: isActive
                    ? 'linear-gradient(90deg, #FFFDF2 0%, #FFF8D6 100%)'
                    : 'transparent',
                  borderLeft: isActive
                    ? '2px solid #F5C518'
                    : '2px solid transparent',
                  paddingLeft: isActive ? '6px' : '8px',
                }}
              >
                <span
                  className="font-mono text-[10px] font-bold w-7 text-center px-1 py-0.5 rounded"
                  style={{
                    color: isActive ? '#8A6500' : '#928E7C',
                    background: isActive ? '#FFF8D6' : '#F7F5EC',
                  }}
                >
                  {n}
                </span>
                <Icon
                  className="h-3.5 w-3.5 shrink-0"
                  strokeWidth={2.2}
                  style={{
                    color: isActive ? '#B88800' : '#6E6B5C',
                  }}
                />
                <span
                  className="text-[13px] font-semibold leading-tight truncate"
                  style={{
                    color: isActive ? '#0F0E0A' : '#494638',
                  }}
                >
                  {title}
                </span>
              </a>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 pt-4 border-t border-ink-150">
        <div className="label-micro mb-2">{tt("Astuce")}</div>
        <p className="text-[11.5px] text-ink-600 leading-relaxed">{tt("Cliquez sur un chapitre pour y accéder. Le sommaire vous suit pendant la lecture.")}</p>
      </div>
    </nav>
  )
}
function BookSpine() {
  return (
    <span
      className="inline-block w-[10px] h-[10px] rounded-[2px]"
      style={{
        background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
      }}
    />
  )
}

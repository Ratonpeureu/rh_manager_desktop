import { useState } from 'react'
import {
  Receipt,
  Scale,
  SlidersHorizontal,
  Workflow,
  FileBarChart,
  PenTool,
} from 'lucide-react'
import { BackLink } from '@/components/Helper'
import PaieBulletinsPage from './PaieBulletinsPage'
import PaieReglesPage from './PaieReglesPage'
import PaieConfigPage from './PaieConfigPage'
import PaiAutomationPage from './PaiAutomationPage'
import RapportFinancierTab from './RapportFinancierTab'
import ScanSignatureTab from './ScanSignatureTab'
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════════════
   MODULE PAIE — onglets (sections affichées en place)
   ════════════════════════════════════════════════════════════════════════ */

type Tab = 'bulletins' | 'regles' | 'config' | 'automation' | 'rapport' | 'scan'

export default function PaiePage() {
  const [tab, setTab] = useState<Tab>('bulletins')

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn active={tab === 'bulletins'} onClick={() => setTab('bulletins')} icon={Receipt} label={tt("Bulletins")} />
        <TabBtn active={tab === 'regles'} onClick={() => setTab('regles')} icon={Scale} label={tt("Règles & Régimes")} />
        <TabBtn active={tab === 'config'} onClick={() => setTab('config')} icon={SlidersHorizontal} label={tt("Configuration")} />
        <TabBtn active={tab === 'automation'} onClick={() => setTab('automation')} icon={Workflow} label={tt("Automatisation")} />
        <TabBtn active={tab === 'rapport'} onClick={() => setTab('rapport')} icon={FileBarChart} label={tt("Rapport financier")} />
        <TabBtn active={tab === 'scan'} onClick={() => setTab('scan')} icon={PenTool} label={tt("Signature & Tampon")} />
      </div>

      {tab === 'bulletins' && <PaieBulletinsPage />}
      {tab === 'regles' && <PaieReglesPage />}
      {tab === 'config' && <PaieConfigPage />}
      {tab === 'automation' && <PaiAutomationPage />}
      {tab === 'rapport' && <RapportFinancierTab />}
      {tab === 'scan' && <ScanSignatureTab />}
    </div>
  )
}

function TabBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: any
  label: string
}) {
  return (
    <button
      onClick={onClick}
      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 h-11 rounded-md text-sm font-semibold transition-all"
      style={{
        background: active
          ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)'
          : 'transparent',
        border: active ? '1px solid #F5C518' : '1px solid transparent',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  )
}
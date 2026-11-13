import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Gavel,
  FileWarning,
  Users,
  Activity,
  CalendarDays,
  Megaphone,
} from 'lucide-react'


import { NoteServiceSection } from '@/components/NoteServiceSection'
import { DemandesSection } from '@/components/Demande'
import { SanctionsSection } from '@/components/Sanction'
import { SuiviTravailSection } from '@/components/SuiviTravailSection'
import { BackLink } from '@/components/Helper'
import { EmployesSection } from '@/components/EmployeSection'
import { PlanningSection } from '@/components/PlanningSect'
import { tt } from '@/i18n/translate';
/* ════════════════════════════════════════════════════════════════════════
   PAGE PRINCIPALE — 5 onglets (Employés + 4 disciplinaire)
   ════════════════════════════════════════════════════════════════════════ */
type Tab = 'employes' | 'planning' | 'sanctions' |'suivi' | 'notes-service'
export default function DisciplinairePage() {
  const [tab, setTab] = useState<Tab>('employes')
  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn
          active={tab === 'employes'}
          onClick={() => setTab('employes')}
          icon={Users}
          label={tt("Employés")}
        />
        <TabBtn
          active={tab === 'planning'}
          onClick={() => setTab('planning')}
          icon={FileWarning}
          label={tt("Planning")}
        />
        <TabBtn
          active={tab === 'sanctions'}
          onClick={() => setTab('sanctions')}
          icon={Gavel}
          label={tt("Sanctions")}
        />
        <TabBtn
          active={tab === 'suivi'}
          onClick={() => setTab('suivi')}
          icon={Activity}
          label={tt("Suivi travail")}
        />
        <TabBtn
          active={tab === 'notes-service'}
          onClick={() => setTab('notes-service')}
          icon={Megaphone}
          label={tt("Notes de service")}
        />
      </div>

      {tab === 'employes' && <EmployesSection />}
      {tab === 'planning' && <PlanningSection />}
      {tab === 'sanctions' && <SanctionsSection />}
      {tab === 'suivi' && <SuiviTravailSection />}
      {tab === 'notes-service' && <NoteServiceSection />}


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


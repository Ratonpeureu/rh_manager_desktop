import React, { useState } from 'react'
import {
  Gauge,
  Boxes,
  UserCog,
  ShieldAlert,
  LogOut,
  ReceiptText,
  Laptop,
  Lock,
  Plug,
} from 'lucide-react'
import { DashboardGouvernanceSection } from '@/components/gouvernance/DashboardGouvernanceSection'
import { OutilsSection } from '@/components/gouvernance/OutilsSection'
import { TemplatesRoleSection } from '@/components/gouvernance/TemplatesRoleSection'
import { AccesSection } from '@/components/gouvernance/AccesSection'
import { OffboardingSection } from '@/components/gouvernance/OffboardingSection'
import { LicencesSection } from '@/components/gouvernance/LicencesSection'
import { MaterielSection } from '@/components/gouvernance/MaterielSection'
import { CoffreFortSection } from '@/components/gouvernance/CoffreFortSection'
import { ConnecteursSection } from '@/components/gouvernance/ConnecteursSection'
import { tt } from '@/i18n/translate';
/* ════════════════════════════════════════════════════════════════════════
   GOUVERNANCE IT & COFFRE-FORT — 8 onglets
   Backend seul : /api/gouvernance/* et /api/coffre-fort/*
   ════════════════════════════════════════════════════════════════════════ */

type Tab = 'dashboard' | 'connecteurs' | 'outils' | 'templates' | 'acces'
         | 'offboarding' | 'licences' | 'materiel' | 'coffre'

export default function GouvernancePage() {
  const [tab, setTab] = useState<GouvernanceTab>('dashboard')


  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn
          active={tab === 'dashboard'}
          onClick={() => setTab('dashboard')}
          icon={Gauge}
          label={tt("Tableau de bord")}
        />
        <TabBtn
          active={tab === 'outils'}
          onClick={() => setTab('outils')}
          icon={Boxes}
          label={tt("Outils")}
        />
        <TabBtn
          active={tab === 'templates'}
          onClick={() => setTab('templates')}
          icon={UserCog}
          label={tt("Templates de rôle")}
        />
        <TabBtn
          active={tab === 'acces'}
          onClick={() => setTab('acces')}
          icon={ShieldAlert}
          label={tt("Accès")}
        />
        <TabBtn
          active={tab === 'connecteurs'}
          onClick={() => setTab('connecteurs')}
          icon={Plug}
          label={tt("Connecteurs")}
        />
        <TabBtn
          active={tab === 'offboarding'}
          onClick={() => setTab('offboarding')}
          icon={LogOut}
          label={tt("Offboarding")}
        />
        <TabBtn
          active={tab === 'licences'}
          onClick={() => setTab('licences')}
          icon={ReceiptText}
          label={tt("Licences")}
        />
        <TabBtn
          active={tab === 'materiel'}
          onClick={() => setTab('materiel')}
          icon={Laptop}
          label={tt("Matériel")}
        />
        <TabBtn
          active={tab === 'coffre'}
          onClick={() => setTab('coffre')}
          icon={Lock}
          label={tt("Coffre-fort")}
        />
      </div>

      {tab === 'dashboard' && (<DashboardGouvernanceSection onChangerOnglet={setTab} />)}
      {tab === 'outils' && <OutilsSection />}
      {tab === 'templates' && <TemplatesRoleSection />}
      {tab === 'acces' && <AccesSection />}
      {tab === 'offboarding' && <OffboardingSection />}
      {tab === 'licences' && <LicencesSection />}
      {tab === 'materiel' && <MaterielSection />}
      {tab === 'coffre' && <CoffreFortSection />}
      {tab === 'connecteurs' && <ConnecteursSection />}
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
import React from 'react'
import { BookOpen, ShieldCheck, Sparkles, Wallet } from 'lucide-react'
import { LabelMicro } from '../components/ui/Primitives'
export function Hero() {
  return (
    <header
      className="relative panel overflow-hidden animate-slide-up"
      style={{
        background:
          'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)',
      }}
    >
      <div className="absolute inset-0 pointer-events-none opacity-50 dot-grid" />
      <div
        className="absolute -top-32 -right-32 h-96 w-96 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(245,197,24,0.55) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(16,185,129,0.20) 0%, transparent 70%)',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

      <div className="relative px-6 lg:px-10 py-10 lg:py-14">
        <LabelMicro className="mb-4 inline-flex items-center gap-2">
          <BookOpen className="h-3 w-3 text-accent-600" />
          Guide complet · Module Paie · Sénégal
        </LabelMicro>

        <h1 className="font-display text-[44px] md:text-[68px] leading-[0.95] text-ink-900 tracking-tight max-w-4xl">
          Tout maîtriser sur votre{' '}
          <em className="not-italic relative inline-block">
            <span className="relative z-10 text-gradient-y">paie</span>
            <span
              className="absolute left-0 right-0 bottom-2 h-4 -z-0 rounded-sm"
              style={{
                background:
                  'linear-gradient(90deg, rgba(245,197,24,0.45) 0%, rgba(245,197,24,0.15) 100%)',
              }}
            />
          </em>
          , du premier{' '}
          <span className="italic font-display font-medium text-ink-700">
            clic
          </span>{' '}
          à la{' '}
          <span className="font-display italic text-ink-700">conformité</span>.
        </h1>

        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-600">
          Ce guide vous accompagne pas à pas dans la configuration et la
          personnalisation absolue du module paie. Écrit pour les{' '}
          <strong className="text-ink-900">responsables RH</strong> — sans
          jargon technique. Conforme au droit du travail sénégalais (IPRES, CSS,
          TRIMF, IR).
        </p>

        {/* Mini-stats hero */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
          <HeroStat Icon={Sparkles} label="Chapitres" value="14" tone="ink" />
          <HeroStat
            Icon={Wallet}
            label="Outils de paie"
            value="6"
            tone="amber"
          />
          <HeroStat
            Icon={ShieldCheck}
            label="Chiffrement"
            value="AES-128 + KEK"
            tone="emerald"
          />
          <HeroStat
            Icon={BookOpen}
            label="Conformité"
            value="100 % Sénégal"
            tone="rose"
          />
        </div>
      </div>
    </header>
  )
}
function HeroStat({
  Icon,
  label,
  value,
  tone,
}: {
  Icon: any
  label: string
  value: string
  tone: 'ink' | 'amber' | 'emerald' | 'rose'
}) {
  const tones = {
    ink: {
      border: '#D9D6C6',
      grad: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)',
    },
    amber: {
      border: '#FDE68A',
      grad: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    },
    emerald: {
      border: '#A7F3D0',
      grad: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    },
    rose: {
      border: '#FECACA',
      grad: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
    },
  }[tone]
  return (
    <div
      className="flex items-center gap-3 panel panel-hover px-3.5 py-3"
      style={{
        borderColor: tones.border,
      }}
    >
      <div
        className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise shrink-0"
        style={{
          background: tones.grad,
        }}
      >
        <Icon className="h-4 w-4" strokeWidth={2.5} />
      </div>
      <div className="min-w-0">
        <div className="label-micro mb-0.5">{label}</div>
        <div className="font-display text-base font-bold text-ink-900 leading-none truncate">
          {value}
        </div>
      </div>
    </div>
  )
}

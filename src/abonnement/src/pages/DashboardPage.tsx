import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Coffee,
  UserX,
  Clock,
  CalendarDays,
  ArrowRight,
  Sparkles,
  Activity,
  Bell,
  CreditCard } from
'lucide-react';
import { Panel, EmptyState } from '../components/ui/Panel';
import { Button } from '../components/ui/Button';
import { useAbonnement } from '@/lib/AbonnementContext';
import { formatDateFR } from '@/lib/utils';
function KpiCard({
  label,
  value,
  sub,
  Icon,
  gradient,
  solid,
  delay = 0








}: {label: string;value: number | string;sub?: string;Icon: any;gradient: string;solid: string;delay?: number;}) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-paper border border-ink-200/70 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both',
        boxShadow:
        '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
      }}>
      
      <div
        className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
        style={{
          background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)`
        }} />
      
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            {label}
          </p>
          <p className="mt-2 text-4xl font-black tracking-tight text-ink-900 leading-none tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300"
          style={{
            background: gradient,
            boxShadow: `0 8px 20px -6px ${solid}80`
          }}>
          
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute left-0 right-0 bottom-0 h-1 opacity-70 group-hover:opacity-100 transition-opacity"
        style={{
          background: gradient
        }} />
      
    </div>);

}
export default function DashboardPage() {
  const { status, isTrial } = useAbonnement();
  const today = useMemo(
    () =>
    new Date().toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }),
    []
  );
  return (
    <div className="space-y-6">
      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
        <div
          className="pointer-events-none absolute -top-32 -right-20 w-[420px] h-[420px] rounded-full opacity-50 blur-3xl"
          style={{
            background:
            'radial-gradient(circle, #F5C51866 0%, transparent 60%)'
          }} />
        
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-[320px] h-[320px] rounded-full opacity-30 blur-3xl"
          style={{
            background:
            'radial-gradient(circle, #F5C51844 0%, transparent 60%)'
          }} />
        
        <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />
        <div className="relative px-6 sm:px-8 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
              Tableau de bord · en direct
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">
              Aujourd'hui,
              <span className="relative inline-block ml-2">
                <span className="relative z-10 capitalize">{today}</span>
                <span
                  className="absolute left-0 right-0 bottom-1 h-2 -z-0 rounded-sm opacity-60"
                  style={{
                    background:
                    'linear-gradient(90deg, #F5C518 0%, transparent 100%)'
                  }} />
                
              </span>
            </h1>
            <p className="mt-2 text-sm text-ink-500 max-w-xl">
              Présence, pointages et événements RH en temps réel — synchronisés
              toutes les 30 secondes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/app/pointage">
              <Button
                variant="accent"
                className="shadow-glow-y"
                leftIcon={<Clock className="w-4 h-4" />}>
                
                Pointage
              </Button>
            </Link>
            <Link to="/app/calendrier">
              <Button
                variant="outline"
                leftIcon={<CalendarDays className="w-4 h-4" />}>
                
                Agenda
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPIs (mock) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Effectif total"
          value={48}
          sub="employés inscrits"
          Icon={Users}
          gradient="linear-gradient(135deg, #1F2937 0%, #0B0B0B 100%)"
          solid="#1F2937"
          delay={0} />
        
        <KpiCard
          label="En service"
          value={32}
          sub="en poste actuellement"
          Icon={UserCheck}
          gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
          solid="#10B981"
          delay={80} />
        
        <KpiCard
          label="En pause"
          value={6}
          sub="pause en cours"
          Icon={Coffee}
          gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
          solid="#F59E0B"
          delay={160} />
        
        <KpiCard
          label="Absents"
          value={10}
          sub="pas encore pointé"
          Icon={UserX}
          gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
          solid="#EF4444"
          delay={240} />
        
      </div>

      {/* Abonnement teaser (s'affiche en trial) */}
      {isTrial && status &&
      <div className="relative overflow-hidden rounded-2xl border border-accent-600/40 bg-gradient-to-r from-accent-100/50 via-paper to-accent-100/50 p-5 shadow-raise">
          <div className="pointer-events-none absolute inset-0 bg-dotted opacity-40" />
          <div className="relative flex items-center gap-4 flex-wrap">
            <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-ink-900 shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
            }}>
            
              <CreditCard className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[.14em] text-ink-500">
                Essai gratuit · {status.trial_jours_restants} jours restants
              </p>
              <p className="font-display text-lg font-bold text-ink-900">
                Activez votre abonnement avant le{' '}
                {formatDateFR(status.trial_end, {
                day: '2-digit',
                month: 'long'
              })}
              </p>
            </div>
            <Link to="/app/abonnement/upgrade">
              <Button
              variant="primary"
              rightIcon={<ArrowRight className="w-4 h-4" />}>
              
                Voir les formules
              </Button>
            </Link>
          </div>
        </div>
      }

      {/* Sections placeholder pour montrer la mise en page */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <Panel
            title="Présence du jour"
            subtitle="32 employés en activité"
            icon={<UserCheck className="w-4 h-4" />}
            right={
            <Link
              to="/app/employes"
              className="text-xs font-semibold text-ink-700 hover:text-accent-700 inline-flex items-center gap-1">
              
                Voir tous <ArrowRight className="w-3 h-3" />
              </Link>
            }>
            
            <EmptyState
              title="Aperçu de votre équipe"
              description="Cette section affichera la liste détaillée des présences une fois connectée."
              icon={<Activity className="w-6 h-6" />} />
            
          </Panel>
        </div>
        <div>
          <Panel
            title="Alertes"
            subtitle="0 alerte active"
            icon={<Bell className="w-4 h-4" />}>
            
            <EmptyState
              title="Aucune alerte"
              description="Vous serez notifié des retards et anomalies en temps réel."
              icon={<Sparkles className="w-6 h-6" />} />
            
          </Panel>
        </div>
      </div>
    </div>);

}
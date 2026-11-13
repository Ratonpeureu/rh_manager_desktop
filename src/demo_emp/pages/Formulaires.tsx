import React, { useState } from 'react';
import {
  FileSpreadsheet,
  ArrowRight,
  CheckCircle2,
  Calendar } from
'lucide-react';
import { Badge } from '../components/Badge';
import { PageHeader } from '../components/PageHeader';
import { SkeletonList } from '../components/Skeleton';
import { Panel, EmptyState } from '../components/Panel';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
type Props = {
  assignments: any[];
  loading: boolean;
  onOpen: (a: any) => void;
};
export function Formulaires({ assignments, loading, onOpen }: Props) {
  const [filter, setFilter] = useState<'all' | 'anonymous' | 'nominative'>(
    'all'
  );
  const filtered = assignments.filter((a) => {
    if (filter === 'anonymous') return a.is_anonymous;
    if (filter === 'nominative') return !a.is_anonymous && !a.is_public;
    return true;
  });
  return (
    <div>
      <PageHeader
        title={tt("Formulaires")}
        subtitle={
        loading ?
        '' :
        tt("{{count}} formulaire(s) à remplir", { count: assignments.length })
        } />
      

      {/* Filter tabs */}
      <div className="flex items-center gap-2 mb-5">
        {(
        [
        {
          key: 'all',
          label: tt("Tous"),
          count: assignments.length
        },
        {
          key: 'anonymous',
          label: tt("Anonymes"),
          count: assignments.filter((a) => a.is_anonymous).length
        },
        {
          key: 'nominative',
          label: tt("Nominatifs"),
          count: assignments.filter((a) => !a.is_anonymous && !a.is_public).
          length
        }] as
        const).
        map((t) =>
        <button
          key={t.key}
          onClick={() => setFilter(t.key)}
          className={
          filter === t.key ?
          'btn-accent h-9 px-3 text-xs' :
          'btn-outline h-9 px-3 text-xs'
          }>
          
            {t.label}
            <span
            className={`ms-1 ${filter === t.key ? 'text-ink-900' : 'text-ink-500'} tabular-nums`}>
            
              {t.count}
            </span>
          </button>
        )}
      </div>

      {loading ?
      <SkeletonList count={4} height="h-20" /> :
      filtered.length === 0 ?
      <Panel>
          <EmptyState
          title={
          assignments.length === 0 ? tt("Tout est à jour") : tt("Aucun résultat")
          }
          description={
          assignments.length === 0 ?
          tt("Vous avez répondu à tous les formulaires qui vous sont assignés.") :
          tt("Aucun formulaire ne correspond à ce filtre.")
          }
          icon={<CheckCircle2 className="w-8 h-8" />} />
        
        </Panel> :

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((a, i) =>
        <Card
          key={a.assignment_id}
          a={a}
          onOpen={() => onOpen(a)}
          delay={i * 50} />

        )}
        </div>
      }
    </div>);

}
function Card({
  a,
  onOpen,
  delay




}: {a: any;onOpen: () => void;delay: number;}) {
  return (
    <article
      onClick={onOpen}
      className="panel panel-hover cursor-pointer p-5 animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both'
      }}>
      
      <header className="flex items-start gap-3 mb-3">
        <div
          className="w-11 h-11 rounded flex items-center justify-center text-ink-900 shrink-0 shadow-raise"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.6), 0 2px 8px -2px rgba(245,197,24,0.4)'
          }}>
          
          <FileSpreadsheet className="w-5 h-5" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {a.is_anonymous ?
            <Badge label={tt("Anonyme")} tone="accent" /> :
            a.is_public ?
            <Badge label={tt("Public")} tone="success" /> :

            <Badge label={tt("Nominatif")} />
            }
            <span className="text-[10px] text-ink-500 uppercase tracking-wider font-semibold">
              {a.form_type || 'standard'}
            </span>
          </div>
          <h3 className="font-display text-lg text-ink-900 leading-tight truncate">
            {a.form_name}
          </h3>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-ink-500">
            <Calendar className="w-3 h-3" />{tt("Assigné {{fmtDate}}", { fmtDate: fmtDate(a.assigned_at) })}</div>
        </div>
      </header>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className="btn-accent w-full mt-2">{tt("Remplir")}<ArrowRight className="w-4 h-4" />
      </button>
    </article>);

}
function fmtDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.round((Date.now() - d.getTime()) / 1000);
  if (diff < 86400) return "aujourd'hui";
  if (diff < 86400 * 2) return 'hier';
  if (diff < 86400 * 7) return `il y a ${Math.floor(diff / 86400)} j`;
  return d.toLocaleDateString(appLocale(), {
    day: '2-digit',
    month: 'short'
  });
}
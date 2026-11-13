import React from 'react';
import { cn } from '@/lib/utils';
import { tt } from '@/i18n/translate';

export function LabelMicro({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`label-micro ${className}`}>{children}</div>;
}

export function IconTile({
  Icon,
  gradient = 'linear-gradient(135deg, #25f509 0%, #1db807 100%)',
  size = 'md',
  badge,
}: {
  Icon: any;
  gradient?: string;
  size?: 'sm' | 'md' | 'lg';
  badge?: string;
}) {
  const dim     = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const iconSize = size === 'lg' ? 'h-7 w-7'  : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div className="relative shrink-0">
      <div
        className={`${dim} rounded-xl flex items-center justify-center text-white shadow-raise`}
        style={{ background: gradient }}
      >
        <Icon className={iconSize} strokeWidth={2.4} />
      </div>
      {badge && (
        <span className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">
          {badge}
        </span>
      )}
    </div>
  );
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function SectionTitle({
  step,
  eyebrow,
  title,
  description,
  Icon,
  gradient,
}: {
  step: string;
  eyebrow: string;
  title: string;
  description?: string;
  Icon: any;
  gradient?: string;
}) {
  return (
    <div className="flex items-start gap-4 animate-slide-up">
      <IconTile Icon={Icon} gradient={gradient} size="md" badge={step} />
      <div className="flex-1 min-w-0 section-rule pb-4">
        <LabelMicro className="mb-1.5">{eyebrow}</LabelMicro>
        <h2 className="section-title text-3xl md:text-[34px]">{title}</h2>
        {description && (
          <p className="mt-2 text-sm text-ink-600 max-w-3xl leading-relaxed">{description}</p>
        )}
      </div>
    </div>
  );
}

export function Callout({
  variant = 'tip',
  title,
  children,
  Icon,
}: {
  variant?: 'tip' | 'warning' | 'info' | 'security' | 'example';
  title: string;
  children: React.ReactNode;
  Icon?: any;
}) {
  const styles = {
    tip: {
      bg: 'linear-gradient(135deg, #f0fff0 0%, #dcfce7 100%)',
      border: '#25f509',
      bar: 'linear-gradient(180deg, #25f509 0%, #1db807 100%)',
      label: '#14700a',
      labelText: tt("Conseil"),
    },
    warning: {
      bg: '#FEF6EC',
      border: '#FBBF24',
      bar: 'linear-gradient(180deg, #FBBF24 0%, #D97706 100%)',
      label: '#92400E',
      labelText: tt("Attention"),
    },
    info: {
      bg: '#F0F6FE',
      border: '#93C5FD',
      bar: 'linear-gradient(180deg, #60A5FA 0%, #2563EB 100%)',
      label: '#1E3A8A',
      labelText: tt("À savoir"),
    },
    security: {
      bg: 'linear-gradient(135deg, #f0fff0 0%, #dcfce7 100%)',
      border: '#25f509',
      bar: 'linear-gradient(180deg, #25f509 0%, #1db807 100%)',
      label: '#14700a',
      labelText: tt("Sécurité"),
    },
    example: {
      bg: '#F7F5EC',
      border: '#D9D6C6',
      bar: 'linear-gradient(180deg, #928E7C 0%, #494638 100%)',
      label: '#494638',
      labelText: tt("Exemple"),
    },
  }[variant];

  return (
    <div className="relative panel overflow-hidden" style={{ background: styles.bg, borderColor: styles.border }}>
      <div className="absolute inset-y-0 start-0 w-1" style={{ background: styles.bar }} />
      <div className="relative p-5 ps-6">
        <div className="flex items-center gap-2 mb-2">
          {Icon && <Icon className="h-4 w-4" strokeWidth={2.4} style={{ color: styles.label }} />}
          <span className="label-micro" style={{ color: styles.label }}>
            {styles.labelText} · {title}
          </span>
        </div>
        <div className="text-[14px] text-ink-700">{children}</div>
      </div>
    </div>
  );
}

export function CodeBlock({
  title,
  code,
  language = 'json',
}: {
  title?: string;
  code: string;
  language?: string;
}) {
  return (
    <div className="panel overflow-hidden">
      {title && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-ink-200 bg-ink-50">
          <span className="label-micro">{title}</span>
          <span className="tag">{language}</span>
        </div>
      )}
      <pre className="px-4 py-3 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-ink-700 bg-white">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function KV({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: React.ReactNode;
  bold?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-ink-100 last:border-0">
      <span className={`text-[13px] ${bold ? 'font-bold text-ink-900' : 'text-ink-600'}`}>
        {label}
      </span>
      <span className={`text-[13px] tabular-nums text-end ${bold ? 'font-bold text-ink-900' : 'font-semibold text-ink-800'}`}>
        {value}
      </span>
    </div>
  );
}

export function StepList({ steps }: { steps: Array<{ title: string; body: React.ReactNode }> }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="panel p-4 flex items-start gap-4">
          <div
            className="h-8 w-8 rounded-md flex items-center justify-center text-white font-display font-bold shrink-0 shadow-flat"
            style={{ background: 'linear-gradient(135deg, #25f509 0%, #1db807 100%)' }}
          >
            {i + 1}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display text-base text-ink-900 leading-tight mb-1">{s.title}</div>
            <div className="text-[13.5px] text-ink-600">{s.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function FeatureCard({
  Icon,
  gradient,
  title,
  description,
}: {
  Icon: any;
  gradient: string;
  title: string;
  description: string;
}) {
  return (
    <div className="panel panel-hover p-5 flex flex-col">
      <IconTile Icon={Icon} gradient={gradient} size="md" />
      <div className="mt-4 font-display text-lg text-ink-900 leading-tight">{title}</div>
      <p className="mt-1.5 text-[13px] text-ink-600 leading-relaxed">{description}</p>
    </div>
  );
}

export function ChapterShell({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-anchor space-y-5">
      {children}
    </section>
  );
}

export function Pill({
  children,
  tone = 'ink',
}: {
  children: React.ReactNode;
  tone?: 'ink' | 'accent' | 'success' | 'danger' | 'info';
}) {
  const map = {
    ink:     { bg: '#F7F5EC',                                             border: '#E3DFC9', color: '#494638' },
    accent:  { bg: 'linear-gradient(180deg, #f0fff0 0%, #dcfce7 100%)',  border: '#25f509', color: '#14700a' },
    success: { bg: '#ECFDF5',                                             border: '#A7F3D0', color: '#065F46' },
    danger:  { bg: '#FEF2F2',                                             border: '#FECACA', color: '#991B1B' },
    info:    { bg: '#EFF6FF',                                             border: '#BFDBFE', color: '#1E40AF' },
  }[tone];

  return (
    <span
      className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
      style={{ background: map.bg, borderColor: map.border, color: map.color }}
    >
      {children}
    </span>
  );
}
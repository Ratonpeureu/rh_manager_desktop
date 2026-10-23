import React, { ReactNode } from 'react';
import { cn } from '@/lib/utils';
type Tone =
'neutral' |
'accent' |
'success' |
'warning' |
'danger' |
'info' |
'violet';
const TONES: Record<Tone, string> = {
  neutral: 'bg-ink-100 text-ink-700 border-ink-200',
  accent: 'text-ink-900 border-accent-600',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  violet: 'bg-violet-50 text-violet-700 border-violet-200'
};
export function Badge({
  tone = 'neutral',
  children,
  icon,
  className,
  solid






}: {tone?: Tone;children: ReactNode;icon?: ReactNode;className?: string;solid?: boolean;}) {
  const isAccent = tone === 'accent';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-[.12em] border',
        TONES[tone],
        className
      )}
      style={
      isAccent ?
      {
        background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)'
      } :
      undefined
      }>
      
      {icon}
      {children}
    </span>);

}
export function StatusDot({
  tone = 'neutral',
  pulse



}: {tone?: Tone;pulse?: boolean;}) {
  const colors: Record<Tone, string> = {
    neutral: '#A89F7E',
    accent: '#F5C518',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#3B82F6',
    violet: '#8B5CF6'
  };
  return (
    <span className="relative inline-flex h-2 w-2">
      {pulse &&
      <span
        className="absolute inline-flex h-full w-full rounded-full opacity-60 animate-ping-soft"
        style={{
          backgroundColor: colors[tone]
        }} />

      }
      <span
        className="relative inline-flex h-2 w-2 rounded-full"
        style={{
          backgroundColor: colors[tone]
        }} />
      
    </span>);

}
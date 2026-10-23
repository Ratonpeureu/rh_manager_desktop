import React, { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import { Inbox } from 'lucide-react';
interface PanelProps {
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  noPadding?: boolean;
}
export function Panel({
  title,
  subtitle,
  icon,
  right,
  children,
  className,
  bodyClassName,
  noPadding
}: PanelProps) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise',
        className
      )}>
      
      {(title || icon || right) &&
      <header className="flex items-center gap-3 px-5 py-4 border-b border-ink-200/60 bg-gradient-to-b from-white/60 to-transparent">
          {icon &&
        <div
          className="w-9 h-9 shrink-0 rounded-xl flex items-center justify-center text-ink-900 shadow-flat"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow:
            'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)'
          }}>
          
              {icon}
            </div>
        }
          <div className="min-w-0 flex-1">
            {title &&
          <h3 className="font-display text-base font-bold text-ink-900 leading-tight truncate">
                {title}
              </h3>
          }
            {subtitle &&
          <p className="text-[11px] text-ink-500 mt-0.5 truncate">
                {subtitle}
              </p>
          }
          </div>
          {right}
        </header>
      }
      <div className={cn(noPadding ? '' : 'p-5', bodyClassName)}>
        {children}
      </div>
    </section>);

}
export function EmptyState({
  title,
  description,
  action,
  icon





}: {title: string;description?: string;action?: ReactNode;icon?: ReactNode;}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4">
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 text-ink-500"
        style={{
          background: 'linear-gradient(180deg, #FFFDF2 0%, #F0EBD9 100%)',
          boxShadow:
          'inset 0 0 0 1px rgba(231, 226, 204, 0.8), 0 2px 4px rgba(40,30,5,0.05)'
        }}>
        
        {icon ?? <Inbox className="w-6 h-6" strokeWidth={2} />}
      </div>
      <h4 className="font-display text-base font-bold text-ink-900">{title}</h4>
      {description &&
      <p className="text-sm text-ink-500 max-w-sm mt-1.5">{description}</p>
      }
      {action && <div className="mt-4">{action}</div>}
    </div>);

}
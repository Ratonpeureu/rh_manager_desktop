import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftIcon, ArrowRightIcon, MousePointerClickIcon, XIcon } from 'lucide-react';
import { findCategory, roleCategories, totalRoles } from '../../data/roles';
import type { Selection } from './RoleGraph';
import { tt } from '@/i18n/translate';

const EASE = [0.23, 1, 0.32, 1] as const;

type RoleDetailPanelProps = {
  selectedRole: Selection;
  focusCategory: string | null;
  onSelectRole: (selection: Selection) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onReset: () => void;
};

export function RoleDetailPanel({
  selectedRole,
  focusCategory,
  onSelectRole,
  onSelectCategory,
  onReset
}: RoleDetailPanelProps) {
  const category = focusCategory ? findCategory(focusCategory) : null;
  const role = selectedRole && category ? category.roles[selectedRole.roleIndex] : null;

  const stepRole = (delta: number) => {
    if (!selectedRole || !category) return;
    const next = (selectedRole.roleIndex + delta + category.roles.length) % category.roles.length;
    onSelectRole({ categoryId: category.id, roleIndex: next });
  };

  return (
    <aside
      aria-live="polite"
      className="relative overflow-hidden rounded-xl border-2 border-ink-800 bg-paper shadow-raise-lg">
      
      <AnimatePresence mode="wait">
        {/* État initial */}
        {!category &&
        <motion.div
          key="idle"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="p-6">
          
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-100 px-3 py-1 font-mono text-micro uppercase text-ink-700">
              <MousePointerClickIcon className="h-3.5 w-3.5" aria-hidden="true" />{tt("Mode exploration")}</span>
            <h3 className="mt-5 font-display text-3xl leading-tight text-ink-900">{tt("Chaque bulle est un métier.")}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-500">{tt("Cliquez sur un noyau pour isoler un pôle, sur une bulle pour lire le détail du métier et voir son illustration. {{totalRoles}} bulles, {{length}} pôles, une seule personne.", { totalRoles, length: roleCategories.length })}</p>
            <ul className="mt-6 grid grid-cols-2 gap-2">
              {roleCategories.map((item) =>
            <li key={item.id}>
                  <button
                type="button"
                onClick={() => onSelectCategory(item.id)}
                className="flex w-full items-center gap-2 rounded-md border border-ink-200 bg-white/50 px-2.5 py-2 text-start text-xs font-medium text-ink-700 transition-colors duration-150 ease-out hover:border-ink-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
                
                    <span
                  className="h-3 w-3 shrink-0 rounded-full ring-1 ring-ink-800"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true" />
                
                    <span className="truncate">{item.short}</span>
                    <span className="ms-auto font-mono text-micro text-ink-400">
                      {String(item.roles.length).padStart(2, '0')}
                    </span>
                  </button>
                </li>
            )}
            </ul>
          </motion.div>
        }

        {/* Pôle sélectionné */}
        {category && !role &&
        <motion.div
          key={`cat-${category.id}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: EASE }}>
          
            <PanelHeader color={category.color} label={tt("Pôle")} onReset={onReset} />
            <img
            src={category.illustration}
            alt={tt("Illustration du pôle {{label}}", { label: category.label })}
            className="h-44 w-full border-y-2 border-ink-800 object-cover" />
          
            <div className="p-6">
              <h3 className="font-display text-3xl leading-tight text-ink-900">{category.label}</h3>
              <p className="mt-2 font-mono text-micro uppercase text-ink-400">{tt("{{padStart}} métiers dans ce pôle", { padStart: String(category.roles.length).padStart(2, '0') })}</p>
              <ul className="mt-5 space-y-2">
                {category.roles.map((item, index) => {
                const Icon = item.icon;
                return (
                  <li key={item.title}>
                      <button
                      type="button"
                      onClick={() => onSelectRole({ categoryId: category.id, roleIndex: index })}
                      className="group flex w-full items-center gap-3 rounded-md border border-ink-200 bg-white/60 px-3 py-2.5 text-start transition-colors duration-150 ease-out hover:border-ink-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
                      
                        <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ring-ink-800"
                        style={{ backgroundColor: `${category.color}33` }}>
                        
                          <Icon style={{ width: 14, height: 14, color: category.color }} aria-hidden="true" />
                        </span>
                        <span className="text-sm font-medium leading-snug text-ink-800">
                          {item.title}
                        </span>
                        <ArrowRightIcon
                        className="ms-auto h-4 w-4 shrink-0 text-ink-300 transition-colors duration-150 ease-out group-hover:text-ink-800"
                        aria-hidden="true" />
                      
                      </button>
                    </li>);

              })}
              </ul>
            </div>
          </motion.div>
        }

        {/* Métier sélectionné */}
        {category && role && selectedRole &&
        <motion.div
          key={`role-${category.id}-${selectedRole.roleIndex}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: EASE }}>
          
            <PanelHeader color={category.color} label={category.short} onReset={onReset} />
            <img
            src={category.illustration}
            alt={tt("Illustration : {{title}}", { title: role.title })}
            className="h-44 w-full border-y-2 border-ink-800 object-cover" />
          
            <div className="p-6">
              <button
              type="button"
              onClick={() => onSelectRole(null)}
              className="inline-flex items-center gap-1.5 font-mono text-micro uppercase text-ink-500 transition-colors duration-150 ease-out hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
              
                <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {category.label}
              </button>

              <h3 className="mt-4 font-display text-[2rem] leading-[1.1] text-ink-900">
                {role.title}
              </h3>

              {role.optional &&
            <span className="mt-3 inline-flex rounded-full border border-ink-300 px-2.5 py-1 font-mono text-micro uppercase text-ink-500">{tt("Facultatif")}</span>
            }

              <p className="mt-4 text-[15px] leading-relaxed text-ink-600">{role.detail}</p>

              <div className="mt-6 flex items-center justify-between border-t border-ink-200 pt-4">
                <p className="font-mono text-micro uppercase text-ink-400">
                  {String(selectedRole.roleIndex + 1).padStart(2, '0')} /{' '}
                  {String(category.roles.length).padStart(2, '0')}
                </p>
                <div className="flex gap-2">
                  <button
                  type="button"
                  onClick={() => stepRole(-1)}
                  aria-label={tt("Métier précédent du pôle")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink-800 bg-paper text-ink-800 transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
                  
                    <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                  type="button"
                  onClick={() => stepRole(1)}
                  aria-label={tt("Métier suivant du pôle")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink-800 bg-accent-400 text-ink-900 transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
                  
                    <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        }
      </AnimatePresence>
    </aside>);

}

function PanelHeader({
  color,
  label,
  onReset




}: {color: string;label: string;onReset: () => void;}) {
  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <span
        className="h-3.5 w-3.5 rounded-full ring-1 ring-ink-800"
        style={{ backgroundColor: color }}
        aria-hidden="true" />
      
      <p className="font-mono text-micro uppercase text-ink-500">{label}</p>
      <button
        type="button"
        onClick={onReset}
        aria-label={tt("Réinitialiser la sélection")}
        className="ms-auto flex h-8 w-8 items-center justify-center rounded-full border border-ink-300 text-ink-500 transition-colors duration-150 ease-out hover:border-ink-800 hover:text-ink-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
        
        <XIcon className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>);

}
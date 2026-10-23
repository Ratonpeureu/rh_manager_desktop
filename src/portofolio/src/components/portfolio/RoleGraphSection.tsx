import React, { useCallback, useState } from 'react';
import { roleCategories, totalRoles } from '../../data/roles';
import { RoleDetailPanel } from './RoleDetailPanel';
import { RoleGraph, type Selection } from './RoleGraph';

export function RoleGraphSection() {
  const [selectedRole, setSelectedRole] = useState<Selection>(null);
  const [focusCategory, setFocusCategory] = useState<string | null>(null);

  const handleSelectRole = useCallback((selection: Selection) => {
    setSelectedRole(selection);
    if (selection) setFocusCategory(selection.categoryId);
  }, []);

  const handleSelectCategory = useCallback((categoryId: string | null) => {
    setFocusCategory(categoryId);
    setSelectedRole(null);
  }, []);

  const reset = useCallback(() => {
    setFocusCategory(null);
    setSelectedRole(null);
  }, []);

  return (
    <section id="graphe" className="relative bg-canvas py-20 lg:py-28">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

      <div className="relative mx-auto max-w-shell px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b-2 border-ink-800 pb-6">
          <div className="max-w-xl">
            <p className="font-mono text-micro uppercase text-ink-500">Cartographie</p>
            <h2 className="mt-3 font-display text-[clamp(2.25rem,5vw,4rem)] leading-[0.95] text-ink-900">
              Le graphe des {totalRoles} métiers
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-ink-500">
            Des cercles qui se chevauchent, un par métier, colorés par pôle. Cliquez pour ouvrir la
            fiche.
          </p>
        </div>

        {/* Légende / filtres */}
        <ul className="hide-scrollbar mt-6 flex gap-2 overflow-x-auto pb-2">
          <li>
            <button
              type="button"
              onClick={reset}
              aria-pressed={focusCategory === null}
              className="whitespace-nowrap rounded-full border-2 px-4 py-1.5 font-mono text-micro uppercase transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800"
              style={{
                borderColor: '#1C1B15',
                backgroundColor: focusCategory === null ? '#1C1B15' : 'transparent',
                color: focusCategory === null ? '#F6F5EE' : '#2F2D24'
              }}>
              
              Tous
            </button>
          </li>
          {roleCategories.map((category) => {
            const active = focusCategory === category.id;
            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => handleSelectCategory(active ? null : category.id)}
                  aria-pressed={active}
                  className="flex items-center gap-2 whitespace-nowrap rounded-full border-2 border-ink-800 px-4 py-1.5 font-mono text-micro uppercase text-ink-800 transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800"
                  style={{ backgroundColor: active ? category.color : 'transparent' }}>
                  
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-ink-800"
                    style={{ backgroundColor: category.color }}
                    aria-hidden="true" />
                  
                  {category.short}
                </button>
              </li>);

          })}
        </ul>

        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-10">
          <div className="relative rounded-xl border-2 border-ink-800 bg-paper p-2 shadow-raise sm:p-4">
            <RoleGraph
              selectedRole={selectedRole}
              focusCategory={focusCategory}
              onSelectRole={handleSelectRole}
              onSelectCategory={(id) => handleSelectCategory(id)} />
            
          </div>

          <div className="lg:sticky lg:top-8">
            <RoleDetailPanel
              selectedRole={selectedRole}
              focusCategory={focusCategory}
              onSelectRole={handleSelectRole}
              onSelectCategory={handleSelectCategory}
              onReset={reset} />
            
          </div>
        </div>
      </div>
    </section>);

}
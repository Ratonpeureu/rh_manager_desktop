import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Building2Icon } from "lucide-react";
import { modules } from "../../data/modules";
import type { ModuleDef } from "../../data/modules";
import { useSchool } from "../../contexts/SchoolContext";
import { str } from "../../utils/format";
import { Select } from "../ui/Select";
import { StartMenu } from "./StartMenu";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function isActive(m: ModuleDef, path: string) {
  if (m.path === "/app/ecole") {
    return path === "/app/ecole" || path === "/app/ecole/";
  }
  return path.startsWith(m.path);
}

const TASK_BTN =
  "group relative grid h-11 w-11 shrink-0 place-items-center rounded-[6px] outline-none " +
  "transition-[background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] " +
  "hover:bg-white/70 active:scale-[0.92] focus-visible:ring-2 focus-visible:ring-[var(--em-accent,#0067C0)] " +
  "data-[active=true]:bg-white/85 data-[active=true]:shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_3px_rgba(0,0,0,0.08)]";

const TIP =
  "pointer-events-none absolute bottom-full left-1/2 z-10 mb-2.5 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-[6px] " +
  "border border-black/[0.08] bg-[#F9F9F9]/95 px-2.5 py-1 text-[12px] font-medium text-[#1A1A1A] opacity-0 " +
  "shadow-[0_8px_16px_rgba(0,0,0,0.12)] backdrop-blur-xl transition-[opacity,transform] duration-150 ease-out " +
  "group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100";

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div
      className="hidden rounded-[6px] px-2.5 py-1 text-end leading-tight text-[#1A1A1A] transition-colors duration-150 hover:bg-white/70 md:block"
      aria-label={tt("Date et heure")}>
      <p className="text-[12px] font-semibold tabular-nums">{now.toLocaleTimeString(appLocale(), { hour: "2-digit", minute: "2-digit" })}</p>
      <p className="text-[11.5px] tabular-nums text-[#5D5D5D]">{now.toLocaleDateString(appLocale())}</p>
    </div>
  );
}

function StartGlyph({ open }: { open: boolean }) {
  return (
    <motion.span
      className="grid grid-cols-2 gap-[2px]"
      aria-hidden="true"
      animate={{ rotate: open ? 90 : 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>
      {[1, 0.85, 0.85, 0.7].map((o, i) => (
        <span key={i} className="h-[9px] w-[9px] rounded-[2px] bg-[var(--em-accent,#0067C0)]" style={{ opacity: o }} />
      ))}
    </motion.span>
  );
}

function ActivePill() {
  return (
    <motion.span
      layoutId="ecole-taskbar-pill"
      aria-hidden="true"
      className="absolute bottom-[3px] start-[calc(50%-8px)] h-[3px] w-4 rounded-full bg-[var(--em-accent,#0067C0)]"
      transition={{ type: "spring", stiffness: 520, damping: 38 }}
    />
  );
}

export function Taskbar() {
  const { pathname } = useLocation();
  const [startOpen, setStartOpen] = useState(false);
  const { annees, anneeId, setAnneeId, entreprise } = useSchool();

  useEffect(() => {
    setStartOpen(false);
  }, [pathname]);

  const pinned = modules.filter((m) => m.pinned);
  const current = modules.find((m) => isActive(m, pathname));
  const items = current && !current.pinned ? [...pinned, current] : pinned;

  return (
    <>
      <StartMenu open={startOpen} onClose={() => setStartOpen(false)} />
      <nav
        className="fixed inset-x-0 bottom-0 z-40 h-14 border-t border-black/[0.07] bg-[#F3F3F3]/80 shadow-[0_-8px_32px_rgba(0,0,0,0.06)] backdrop-blur-2xl backdrop-saturate-150"
        aria-label={tt("Barre des tâches")}>
        <div className="flex h-full items-center gap-3 px-3">
          <div className="hidden min-w-0 flex-1 items-center gap-2.5 xl:flex">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-[var(--em-accent,#0067C0)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_6px_rgba(0,0,0,0.12)]">
              <Building2Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-semibold text-[#1A1A1A]">{entreprise?.nom || tt("Mon établissement")}</p>
              {current && <p className="truncate text-[11.5px] text-[#5D5D5D]">{current.label}</p>}
            </div>
          </div>

          <div className="ecole_m-scroll flex min-w-0 flex-1 items-center gap-1 overflow-x-auto lg:justify-center lg:overflow-visible xl:flex-none">
            <button
              type="button"
              className={TASK_BTN}
              data-active={startOpen}
              aria-label={tt("Démarrer")}
              aria-expanded={startOpen}
              onClick={() => setStartOpen((o) => !o)}>
              <StartGlyph open={startOpen} />
              <span className={TIP}>{tt("Démarrer")}</span>
            </button>

            <span className="mx-1 h-6 w-px shrink-0 bg-black/[0.08]" aria-hidden="true" />

            {items.map((m) => {
              const active = isActive(m, pathname);
              const Icon = m.icon;
              return (
                <Link
                  key={m.path}
                  to={m.path}
                  className={TASK_BTN}
                  data-active={active}
                  aria-label={m.label}
                  aria-current={active ? "page" : undefined}>
                  <span
                    className="grid h-8 w-8 place-items-center rounded-[7px] transition-transform duration-150 ease-out group-hover:-translate-y-[1px]"
                    style={{ background: active ? `${m.color}29` : `${m.color}17` }}>
                    <Icon className="h-[19px] w-[19px]" style={{ color: m.color }} strokeWidth={2.1} aria-hidden="true" />
                  </span>
                  {active && <ActivePill />}
                  <span className={TIP}>{m.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 xl:flex-1">
            {annees.length > 0 && (
              <div className="w-[150px] sm:w-[180px]">
                <Select
                  compact
                  ariaLabel="Année scolaire"
                  value={anneeId}
                  onChange={(v) => setAnneeId(String(v))}
                  options={annees.map((a) => ({ value: str(a.id), label: str(a.libelle), hint: a.est_active ? tt("Active") : undefined }))}
                  searchable={false}
                />
              </div>
            )}
            <Clock />
          </div>
        </div>
      </nav>
    </>
  );
}
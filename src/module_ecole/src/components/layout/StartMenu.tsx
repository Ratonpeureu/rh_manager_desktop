import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { SearchIcon } from "lucide-react";
import { modules } from "../../data/modules";
import { useSchool } from "../../contexts/SchoolContext";
import { initials } from "../../utils/format";
import { tt } from '@/i18n/translate';

export function StartMenu({ open, onClose }: {open: boolean;onClose: () => void;}) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const { entreprise } = useSchool();

  useEffect(() => {
    if (!open) return;
    setQ("");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const list = modules.filter((m) => `${m.label} ${m.description}`.toLowerCase().includes(q.trim().toLowerCase()));
  const name = entreprise?.nom || entreprise?.email || "Mon établissement";

  return (
    <AnimatePresence>
      {open &&
      <>
          <div className="fixed inset-0 z-[45]" onClick={onClose} aria-hidden="true" />
          <div className="pointer-events-none fixed inset-x-0 bottom-[64px] z-[46] flex justify-center px-3">
            <motion.div
            role="dialog"
            aria-label={tt("Menu Démarrer")}
            className="ecole_m-mica pointer-events-auto w-full max-w-[700px] overflow-hidden rounded-xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}>
            
              <div className="px-6 pb-4 pt-6">
                <div className="relative">
                  <SearchIcon className="ecole_m-faint pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2" />
                  <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && list[0]) {
                      navigate(list[0].path);
                      onClose();
                    }
                  }}
                  placeholder={tt("Rechercher un module")}
                  aria-label={tt("Rechercher un module")}
                  className="ecole_m-input !h-10 !rounded-full ps-10" />
                
                </div>
              </div>
              <div className="px-6">
                <h2 className="mb-2 text-[13.5px] font-semibold">{tt("Tous les modules")}</h2>
                <div className="ecole_m-scroll grid max-h-[52vh] grid-cols-3 gap-1 overflow-y-auto pb-2 sm:grid-cols-4 md:grid-cols-5">
                  {list.map((m) => {
                  const Icon = m.icon;
                  return (
                    <Link
                      key={m.path}
                      to={m.path}
                      onClick={onClose}
                      title={m.description}
                      className="flex min-w-0 flex-col items-center gap-2 rounded-md px-2 py-3 text-center transition-colors duration-100 hover:bg-white/90 focus-visible:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--em-accent)]">
                      
                        <span className="ecole_m-tile h-10 w-10" style={{ background: m.color }}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="w-full truncate whitespace-nowrap text-[12.5px] font-medium">{m.label}</span>
                      </Link>);

                })}
                  {list.length === 0 && <p className="ecole_m-muted col-span-full py-6 text-center text-[13.5px]">{tt("Aucun module trouvé")}</p>}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-black/5 bg-black/[0.03] px-6 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--em-accent)] text-[13px] font-semibold text-white">
                    {initials(name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold">{name}</p>
                    {entreprise?.email && <p className="ecole_m-muted truncate text-[12px]">{entreprise.email}</p>}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      }
    </AnimatePresence>);

}
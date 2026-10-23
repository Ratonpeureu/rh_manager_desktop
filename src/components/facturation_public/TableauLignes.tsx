import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { EASE, ligneVide, type LigneFormulaire } from "./utils";

interface TableauLignesProps {
  lignes: LigneFormulaire[];
  onChange: (lignes: LigneFormulaire[]) => void;
}

export function TableauLignes({ lignes, onChange }: TableauLignesProps) {
  const modifier = (
    id: string,
    champ: keyof Omit<LigneFormulaire, "id">,
    valeur: string,
  ) =>
    onChange(
      lignes.map((l) => (l.id === id ? { ...l, [champ]: valeur } : l)),
    );

  const champ =
    "w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-accent-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500";

  return (
    <div>
      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {lignes.map((ligne, index) => (
            <motion.li
              key={ligne.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE }}
              className="rounded-xl border border-ink-200 bg-ink-50 p-3"
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label
                    htmlFor={`${ligne.id}-description`}
                    className="block text-xs font-medium text-ink-600"
                  >
                    Description — ligne {index + 1}
                  </label>
                  <input
                    id={`${ligne.id}-description`}
                    className={`mt-1 ${champ}`}
                    value={ligne.description}
                    onChange={(e) =>
                      modifier(ligne.id, "description", e.target.value)
                    }
                    placeholder="Prestation, produit, référence…"
                  />
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor={`${ligne.id}-quantite`}
                    className="block text-xs font-medium text-ink-600"
                  >
                    Quantité
                  </label>
                  <input
                    id={`${ligne.id}-quantite`}
                    type="number"
                    step="any"
                    inputMode="decimal"
                    className={`mt-1 ${champ}`}
                    value={ligne.quantite}
                    onChange={(e) =>
                      modifier(ligne.id, "quantite", e.target.value)
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor={`${ligne.id}-pu`}
                    className="block text-xs font-medium text-ink-600"
                  >
                    Prix unitaire HT
                  </label>
                  <input
                    id={`${ligne.id}-pu`}
                    type="number"
                    step="any"
                    inputMode="decimal"
                    className={`mt-1 ${champ}`}
                    value={ligne.prix_unitaire_ht}
                    onChange={(e) =>
                      modifier(ligne.id, "prix_unitaire_ht", e.target.value)
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor={`${ligne.id}-tva`}
                    className="block text-xs font-medium text-ink-600"
                  >
                    TVA (%)
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      id={`${ligne.id}-tva`}
                      type="number"
                      step="any"
                      inputMode="decimal"
                      className={champ}
                      value={ligne.taux_tva}
                      onChange={(e) =>
                        modifier(ligne.id, "taux_tva", e.target.value)
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange(lignes.filter((l) => l.id !== ligne.id))
                      }
                      disabled={lignes.length === 1}
                      aria-label={`Supprimer la ligne ${index + 1}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-white text-ink-500 transition-colors duration-150 hover:text-red-600 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                    >
                      <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <button
        type="button"
        onClick={() => onChange([...lignes, ligneVide()])}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
      >
        <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" />
        Ajouter une ligne
      </button>

      <p className="mt-3 text-xs text-ink-500">
        Les totaux HT, TVA et TTC ne sont pas calculés dans le navigateur : ils
        sont établis par le serveur au moment de la génération du PDF.
      </p>
    </div>
  );
}
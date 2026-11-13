import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRightIcon, MoveHorizontalIcon } from "lucide-react";

import {
  ILLUSTRATIONS_AVANT_APRES,
  type CasAvantApres,
} from "../home_components/sections/illustrationsAvantApres";
import { tt } from '@/i18n/translate';

const EASE = [0.23, 1, 0.32, 1] as const;

interface AvantApresProps {
  /** Cas illustrés — par défaut ceux de data/illustrationsAvantApres.ts */
  cas?: CasAvantApres[];
  /** Position initiale du curseur de comparaison, en pourcentage. */
  positionInitiale?: number;
  /** Rappel optionnel : bouton d'appel à l'action sous les illustrations. */
  onEssayer?: () => void;
}

function borner(valeur: number): number {
  return Math.min(100, Math.max(0, valeur));
}

/** Un cas : photo à gauche, PDF à droite, révélé par la poignée. */
function CadreComparaison({
  cas,
  positionInitiale,
}: {
  cas: CasAvantApres;
  positionInitiale: number;
}) {
  const [position, setPosition] = useState(borner(positionInitiale));
  const [glisse, setGlisse] = useState(false);
  const cadre = useRef<HTMLDivElement>(null);

  const positionDepuisPointeur = useCallback((clientX: number) => {
    const rect = cadre.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(borner(((clientX - rect.left) / rect.width) * 100));
  }, []);

  useEffect(() => {
    if (!glisse) return;

    const bouger = (e: PointerEvent) => {
      e.preventDefault();
      positionDepuisPointeur(e.clientX);
    };
    const relacher = () => setGlisse(false);

    window.addEventListener("pointermove", bouger, { passive: false });
    window.addEventListener("pointerup", relacher);
    window.addEventListener("pointercancel", relacher);
    return () => {
      window.removeEventListener("pointermove", bouger);
      window.removeEventListener("pointerup", relacher);
      window.removeEventListener("pointercancel", relacher);
    };
  }, [glisse, positionDepuisPointeur]);

  const clavier = (e: React.KeyboardEvent) => {
    const pas = e.shiftKey ? 10 : 4;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPosition((p) => borner(p - pas));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPosition((p) => borner(p + pas));
    } else if (e.key === "Home") {
      e.preventDefault();
      setPosition(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setPosition(100);
    }
  };

  return (
    <div>
      <div
        ref={cadre}
        className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-xl bg-ink-100"
      >
        {/* APRÈS — plein cadre */}
        <img
          src={cas.apres.src}
          alt={cas.apres.alt}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* AVANT — recouvre la partie gauche */}
        <img
          src={cas.avant.src}
          alt={cas.avant.alt}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        />

        {/* Poignée */}
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-white"
          style={{ left: `${position}%` }}
          aria-hidden="true"
        />
        <div
          role="slider"
          tabIndex={0}
          aria-label={tt("Comparer la photo et le PDF généré — {{titre}}", { titre: cas.titre })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          aria-valuetext={`${Math.round(position)} % de la photo visible`}
          onKeyDown={clavier}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setGlisse(true);
          }}
          className={`absolute top-1/2 z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink-800 shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 ${
            glisse ? "cursor-grabbing" : "cursor-ew-resize"
          }`}
          style={{ left: `${position}%` }}
        >
          <MoveHorizontalIcon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <h3 className="mt-4 font-display text-lg leading-snug text-ink-900">
        {cas.titre}
      </h3>
      <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-600">
        {cas.resume}
      </p>
    </div>
  );
}

export function AvantApres({
  cas = ILLUSTRATIONS_AVANT_APRES,
  positionInitiale = 52,
  onEssayer,
}: AvantApresProps) {
  const piste = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const auDefilement = () => {
    const el = piste.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const allerA = (i: number) => {
    const el = piste.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  if (cas.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.3, ease: EASE }}
      aria-labelledby="avant-apres-titre"
    >
      <h2
        id="avant-apres-titre"
        className="font-display text-2xl leading-tight tracking-tight text-ink-900 md:text-3xl"
      >{tt("Ce que l'outil fait de votre photo")}</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-600">{tt("Faites défiler les exemples, puis glissez la poignée : à gauche la photo telle que vous l'envoyez, à droite le PDF que nos serveurs renvoient.")}</p>

      <div
        ref={piste}
        onScroll={auDefilement}
        className="mt-6 flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cas.map((c) => (
          <div key={c.id} className="w-full shrink-0 snap-center">
            <CadreComparaison cas={c} positionInitiale={positionInitiale} />
          </div>
        ))}
      </div>

      {cas.length > 1 && (
        <div className="mt-5 flex items-center gap-2">
          {cas.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => allerA(i)}
              aria-label={tt("Voir l'exemple : {{onglet}}", { onglet: c.onglet })}
              aria-current={i === index ? "true" : undefined}
              className={`h-1.5 rounded-full transition-[width,background-color] duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 ${
                i === index ? "w-6 bg-accent-600" : "w-1.5 bg-ink-300"
              }`}
            />
          ))}
        </div>
      )}

      {onEssayer && (
        <button
          type="button"
          onClick={onEssayer}
          className="btn-primary mt-6 inline-flex items-center gap-2"
        >{tt("Essayer avec ma facture")}<ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </motion.section>
  );
}
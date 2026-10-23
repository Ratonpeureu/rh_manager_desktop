import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  motionPresets,
  accentStyles,
} from "@/components/mascotte_rh/utils/motionPresets";
import type { MascotSituation } from "@/components/mascotte_rh/types/mascot";

type Taille = "xs" | "sm" | "md" | "lg";

const TAILLES: Record<Taille, string> = {
  xs: "h-10 w-10 rounded-lg",
  sm: "h-16 w-16 rounded-xl",
  md: "h-28 w-28 rounded-2xl",
  lg: "h-44 w-44 rounded-3xl md:h-56 md:w-56",
};

interface MascotteMorProps {
  /** Peut être `undefined` : le composant ne rend alors rien. */
  situation?: MascotSituation;
  taille?: Taille;
  /**
   * "loop"  -> animation permanente (héros, en-tête de calculateur)
   * "hover" -> animation pilotée par la variante "active" du parent
   *            (le parent doit porter initial="idle" whileHover="active")
   */
  mode?: "loop" | "hover";
  className?: string;
}

export function MascotteMor({
  situation,
  taille = "md",
  mode = "hover",
  className = "",
}: MascotteMorProps) {
  // Les hooks passent AVANT tout retour anticipé.
  const reduire = useReducedMotion();

  if (!situation?.image) {
    if (import.meta.env.DEV) {
      console.warn("[MascotteMor] prop `situation` absente ou invalide.", situation);
    }
    return null;
  }

  const preset = motionPresets[situation.motion];
  const accent = accentStyles[situation.accent];

  if (import.meta.env.DEV) {
    if (!preset) {
      console.warn(
        `[MascotteMor] motion "${situation.motion}" inconnu. ` +
          `Clés valides : ${Object.keys(motionPresets).join(", ")}`,
      );
    }
    if (!accent) {
      console.warn(
        `[MascotteMor] accent "${situation.accent}" inconnu. ` +
          `Clés valides : ${Object.keys(accentStyles).join(", ")}`,
      );
    }
  }

  const stage = accent?.stage ?? "bg-ink-100";
  const origine = preset?.origin ?? "center";

  const animationProps =
    reduire || !preset
      ? {}
      : mode === "loop"
        ? { animate: preset.animate, transition: preset.transition }
        : {
            variants: {
              idle: {},
              active: { ...preset.animate, transition: preset.transition },
            },
          };

  return (
    <div
      className={`${TAILLES[taille]} ${stage} shrink-0 overflow-hidden ring-1 ring-ink-200/70 ${className}`}
    >
      <motion.img
        src={situation.image}
        alt={situation.name ?? ""}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
        style={{ transformOrigin: origine }}
        {...animationProps}
      />
    </div>
  );
}
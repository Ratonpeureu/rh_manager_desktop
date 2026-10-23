import { useEffect } from "react";

const ATTR = "data-prerender-ready";
const SAFETY_TIMEOUT_MS = 8000;

type Options = {
  ready: boolean;
  failed?: boolean;
  safetyTimeoutMs?: number;
};

/**
 * Pose [data-prerender-ready] sur <html> quand la page est prête.
 * Retire l'attribut au démontage (obligatoire en SPA).
 */
export function usePrerenderReady({
  ready,
  failed = false,
  safetyTimeoutMs = SAFETY_TIMEOUT_MS,
}: Options) {
  useEffect(() => {
    const root = document.documentElement;
    root.removeAttribute(ATTR);

    let raf1 = 0;
    let raf2 = 0;

    const markReady = () => {
      // 2 frames : on laisse react-helmet-async écrire le <head> AVANT la capture
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => root.setAttribute(ATTR, "true"));
      });
    };

    if (ready || failed) {
      markReady();
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        root.removeAttribute(ATTR);
      };
    }

    const timer = window.setTimeout(markReady, safetyTimeoutMs);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      root.removeAttribute(ATTR);
    };
  }, [ready, failed, safetyTimeoutMs]);
}
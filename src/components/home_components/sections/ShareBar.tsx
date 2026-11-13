import { useEffect, useRef, useState } from "react";
import { Facebook, Linkedin, Twitter, Instagram, Check } from "lucide-react";
import { tt } from '@/i18n/translate';

type ShareBarVariant = "inline" | "rail";

export function ShareBar({
  url,
  titre,
  variant = "inline",
}: {
  url: string;
  titre: string;
  variant?: ShareBarVariant;
}) {
  const [copie, setCopie] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitre = encodeURIComponent(titre);

  const liens = [
    {
      nom: "Facebook",
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      nom: "LinkedIn",
      icon: Linkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      nom: "X",
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitre}`,
    },
  ];

  const copierLien = async () => {
    await navigator.clipboard.writeText(url);
    setCopie(true);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setCopie(false), 2000);
  };

  const boutonBase =
    "h-9 w-9 flex items-center justify-center rounded-full border border-ink-200 bg-white text-ink-500 hover:border-accent-500 hover:text-accent-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 transition-colors duration-150";

  const boutons = (
    <>
      {liens.map(({ nom, icon: Icon, href }) => (
        <a
          key={nom}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={tt("Partager sur {{nom}}", { nom })}
          title={tt("Partager sur {{nom}}", { nom })}
          className={boutonBase}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </a>
      ))}

      <button
        type="button"
        onClick={copierLien}
        aria-label={tt("Copier le lien (pour Instagram ou autre)")}
        title={tt("Copier le lien — utile pour Instagram")}
        className={`${boutonBase} ${copie ? "border-accent-500 text-accent-600" : ""}`}
      >
        {copie ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Instagram className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </>
  );

  if (variant === "rail") {
    return (
      <div className="sticky top-28 flex flex-col items-center gap-2">
        <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] uppercase tracking-[0.25em] font-semibold text-ink-400 mb-1">{tt("Partager")}</span>
        {boutons}
        <span
          aria-live="polite"
          className={`text-[10px] text-ink-500 text-center leading-tight transition-opacity duration-150 ${
            copie ? "opacity-100" : "opacity-0"
          }`}
        >{tt("Lien copié")}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 mt-10 pt-8 border-t border-ink-200">
      <span className="text-xs uppercase tracking-wider font-semibold text-ink-500">{tt("Partager")}</span>
      {boutons}
      <span
        aria-live="polite"
        className={`text-xs text-ink-500 transition-opacity duration-150 ${
          copie ? "opacity-100" : "opacity-0"
        }`}
      >{tt("Lien copié")}</span>
    </div>
  );
}
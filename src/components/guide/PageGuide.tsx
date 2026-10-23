import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ImageOff,
  PlayCircle,
  VideoOff,
  X,
} from "lucide-react";

export type GuideMedia = {
  image?: {
    src: string;
    alt: string;
  };
  video?: {
    src: string;
    title: string;
  };
};

export type GuideStep = {
  title: string;
  description: string;
};

export type PageGuideItem = {
  id: string;
  feature: string;
  title: string;
  description: string;
  icon?: LucideIcon;
  badge?: string;
  steps?: GuideStep[];
  media?: GuideMedia;
};

type GuideDropdownProps = {
  item: PageGuideItem;
  expanded: boolean;
  onToggle: () => void;
};

type PageGuideProps = {
  pageTitle: string;
  pageDescription: string;
  items: PageGuideItem[];
  buttonLabel?: string;
};

export function GuideDropdown({
  item,
  expanded,
  onToggle,
}: GuideDropdownProps) {
  const contentId = useId();
  const Icon = item.icon ?? BookOpen;
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const [videoUnavailable, setVideoUnavailable] = useState(false);

  useEffect(() => {
    setImageUnavailable(false);
    setVideoUnavailable(false);
  }, [item.id]);

  return (
    <article className="overflow-hidden rounded-xl border border-ink-200 bg-paper">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={contentId}
        className={[
          "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors",
          expanded ? "bg-accent-50/60" : "hover:bg-ink-50",
        ].join(" ")}
      >
        <span
          className={[
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
            expanded
              ? "border-accent-400 bg-accent-400 text-ink-900 shadow-flat"
              : "border-ink-200 bg-ink-50 text-ink-600",
          ].join(" ")}
        >
          <Icon className="h-4 w-4" strokeWidth={2.3} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
            {item.feature}
          </span>

          <span className="block text-[13px] font-bold text-ink-900">
            {item.title}
          </span>
        </span>

        {item.badge && (
          <span className="hidden rounded-md border border-accent-300 bg-accent-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-accent-800 sm:inline-flex">
            {item.badge}
          </span>
        )}

        <ChevronDown
          className={[
            "h-4 w-4 shrink-0 text-ink-500 transition-transform duration-200",
            expanded ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-ink-200 px-4 py-4">
              {item.badge && (
                <span className="mb-3 inline-flex rounded-md border border-accent-300 bg-accent-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-accent-800 sm:hidden">
                  {item.badge}
                </span>
              )}

              <p className="text-[12px] leading-relaxed text-ink-600">
                {item.description}
              </p>

              {item.steps && item.steps.length > 0 && (
                <section className="mt-5" aria-label={`Étapes : ${item.title}`}>
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
                    Étapes
                  </p>

                  <ol className="space-y-3">
                    {item.steps.map((step, index) => (
                      <li key={`${item.id}-${step.title}`} className="flex gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-400 text-[10px] font-black text-ink-900 shadow-flat">
                          {index + 1}
                        </span>

                        <div className="min-w-0">
                          <h4 className="text-[12px] font-bold text-ink-900">
                            {step.title}
                          </h4>

                          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-600">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {item.media?.image && (
                <section className="mt-5">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
                    Illustration
                  </p>

                  <div className="overflow-hidden rounded-lg border border-ink-200 bg-ink-50">
                    {!imageUnavailable ? (
                      <img
                        src={item.media.image.src}
                        alt={item.media.image.alt}
                        className="block w-full object-cover"
                        onError={() => setImageUnavailable(true)}
                      />
                    ) : (
                      <div className="flex min-h-28 items-center justify-center gap-2 px-4 py-6 text-center text-ink-500">
                        <ImageOff className="h-5 w-5 shrink-0" />
                        <span className="text-[11px]">
                          Illustration non disponible.
                        </span>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {item.media?.video && (
                <section className="mt-5">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
                    Démonstration vidéo
                  </p>

                  <div className="overflow-hidden rounded-lg border border-ink-200 bg-ink-900">
                    {!videoUnavailable ? (
                      <video
                        controls
                        preload="metadata"
                        className="block w-full"
                        onError={() => setVideoUnavailable(true)}
                      >
                        <source src={item.media.video.src} />
                        Votre navigateur ne peut pas lire cette vidéo.
                      </video>
                    ) : (
                      <div className="flex min-h-28 items-center justify-center gap-2 px-4 py-6 text-center text-ink-300">
                        <VideoOff className="h-5 w-5 shrink-0" />
                        <span className="text-[11px]">
                          Vidéo non disponible.
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-500">
                    <PlayCircle className="h-3.5 w-3.5 text-accent-700" />
                    {item.media.video.title}
                  </p>
                </section>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

export function PageGuide({
  pageTitle,
  pageDescription,
  items,
  buttonLabel = "Guide",
}: PageGuideProps) {
  const [open, setOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    window.setTimeout(() => closeButtonRef.current?.focus(), 0);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const openGuide = () => {
    setExpandedId((current) => current ?? items[0]?.id ?? null);
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={openGuide}
        className="fixed bottom-6 right-6 z-[8000] inline-flex items-center gap-2 rounded-full border-2 border-accent-500 bg-accent-400 px-4 py-2.5 text-[13px] font-bold text-ink-900 shadow-raise transition-all hover:-translate-y-0.5 hover:shadow-raise-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-600 focus-visible:ring-offset-2"
        aria-label={`Ouvrir le guide : ${pageTitle}`}
      >
        <BookOpen className="h-4 w-4" strokeWidth={2.5} />
        {buttonLabel}

        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink-900 px-1 text-[10px] font-black text-white">
          {items.length}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[9000] flex justify-end">
            <motion.div
              className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`Guide : ${pageTitle}`}
              className="relative flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-ink-200 bg-paper shadow-raise-lg"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 34 }}
            >
              <header className="shrink-0 border-b border-ink-200 bg-ink-50/80 px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-400 text-ink-900 shadow-flat">
                    <BookOpen className="h-5 w-5" strokeWidth={2.4} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">
                      Guide de la page
                    </p>

                    <h2 className="mt-0.5 text-[18px] font-black tracking-tight text-ink-900">
                      {pageTitle}
                    </h2>

                    <p className="mt-1 text-[12px] leading-relaxed text-ink-600">
                      {pageDescription}
                    </p>
                  </div>

                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
                    aria-label="Fermer le guide"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-ink-200 pt-3">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-400 text-[10px] font-black text-ink-900">
                    {items.length}
                  </span>

                  <p className="text-[11px] font-semibold text-ink-600">
                    {items.length > 1
                      ? `${items.length} tutoriels disponibles`
                      : "1 tutoriel disponible"}
                  </p>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-ink-300 bg-ink-50 px-4 py-8 text-center">
                    <BookOpen className="mx-auto h-6 w-6 text-ink-400" />
                    <p className="mt-2 text-[12px] font-semibold text-ink-700">
                      Aucun tutoriel disponible
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((item) => (
                      <GuideDropdown
                        key={item.id}
                        item={item}
                        expanded={expandedId === item.id}
                        onToggle={() => {
                          setExpandedId((current) =>
                            current === item.id ? null : item.id,
                          );
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <footer className="shrink-0 border-t border-ink-200 bg-ink-50/80 px-5 py-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <p className="text-[11px] leading-relaxed text-emerald-800">
                    Consultez les tutoriels selon vos besoins. Les actions et
                    fonctionnalités de la page restent disponibles normalement.
                  </p>
                </div>
              </footer>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
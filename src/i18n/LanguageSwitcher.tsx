import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANGUAGES } from './config';
import { currentLang, setLanguage } from './index';
import { tt } from './translate';

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cur = currentLang();

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button" aria-haspopup="menu" aria-expanded={open} aria-label={tt('Changer de langue')}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 text-xs font-semibold text-ink-700 hover:bg-ink-50"
      >
        <Globe className="h-4 w-4" aria-hidden="true" />
        {!compact && <span>{LANGUAGES.find((l) => l.code === cur)?.native}</span>}
        <span className="font-mono uppercase text-ink-500">{cur}</span>
      </button>

      {open && (
        <ul role="menu" className="absolute end-0 z-50 mt-2 w-52 overflow-hidden rounded-xl border border-ink-200 bg-white p-1 shadow-raise-lg">
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button
                type="button" role="menuitemradio" aria-checked={l.code === cur} lang={l.code} dir={l.dir}
                onClick={() => setLanguage(l.code)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm text-ink-800 hover:bg-ink-50"
              >
                {l.native}
                {l.code === cur && <Check className="h-4 w-4 text-accent-600" aria-hidden="true" />}
              </button>
            </li>
          ))}
          <li className="border-t border-ink-100 px-3 py-2 text-[11px] text-ink-500">{tt('Traductions générées par IA')}</li>
        </ul>
      )}
    </div>
  );
}
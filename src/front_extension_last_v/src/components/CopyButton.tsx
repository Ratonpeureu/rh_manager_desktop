import React, { useEffect, useState } from 'react';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { tt } from '@/i18n/translate';

interface CopyButtonProps {
  value: string;
  label?: string;
  accent?: string;
}

export function CopyButton({ value, label = 'Copier', accent }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label || tt("Copier")}
      className="inline-flex items-center gap-1.5 rounded-lg border border-ash-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ash-700 transition-colors duration-150 ease-out hover:bg-ash-100"
      style={copied && accent ? { borderColor: accent, color: accent } : undefined}>
      {copied ?
      <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" /> :

      <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
      }
      {copied ? tt("Copié") : label}
    </button>);

}
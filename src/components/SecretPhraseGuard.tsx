import { useState, useEffect } from 'react';
import { setSecretPhrase } from '@/lib/api';
import { Shield, X } from 'lucide-react';
import { tt } from '@/i18n/translate';

export function SecretPhraseGuard() {
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const handler = () => setVisible(true);
    window.addEventListener('secret-phrase-required', handler);
    return () => window.removeEventListener('secret-phrase-required', handler);
  }, []);

  const handleSubmit = () => {
    if (!value.trim()) {
      setError(tt("La phrase secrète est obligatoire"));
      return;
    }
    setSecretPhrase(value.trim());
    setVisible(false);
    setValue('');
    setError('');
  };

  const handleCancel = () => {
    setSecretPhrase(null);          // null = annulation → rejet des promesses en attente
    setVisible(false);
    setValue('');
    setError('');
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-ink-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-lg bg-accent-100 flex items-center justify-center">
            <Shield className="h-5 w-5 text-accent-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink-900">{tt("Action sécurisée")}</h2>
            <p className="text-sm text-ink-500">{tt("Veuillez saisir votre phrase secrète pour continuer.")}</p>
          </div>
        </div>

        <input
          type="password"
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(''); }}
          placeholder={tt("Phrase secrète")}
          className="input-base w-full font-mono"
          autoFocus
        />
        {error && <p className="text-xs text-danger mt-2">{error}</p>}

        <div className="flex justify-end gap-3 mt-6">
          <button onClick={handleCancel} className="btn-ghost">
            <X className="h-4 w-4" />{" "}{tt("Annuler")}</button>
          <button onClick={handleSubmit} className="btn-accent">{tt("Valider")}</button>
        </div>
      </div>
    </div>
  );
}
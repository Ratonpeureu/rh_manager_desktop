import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Mail, Shield, Key, Loader2, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { forgotPasswordCheck, resetPasswordViaSecretPhrase, resetPasswordViaRecoveryKey } from '@/lib/api';
import toast from 'react-hot-toast';

type Step = 'email' | 'choose-method' | 'secret-phrase' | 'recovery-key' | 'success';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [secretPhrase, setSecretPhrase] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleEmailCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Veuillez saisir votre adresse email');
      return;
    }
    setBusy(true);
    try {
      await forgotPasswordCheck(email.trim());
      // La réponse est volontairement identique quel que soit l'existence du compte.
      // On passe à l'étape suivante dans tous les cas (anti‑énumération).
      setStep('choose-method');
    } catch (err: any) {
      toast.error(err?.message || 'Erreur réseau');
    } finally {
      setBusy(false);
    }
  };

  const handleResetViaSecretPhrase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretPhrase.trim()) {
      toast.error('La phrase secrète est obligatoire');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error('Le nouveau mot de passe doit comporter au moins 6 caractères');
      return;
    }
    setBusy(true);
    try {
      const res = await resetPasswordViaSecretPhrase(email.trim(), secretPhrase.trim(), newPassword);
      toast.success(res?.message || 'Mot de passe réinitialisé');
      setSuccessMessage(res?.message || 'Votre mot de passe a été modifié avec succès.');
      setStep('success');
    } catch (err: any) {
      toast.error(err?.message || 'Échec de la réinitialisation');
    } finally {
      setBusy(false);
    }
  };

  const handleResetViaRecoveryKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryKey.trim()) {
      toast.error('La clé de récupération est obligatoire');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      toast.error('Le nouveau mot de passe doit comporter au moins 6 caractères');
      return;
    }
    setBusy(true);
    try {
      const res = await resetPasswordViaRecoveryKey(email.trim(), recoveryKey.trim(), newPassword);
      toast.success(res?.message || 'Mot de passe réinitialisé');
      setSuccessMessage(
        res?.message
          ? `${res.message}${res.recovery_keys_remaining !== undefined ? ` (${res.recovery_keys_remaining} clé(s) restante(s))` : ''}`
          : 'Votre mot de passe a été modifié avec succès.'
      );
      setStep('success');
    } catch (err: any) {
      toast.error(err?.message || 'Échec de la réinitialisation');
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => {
    if (step === 'choose-method') setStep('email');
    else if (step === 'secret-phrase' || step === 'recovery-key') setStep('choose-method');
    else navigate('/login');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-ink-50">
      {/* Volet éditorial (identique à Login) */}
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-white border-r border-ink-200 relative">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-accent-500 flex items-center justify-center rounded-sm">
            <span className="font-serif italic text-ink-900 text-base leading-none">e</span>
          </div>
          <div className="text-sm font-medium tracking-tight text-ink-900">EmploiDakar</div>
        </div>

        <div className="max-w-md">
          <div className="label-micro text-ink-500 mb-4">Récupération de compte</div>
          <p className="font-serif text-3xl leading-tight text-ink-900">
            Réinitialisez votre <span className="italic text-accent-600">mot de passe</span> en
            toute sécurité.
          </p>
          <div className="mt-6 h-0.5 w-12 bg-accent-500" />
          <p className="mt-6 text-sm text-ink-500 leading-relaxed">
            Vous pouvez utiliser votre phrase secrète ou une clé de récupération pour retrouver
            l’accès à votre espace RH.
          </p>
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-400">
          <span>v4.0.0 — EmploiDakar Backend</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </aside>

      {/* Formulaire */}
      <main className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm animate-slide-up">
          {step !== 'success' && (
            <button onClick={goBack} className="inline-flex items-center gap-2 text-xs text-ink-500 hover:text-ink-800 mb-6 transition-colors">
              <ArrowLeft size={14} />
              Retour
            </button>
          )}

          {/* Étape 1 : Email */}
          {step === 'email' && (
            <>
              <div className="label-micro text-ink-500 mb-3">Mot de passe oublié</div>
              <h1 className="font-serif text-3xl tracking-tight text-ink-900 leading-tight">
                Saisissez votre <span className="italic text-accent-600">email</span>
              </h1>
              <p className="text-sm text-ink-500 mt-2 mb-8">
                Nous vérifierons que vous pouvez réinitialiser votre mot de passe.
              </p>

              <form onSubmit={handleEmailCheck} className="space-y-5">
                <Field label="Adresse email professionnelle" required>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@entreprise.com"
                    autoComplete="email"
                  />
                </Field>

                <Button type="submit" variant="accent" loading={busy} className="w-full">
                  Continuer
                  <ArrowRight size={14} />
                </Button>
              </form>
            </>
          )}

          {/* Étape 2 : Choix de la méthode */}
          {step === 'choose-method' && (
            <>
              <div className="label-micro text-ink-500 mb-3">Choisissez une méthode</div>
              <h1 className="font-serif text-3xl tracking-tight text-ink-900 leading-tight">
                Réinitialiser votre <span className="italic text-accent-600">mot de passe</span>
              </h1>
              <p className="text-sm text-ink-500 mt-2 mb-8">
                Sélectionnez la méthode que vous souhaitez utiliser pour continuer.
              </p>

              <div className="space-y-4">
                <button
                  onClick={() => setStep('secret-phrase')}
                  className="panel panel-hover w-full p-4 flex items-center gap-4 text-left"
                >
                  <div className="w-12 h-12 rounded-lg bg-accent-100 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-accent-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink-800">Via la phrase secrète</p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Utilisez la phrase secrète définie lors de votre inscription.
                    </p>
                  </div>
                  <ArrowRight className="ml-auto w-4 h-4 text-ink-400" />
                </button>

                <button
                  onClick={() => setStep('recovery-key')}
                  className="panel panel-hover w-full p-4 flex items-center gap-4 text-left"
                >
                  <div className="w-12 h-12 rounded-lg bg-accent-100 flex items-center justify-center">
                    <Key className="w-6 h-6 text-accent-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink-800">Via une clé de récupération</p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Utilisez l’une des 8 clés de récupération générées lors de la création du compte.
                    </p>
                  </div>
                  <ArrowRight className="ml-auto w-4 h-4 text-ink-400" />
                </button>
              </div>
            </>
          )}

          {/* Méthode A : Phrase secrète */}
          {step === 'secret-phrase' && (
            <>
              <div className="label-micro text-ink-500 mb-3">Phrase secrète</div>
              <h1 className="font-serif text-3xl tracking-tight text-ink-900 leading-tight">
                Saisissez votre <span className="italic text-accent-600">phrase</span>
              </h1>
              <p className="text-sm text-ink-500 mt-2 mb-8">
                Vous devez renseigner la phrase secrète associée à votre compte.
              </p>

              <form onSubmit={handleResetViaSecretPhrase} className="space-y-5">
                <Field label="Phrase secrète" required>
                  <Input
                    type="password"
                    required
                    value={secretPhrase}
                    onChange={(e) => setSecretPhrase(e.target.value)}
                    placeholder="Votre phrase secrète"
                  />
                </Field>

                <Field label="Nouveau mot de passe (min. 6 caractères)" required>
                  <Input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </Field>

                <Button type="submit" variant="accent" loading={busy} className="w-full">
                  Réinitialiser le mot de passe
                </Button>
              </form>
            </>
          )}

          {/* Méthode B : Clé de récupération */}
          {step === 'recovery-key' && (
            <>
              <div className="label-micro text-ink-500 mb-3">Clé de récupération</div>
              <h1 className="font-serif text-3xl tracking-tight text-ink-900 leading-tight">
                Saisissez votre <span className="italic text-accent-600">clé</span>
              </h1>
              <p className="text-sm text-ink-500 mt-2 mb-8">
                Renseignez une clé de récupération valide (format XXXX-XXXX-XXXX).
              </p>

              <form onSubmit={handleResetViaRecoveryKey} className="space-y-5">
                <Field label="Clé de récupération" required>
                  <Input
                    type="text"
                    required
                    value={recoveryKey}
                    onChange={(e) => setRecoveryKey(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14))}
                    placeholder="XXXX-XXXX-XXXX"
                    className="font-mono text-center tracking-[.25em]"
                  />
                </Field>

                <Field label="Nouveau mot de passe (min. 6 caractères)" required>
                  <Input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </Field>

                <Button type="submit" variant="accent" loading={busy} className="w-full">
                  Réinitialiser le mot de passe
                </Button>
              </form>
            </>
          )}

          {/* Succès */}
          {step === 'success' && (
            <div className="text-center">
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-accent-100 border border-accent-200 shadow-raise mb-6">
                <CheckCircle2 className="w-8 h-8 text-accent-600" />
              </div>
              <h1 className="font-serif text-2xl text-ink-900 leading-tight">
                Mot de passe <span className="italic text-accent-600">réinitialisé</span>
              </h1>
              <p className="text-sm text-ink-500 mt-3 mb-8">{successMessage}</p>
              <Link
                to="/login"
                className="btn-accent inline-flex items-center gap-2"
              >
                <ArrowRight size={14} />
                Se connecter
              </Link>
            </div>
          )}

          {/* Lien pour créer un compte (identique à Login) */}
          <div className="mt-10 pt-6 border-t border-ink-200 text-center text-xs text-ink-500">
            Pas encore de compte ?{' '}
            <Link
              to="/signup"
              className="text-ink-900 hover:text-accent-700 font-medium border-b border-dashed border-ink-300 hover:border-accent-500 pb-px transition-colors"
            >
              Créer une entreprise
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Field  } from '@/components/ui/Field';
import { authLogin } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { tt } from '@/i18n/translate';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [searchParams] = useSearchParams();
  useEffect(() => {
    const reason = searchParams.get('reason');
    if (reason === 'expired') {
      toast(tt("Session expirée — veuillez vous reconnecter."), {
        id: 'session-expired',
        icon: '🕐',
        duration: 6000,
      });
      // Nettoyer l'URL sans recharger (évite le toast au refresh)
      window.history.replaceState({}, '', '/login');
    }
  }, []);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await authLogin({ email, password });
      const tok = res?.token || res?.access_token;
      const ent =
        res?.entreprise ||
        (res?.entreprise_id
          ? { id: res.entreprise_id, email, nom: res?.nom,rhEmail: res?.rh_email || undefined }
          : null);
      if (tok && ent) setAuth(tok, ent);
      toast.success(tt("Connecté"));
      navigate('/app');
    } catch (err: any) {
      toast.error(err.message || tt("Échec de la connexion"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-ink-50">
      {/* Volet éditorial */}
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-white border-e border-ink-200 relative">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-accent-500 flex items-center justify-center rounded-sm">
            <span className="font-serif italic text-ink-900 text-base leading-none">{tt("RH")}</span>
          </div>
          <div className="text-sm font-medium tracking-tight text-ink-900">{tt("RH_Manager")}</div>
        </div>

        <div className="max-w-md">
          <div className="label-micro text-ink-500 mb-4">{tt("Plateforme RH")}</div>
          <p className="font-serif text-3xl leading-tight text-ink-900">{tt("Gérez votre")}{" "}<span className="italic text-accent-600">personnel</span>{tt(", managez les")}{" "}<span className="italic text-accent-600">{tt("demandes(conges,absences ..)")}{" "}</span> et {' '}
            <span className="italic text-accent-600">{tt("gerer le pai et les bulletins")}{" "}</span>{" "}{tt("en un seul endroit.")}</p>
          <div className="mt-6 h-0.5 w-12 bg-accent-500" />
          <p className="mt-6 text-sm text-ink-500 leading-relaxed">{tt("Importez vos employés, suivez la présence en temps réel, creer vos regime de paiement Messagerie interne chiffre de bout en bout . Gestion formaulaire et archivage avance")}</p>
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-400">
          <span>{tt("RH_Manager")}</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </aside>

      {/* Formulaire */}
      <main className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm animate-slide-up">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="h-8 w-8 bg-accent-500 flex items-center justify-center rounded-sm">
              <span className="font-serif italic text-ink-900 text-base leading-none">{tt("RH")}</span>
            </div>
            <div className="text-sm font-medium tracking-tight text-ink-900">{tt("RH_Manager")}</div>
          </div>

          <div className="label-micro text-ink-500 mb-3">{tt("Connexion")}</div>
          <h1 className="font-serif text-3xl tracking-tight text-ink-900 leading-tight">{tt("Accédez à votre")}{" "}<span className="italic text-accent-600">espace</span>
          </h1>
          <p className="text-sm text-ink-500 mt-2 mb-8">{tt("Saisissez vos identifiants pour continuer.")}</p>

          <form onSubmit={submit} className="space-y-5">
            <Field label={tt("Email professionnel")} required>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@entreprise.com"
                autoComplete="email"
              />
            </Field>

            <Field label={tt("Mot de passe")} required>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </Field>

            <div className="flex justify-end -mt-1">
              <Link
                to="/forgot_password"
                className="text-xs text-ink-500 hover:text-accent-700 border-b border-dashed border-ink-300 hover:border-accent-500 pb-px transition-colors"
              >{tt("Mot de passe oublié ?")}</Link>
            </div>

            <Button type="submit" variant="accent" loading={busy} className="w-full mt-2">{tt("Se connecter")}<ArrowRight size={14} />
            </Button>
          </form>

          <div className="mt-10 pt-6 border-t border-ink-200 text-center text-xs text-ink-500">{tt("Pas encore de compte ?")}{" "}<Link
              to="/signup"
              className="text-ink-900 hover:text-accent-700 font-medium border-b border-dashed border-ink-300 hover:border-accent-500 pb-px transition-colors"
            >{tt("Créer une entreprise")}</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
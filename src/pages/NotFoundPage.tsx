import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-ink-50">
      <div className="w-full max-w-md animate-fade-in">
        {/* Numéro 404 éditorial */}
        <div className="relative mb-8">
          <div className="font-serif text-[160px] leading-none tracking-tight text-ink-900 select-none">
            4<span className="italic text-accent-500">0</span>4
          </div>
          <div className="absolute -bottom-2 left-0 h-0.5 w-16 bg-accent-500" />
        </div>

        <div className="label-micro text-ink-500 mb-3">Erreur</div>
        <h1 className="font-serif text-2xl tracking-tight text-ink-900 leading-tight">
          Cette page n'existe <span className="italic text-accent-600">pas</span>.
        </h1>
        <p className="mt-3 text-sm text-ink-500 leading-relaxed">
          L'adresse demandée a peut-être été déplacée, supprimée, ou n'a jamais existé.
          Retournez à l'accueil pour continuer.
        </p>

        <div className="mt-8 flex items-center gap-3">
          <Button asChild variant="accent">
            <Link to="/">
              <ArrowLeft size={14} />
              Retour à l'accueil
            </Link>
          </Button>
          <button
            onClick={() => window.history.back()}
            className="text-sm text-ink-500 hover:text-accent-700 border-b border-dashed border-ink-300 hover:border-accent-500 pb-px transition-colors"
          >
            Page précédente
          </button>
        </div>
      </div>
    </div>
  );
}
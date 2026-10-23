import React from 'react';
import '@/abonnement/src/abonnement.css'; 
import { Link } from 'react-router-dom';
import { XCircle, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export default function PaypalCancelPage() {
  return (
    <div className="abonnement-scope min-h-[70vh] flex items-center justify-center animate-fade-in">
      <div className="max-w-md w-full">
        <div className="relative overflow-hidden rounded-3xl border border-ink-200/70 bg-paper shadow-raise-lg">
          <div
            className="pointer-events-none absolute -top-32 -right-20 w-[420px] h-[420px] rounded-full opacity-30 blur-3xl"
            style={{ background: 'radial-gradient(circle, #A8A29E66 0%, transparent 60%)' }}
          />
          <div className="pointer-events-none absolute inset-0 bg-dotted opacity-30" />
          <div className="relative p-8 text-center">
            <div className="inline-flex w-20 h-20 rounded-full items-center justify-center mb-5 animate-scale-in bg-ink-100">
              <XCircle className="w-10 h-10 text-ink-500" strokeWidth={2.2} />
            </div>
            <Badge tone="neutral" className="mb-3">
              Paiement annulé
            </Badge>
            <h2 className="font-display text-3xl font-black text-ink-900">Aucune transaction</h2>
            <p className="mt-2 text-ink-500 max-w-sm mx-auto">
              Vous avez annulé le paiement avant sa finalisation. Aucun montant n'a été débité.
              Vous pouvez réessayer quand vous le souhaitez.
            </p>
            <div className="mt-6 flex gap-2 justify-center">
              <Link to="/app/abonnement/upgrade">
                <Button variant="accent" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Reprendre le paiement
                </Button>
              </Link>
              <Link to="/app/abonnement">
                <Button variant="ghost" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                  Mon abonnement
                </Button>
              </Link>
            </div>
            <div className="mt-6 pt-6 border-t border-ink-200/60 flex items-center justify-center gap-2 text-[11px] text-ink-500">
              <Sparkles className="w-3 h-3 text-accent-600" />
              Vous pouvez aussi régler par virement bancaire.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
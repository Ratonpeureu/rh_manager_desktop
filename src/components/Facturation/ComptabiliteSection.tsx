import { useState } from 'react';
import { BookOpen, Calculator, Clock4, FileBarChart, LineChart, PenLine, Scale, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Loading';
import { comptaInit, comptaPlan, comptaRejouer } from '@/lib/api_routes/compta_api';
import type { Tiers } from '@/lib/api_routes/facturation_api';
import { useAsync } from './ui';
import { BalanceView, GrandLivreView, JournalView } from './ComptaLivres';
import { BalanceAgeeView, EtatsView } from './ComptaEtats';
import { PrevisionsView } from './ComptaPrevisions';
import { SaisieView } from './ComptaSaisie';
import { tt } from '@/i18n/translate';

const VIEWS = [
  { k: 'etats', l: tt("États financiers"), i: FileBarChart }, { k: 'journal', l: tt("Journaux"), i: BookOpen }, { k: 'gl', l: tt("Grand livre"), i: Search },
  { k: 'balance', l: tt("Balance"), i: Scale }, { k: 'agee', l: tt("Balance âgée"), i: Clock4 }, { k: 'prev', l: tt("Prévisions"), i: LineChart }, { k: 'saisie', l: tt("Saisie & admin"), i: PenLine },
] as const;

export function ComptabiliteSection({ tiers }: { tiers: Tiers[] }) {
  const [view, setView] = useState<(typeof VIEWS)[number]['k']>('etats');
  const [busy, setBusy] = useState(false);
  const plan = useAsync(() => comptaPlan().catch(() => []), []);
  const needInit = !plan.loading && (!plan.data || plan.data.length === 0);

  const init = async () => {
    setBusy(true);
    try { await comptaInit(); const r = await comptaRejouer(); toast.success(tt("Comptabilité initialisée — {{comptabilisees}} facture(s) reprise(s)", { comptabilisees: r.comptabilisees })); plan.reload(); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur")); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      {needInit && (
        <div className="panel p-5 flex items-center gap-4 flex-wrap border-accent-300" style={{ background: 'linear-gradient(135deg,#FFFDF2,#FFF8D6)' }}>
          <div className="h-11 w-11 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: 'linear-gradient(135deg,#FFE26B,#F5C518)' }}><Calculator className="h-5 w-5" /></div>
          <div className="flex-1 min-w-[260px]"><div className="font-display text-lg text-ink-900">{tt("Initialiser la comptabilité")}</div><p className="text-sm text-ink-600">{tt("Crée le plan comptable SYSCOHADA et les journaux, puis comptabilise automatiquement les factures déjà validées.")}</p></div>
          <Button onClick={init} disabled={busy} className="btn-accent">{busy ? <Spinner className="h-4 w-4" /> : <Calculator className="h-4 w-4" />}{" "}{tt("Initialiser maintenant")}</Button>
        </div>
      )}
      <div className="panel p-2 flex flex-wrap gap-1">
        {VIEWS.map((v) => (
          <button key={v.k} onClick={() => setView(v.k)} className="inline-flex items-center gap-2 px-3 h-10 rounded-md text-sm font-semibold transition-all"
            style={{ background: view === v.k ? 'linear-gradient(135deg,#FFFDF2,#FFF8D6)' : 'transparent', border: view === v.k ? '1px solid #F5C518' : '1px solid transparent', color: view === v.k ? '#0F0E0A' : '#494638' }}>
            <v.i className="h-4 w-4" strokeWidth={2.3} />{v.l}
          </button>
        ))}
      </div>
      {view === 'etats' && <EtatsView />}
      {view === 'journal' && <JournalView tiers={tiers} />}
      {view === 'gl' && <GrandLivreView tiers={tiers} plan={plan.data ?? []} />}
      {view === 'balance' && <BalanceView />}
      {view === 'agee' && <BalanceAgeeView />}
      {view === 'prev' && <PrevisionsView />}
      {view === 'saisie' && <SaisieView plan={plan.data ?? []} onChanged={plan.reload} />}
    </div>
  );
}
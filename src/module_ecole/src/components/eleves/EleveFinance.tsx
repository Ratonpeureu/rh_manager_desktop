import React from "react";
import { BanknoteIcon, WalletCardsIcon } from "lucide-react";
import {
  enregistrerPaiement,
  enregistrerPaiementAvecCredit,
  getSituationFinanciereComplete,
  listerMouvementsCredit,
} from "../../lib/api_ecole";
import { useTick } from "../../hooks/useAsync";
import { paiementFields } from "../../data/fields/eleves";
import { AsyncBlock } from "../data/AsyncBlock";
import { MiniTable } from "../data/MiniTable";
import { StatGrid } from "../data/StatGrid";
import { EmptyState } from "../data/States";
import { FormAction } from "../form/FormAction";
import { Section } from "../layout/Section";
import { CommandBar, Stagger, StaggerItem } from "./EleveMotion";
import { arr, formatMoney, num } from "../../utils/format";
import { tt } from '@/i18n/translate';

export function EleveFinance({ eleveId }: { eleveId: string }) {
  const [tick, bump] = useTick();

  return (
    <Stagger className="space-y-5">
      <StaggerItem>
        <CommandBar hint={tt("Les montants sont répartis par le serveur sur les échéances")}>
          <FormAction
            label={tt("Encaisser un paiement")}
            icon={BanknoteIcon}
            size="sm"
            variant="primary"
            description={tt("Le montant est réparti automatiquement sur les échéances dues.")}
            fields={paiementFields()}
            onSubmit={(b) => enregistrerPaiement({ ...b, eleve_id: eleveId })}
            successMessage="Paiement enregistré"
            showResult
            onDone={bump}
          />
          <FormAction
            label={tt("Paiement avec avoir")}
            icon={WalletCardsIcon}
            size="sm"
            description={tt("Tout excédent est conservé comme avoir au profit de l'élève.")}
            fields={paiementFields()}
            onSubmit={(b) => enregistrerPaiementAvecCredit({ ...b, eleve_id: eleveId })}
            successMessage="Paiement enregistré"
            showResult
            onDone={bump}
          />
        </CommandBar>
      </StaggerItem>

      <AsyncBlock load={() => getSituationFinanciereComplete(eleveId)} deps={[eleveId, tick]}>
        {(s) => (
          <div className="space-y-5">
            <StaggerItem>
              <StatGrid
                items={[
                  { label: tt("Total dû"), value: formatMoney(s.total_du_fcfa) },
                  { label: tt("Total payé"), value: formatMoney(s.total_paye_fcfa), tone: "success" },
                  {
                    label: tt("Reste à payer"),
                    value: formatMoney(s.solde_restant_fcfa),
                    tone: (num(s.solde_restant_fcfa) ?? 0) > 0 ? "danger" : "default",
                  },
                  { label: tt("Avoir disponible"), value: formatMoney(s.solde_credit_fcfa), tone: "accent" },
                ]}
              />
            </StaggerItem>

            <StaggerItem>
              <Section title={tt("Échéancier")}>
                {arr(s.echeances).length ? (
                  <MiniTable rows={arr(s.echeances)} />
                ) : (
                  <EmptyState compact title={tt("Aucune échéance")} />
                )}
              </Section>
            </StaggerItem>
          </div>
        )}
      </AsyncBlock>

      <StaggerItem>
        <Section title={tt("Mouvements d'avoir")}>
          <AsyncBlock
            load={() => listerMouvementsCredit(eleveId)}
            deps={[eleveId, tick]}
            empty={<EmptyState compact title={tt("Aucun mouvement")} />}
          >
            {(rows) => <MiniTable rows={rows} />}
          </AsyncBlock>
        </Section>
      </StaggerItem>
    </Stagger>
  );
}
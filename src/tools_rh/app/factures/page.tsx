import DocumentsPage from '@/tools_rh/components/documents-page'
import { tt } from '@/i18n/translate';

export default function FacturesPage() {
  return <DocumentsPage filterType="facture" title={tt("Factures")} subtitle={tt("Gérez vos factures fournisseurs et prestataires")} />
}

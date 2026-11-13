import DocumentsPage from '@/tools_rh/components/documents-page'
import { tt } from '@/i18n/translate';

export default function PayesPage() {
  return <DocumentsPage filterType="paye" title={tt("Fiches de paie")} subtitle={tt("Gérez les bulletins de salaire")} />
}

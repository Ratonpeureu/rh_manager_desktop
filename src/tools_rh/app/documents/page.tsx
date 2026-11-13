import DocumentsPage from '@/tools_rh/components/documents-page'
import { tt } from '@/i18n/translate';

export default function AllDocumentsPage() {
  return <DocumentsPage title={tt("Tous les documents")} subtitle={tt("Gérez l'ensemble de vos documents")} />
}

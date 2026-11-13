import DocumentsPage from '@/tools_rh/components/documents-page'
import { tt } from '@/i18n/translate';

export default function CVPage() {
  return <DocumentsPage filterType="cv" title={tt("CV & Candidats")} subtitle={tt("Gérez les CV et dossiers de candidature")} />
}

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Upload,
  Download,
  FileSpreadsheet,
  Bot,
  Lock,
  ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { downloadEmployesTest, triggerBlobDownload } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { PageHeader } from '@/components/Helper'

import fichierEmpImg from '@/assets/fichier_emp.webp'
import importBtnImg from '@/assets/import_btn.webp'
import iaChatImg from '@/assets/ia_chat.webp'

/* ════════════════════════════════════════════════════════════════════════
   HOME — Import des employés + fichier d'exemple + assistant IA (mode démo)
   Backend seul : downloadEmployesTest (GET /api/legal/download/employes-test)
   ════════════════════════════════════════════════════════════════════════ */

export function HomeSection() {
  const [downloading, setDownloading] = useState(false)

  async function handleDownloadExample() {
    setDownloading(true)
    try {
      const { blob, filename } = await downloadEmployesTest()
      triggerBlobDownload(blob, filename)
      toast.success("Fichier d'exemple téléchargé")
    } catch (e: any) {
      toast.error(e?.message || 'Échec du téléchargement')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Démarrage · Import"
        title="Importer vos"
        highlight="employés"
        subtitle="Importez votre effectif depuis un fichier Excel. Téléchargez le modèle d'exemple pour partir sur la bonne structure."
        glow="rgba(245,197,24,0.4)"
        icon={Upload}
      />

      {/* ─── Guide d'import illustré ─── */}
      <section className="panel p-5 animate-slide-up">
        <div className="grid lg:grid-cols-2 gap-6 items-center">
          <div>
            <div className="label-micro mb-2 flex items-center gap-1.5">
              <Upload className="h-3 w-3 text-accent-600" /> Import des employés
            </div>
            <h2 className="font-display text-xl text-ink-900 leading-tight mb-2">
              Cliquez sur le bouton{' '}
              <em className="not-italic text-gradient-y">Importer employés</em>
            </h2>
            <p className="text-sm text-ink-600 mb-4">
              Depuis l'effectif, le bouton « Importer employés » ouvre l'écran
              d'import. Sélectionnez votre fichier Excel pour ajouter votre
              effectif en une seule fois.
            </p>
            <Button asChild variant="outline" size="md">
              <Link to="/app/import">
                <Upload className="h-3.5 w-3.5" />
                Importer employés
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <figure className="rounded-md border-2 border-ink-200 bg-white p-2 shadow-flat">
              <img
                src={importBtnImg}
                alt="Bouton Importer employés"
                className="w-full h-auto rounded"
              />
              <figcaption className="label-micro mt-2 text-center">
                Le bouton « Importer »
              </figcaption>
            </figure>
            <figure className="rounded-md border-2 border-ink-200 bg-white p-2 shadow-flat">
              <img
                src={fichierEmpImg}
                alt="Exemple de fichier employés"
                className="w-full h-auto rounded"
              />
              <figcaption className="label-micro mt-2 text-center">
                Structure du fichier
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ─── Carte Excel : téléchargement du modèle ─── */}
      <section
        className="relative panel overflow-hidden p-5 animate-slide-up"
        style={{ background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 80%)' }}
      >
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            className="h-12 w-12 rounded-md flex items-center justify-center shrink-0 shadow-flat"
            style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}
          >
            <FileSpreadsheet className="h-5 w-5 text-white" strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="label-micro mb-0.5">Modèle d'exemple</div>
            <div className="font-display text-lg text-ink-900 leading-tight">
              employes_test_rh_manager.xlsx
            </div>
            <p className="text-[12px] text-ink-600 mt-1">
              Fichier Excel prêt à l'emploi, avec la structure attendue pour
              l'import de vos employés.
            </p>
          </div>
          <Button
            variant="accent"
            size="md"
            onClick={handleDownloadExample}
            disabled={downloading}
            className="shrink-0"
          >
            {downloading ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Download className="h-3.5 w-3.5" strokeWidth={2.6} />
            )}
            Télécharger
          </Button>
        </div>
      </section>

      {/* ─── Assistant IA : indisponible en mode démo ─── */}
      <section className="panel p-5 animate-slide-up">
        <div className="grid lg:grid-cols-2 gap-6 items-center">
          <figure className="rounded-md border-2 border-ink-200 bg-white p-2 shadow-flat order-2 lg:order-1">
            <img
              src={iaChatImg}
              alt="Assistant IA"
              className="w-full h-auto rounded grayscale opacity-80"
            />
          </figure>
          <div className="order-1 lg:order-2">
            <div className="label-micro mb-2 flex items-center gap-1.5">
              <Bot className="h-3 w-3 text-accent-600" /> Assistant IA
            </div>
            <h2 className="font-display text-xl text-ink-900 leading-tight mb-2">
              Assistant IA{' '}
              <em className="not-italic text-gradient-y">indisponible</em> en
              mode démo
            </h2>
            <p className="text-sm text-ink-600 mb-3">
              L'assistant intelligent n'est pas accessible dans la version de
              démonstration. Il est activé dans l'environnement complet.
            </p>
            <span className="inline-flex items-center gap-1.5 tag">
              <Lock className="h-3 w-3" />
              Indisponible en démo
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
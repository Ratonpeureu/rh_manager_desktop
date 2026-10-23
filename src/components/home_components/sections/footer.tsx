import React from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'

import logoRhManager from "../../../assets/logo.webp";

// Icône LinkedIn personnalisée (car lucide-react ne l'inclut pas toujours)
const LinkedInIcon = () => (
  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
)

 
export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-ink-900 pb-16 pt-40 text-ink-100">

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Colonne 1 — Brand */}
        <div className="col-span-1 md:col-span-2">
          <Link
            to="/"
            aria-label="rh_manager — accueil"
            className="group inline-flex items-center rounded-2xl bg-white px-6 py-5 shadow-[0_12px_40px_-12px_rgba(212,208,102,0.55)] ring-1 ring-white/60 transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgba(212,208,102,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400"
          >
            {/* Plaque claire : le logo contient du noir, il doit être posé sur du blanc pour rester lisible */}
            <img
              src={logoRhManager}
              alt="Logo rh_manager"
              className="h-20 w-auto max-w-[320px] object-contain md:h-24"
            />
          </Link>

          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink-400">
            La plateforme RH tout-en-un conçue pour l'Afrique francophone. Paie,
            pointage, discipline et sécurité de niveau militaire.
          </p>
        </div>

        {/* Colonne 2 — Modules */}
        <div>
          <h4 className="mb-4 font-bold text-white">Modules</h4>
          <ul className="space-y-2 text-sm text-ink-400">
            <li>
              <Link
                to="/modules#module-pointage"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Pointage &amp; Présence
              </Link>
            </li>
            <li>
              <Link
                to="/guides/config_pai"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Paie Sénégal
              </Link>
            </li>
            <li>
              <Link
                to="/calculateurs"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Calculateur de Paie
              </Link>
            </li>
            <li>
              <Link
                to="/extensions"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Extensions
              </Link>
            </li>
            <li>
              <Link
                to="/actualites"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Blog RH
              </Link>
            </li>
            <li>
              <Link
                to="/emplois"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Offres d'emploi
              </Link>
            </li>
            <li>
              <Link
                to="/guide_messagerie"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Secure Send
              </Link>
            </li>
            <li>
              <Link
                to="/modules#module-disciplinaire"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Discipline RH
              </Link>
            </li>
            <li>
              <Link
                to="/modules#module-documents"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Documents &amp; Formulaires
              </Link>
            </li>
          </ul>
        </div>

        {/* Colonne 3 — Légal & Support */}
        <div>
          <h4 className="mb-4 font-bold text-white">Légal &amp; Support</h4>
          <ul className="space-y-2 text-sm text-ink-400">
            <li>
              <Link
                to="/politique-confidentialite"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Confidentialité &amp; RGPD
              </Link>
            </li>
            <li>
              <Link
                to="/conditions-generales"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Conditions Générales
              </Link>
            </li>
            <li>
              <a
                href="#pricing"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                Tarifs
              </a>
            </li>
            <li>
              <a
                href="mailto:support@rhmanager.site"
                className="transition-colors duration-150 ease-out hover:text-accent-400"
              >
                support@rhmanager.site
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bande du bas — Copyright, LinkedIn & Portfolio */}
      <div className="relative mx-auto mt-16 max-w-7xl border-t border-ink-800 px-6 pt-8">
        <div className="flex flex-col items-center justify-between gap-4 text-sm text-ink-500 sm:flex-row">
          <p>© {new Date().getFullYear()} rh_manager. Tous droits réservés.</p>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <span className="hidden text-ink-500 sm:inline">
              Fait avec soin pour les équipes RH.
            </span>
            <Link
              to="/portfolio"
              className="flex items-center gap-2 text-ink-400 transition-colors duration-150 ease-out hover:text-white"
            >
              <LinkedInIcon />
              <span>Portfolio</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

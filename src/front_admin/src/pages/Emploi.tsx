import React from 'react'
import { GenerateOffresForm } from '../components/GenerateOffresForm'
import { OffresList } from '../components/OffresList'
import { tt } from '@/i18n/translate';

export function Emploi() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8">
        <h1 className="text-xl font-semibold text-gray-900">{tt("Emploi")}</h1>
        <p className="mt-1 text-sm text-gray-500">{tt("Génération d'offres d'emploi via recherche web, avec redirection vers l'annonce d'origine pour candidater.")}</p>
      </header>

      <div className="space-y-6">
        <GenerateOffresForm />
        <OffresList />
      </div>
    </div>
  )
}
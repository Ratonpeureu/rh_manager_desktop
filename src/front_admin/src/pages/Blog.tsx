import React from 'react'
import { GenerateArticleForm } from '../components/blog/GenerateArticleForm'
import { DraftFromReleaseForm } from '../components/blog/DraftFromReleaseForm'
import { ArticleList } from '../components/ArticleList'
import { tt } from '@/i18n/translate';

export function Blog() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <header className="mb-8">
        <h1 className="text-xl font-semibold text-gray-900">{tt("Blog")}</h1>
        <p className="mt-1 text-sm text-gray-500">{tt("Génération d'articles et création de brouillons de sortie.")}</p>
      </header>

      <div className="space-y-6">
        <GenerateArticleForm />
        <DraftFromReleaseForm />
        <ArticleList />
      </div>
    </div>
  )
}
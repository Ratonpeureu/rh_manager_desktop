import React from 'react'
import { Header } from '../components/home_components/sections/Header'
import { Footer } from '../components/home_components/sections/footer'
import { ModulesShowcase } from '../components/home_components/sections/ModulesShowcase'

export default function ModulesPage() {
  return (
    <div className="w-full bg-ink-50 text-ink-900">
      <Header />
      <ModulesShowcase />
      <Footer />
    </div>
  )
}
import React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import { tt } from '@/i18n/translate';

export type ModuleImage = { src?: string; alt: string }

export type PageModuleProps = {
  id: string
  eyebrow: string
  title: string
  highlight: string
  description: string
  features: { label: string; desc: string }[]
  /* Deux captures par module */
  images?: [ModuleImage, ModuleImage]
  /* Optionnel : vidéo de démonstration (ex. module Visio) */
  videoSrc?: string
  videoPoster?: string
  reversed?: boolean
  ctaLabel?: string
  ctaHref?: string
}

const EASE = [0.22, 1, 0.36, 1] as const

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute -bottom-3 start-8 end-8 h-[3px] rounded-full"
        style={{ background: 'linear-gradient(90deg, transparent 0%, #F5C518 50%, transparent 100%)' }}
      />
      <div className="panel-accent p-2 sm:p-3 transition-shadow duration-300 hover:shadow-raise-lg">
        <div className="rounded-md overflow-hidden border border-ink-200 bg-ink-50 aspect-[16/10]">
          {children}
        </div>
      </div>
    </div>
  )
}

function Placeholder({ alt }: { alt: string }) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center text-center gap-2 text-ink-400 bg-[radial-gradient(rgba(15,14,10,0.05)_1px,transparent_1px)] bg-[length:14px_14px]">
      <div className="h-12 w-12 rounded-md border-2 border-dashed border-ink-300 flex items-center justify-center">
        <span className="text-xs font-mono">{tt("IMG")}</span>
      </div>
      <span className="text-xs font-medium px-6">{alt}</span>
    </div>
  )
}

export function PageModule({
  id, eyebrow, title, highlight, description, features,
  images, videoSrc, videoPoster, reversed = false, ctaLabel, ctaHref,
}: PageModuleProps) {
  const [imgA, imgB] = images ?? [{ alt: 'Capture 1' }, { alt: 'Capture 2' }]

  return (
    <section id={id} className="relative py-20 lg:py-24 border-b border-ink-200 last:border-b-0 overflow-hidden">
      <div
        aria-hidden
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 h-[420px] w-[420px] rounded-full opacity-60 blur-3xl ${
          reversed ? 'start-0 -translate-x-1/3' : 'end-0 translate-x-1/3'
        }`}
        style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.18) 0%, transparent 70%)' }}
      />
      <div className="relative max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* ===== Texte ===== */}
          <motion.div
            initial={{ opacity: 0, x: reversed ? 40 : -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: EASE }}
            className={reversed ? 'lg:order-2' : ''}
          >
            <div className="inline-flex items-center gap-2 mb-4">
              <span className="h-px w-6 bg-accent-400" />
              <span className="label-micro">{eyebrow}</span>
            </div>
            <h2 className="font-display text-3xl md:text-4xl leading-tight text-ink-900 tracking-tight mb-4">
              {title}{' '}
              <em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">{highlight}</span>
                <motion.span
                  aria-hidden
                  className="absolute start-0 bottom-1 h-3 -z-0 rounded-sm origin-left"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.25, ease: EASE }}
                  style={{ right: 0, background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                />
              </em>
            </h2>
            <p className="text-ink-600 leading-relaxed mb-8 max-w-xl">{description}</p>
            <ul className="space-y-4 mb-8">
              {features.map((f, i) => (
                <motion.li
                  key={f.label}
                  className="group flex items-start gap-3"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.15 + i * 0.08, ease: EASE }}
                >
                  <span className="mt-0.5 h-6 w-6 rounded-md bg-accent-50 border border-accent-200 flex items-center justify-center shrink-0 transition-colors group-hover:bg-accent-100 group-hover:border-accent-300">
                    <Check className="h-3.5 w-3.5 text-accent-600" strokeWidth={2.6} />
                  </span>
                  <span className="text-sm text-ink-700 leading-relaxed">
                    <strong className="text-ink-900">{f.label} :</strong> {f.desc}
                  </span>
                </motion.li>
              ))}
            </ul>
            {ctaLabel && (
              <a href={ctaHref ?? '#'} className="btn-outline group inline-flex items-center">
                {ctaLabel}
                <ArrowRight className="h-4 w-4 ms-2 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            )}
          </motion.div>

          {/* ===== Médias : 2 images (ou vidéo + image) ===== */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: EASE }}
            className={`relative space-y-5 ${reversed ? 'lg:order-1' : ''}`}
          >
            {/* Premier média : vidéo si fournie, sinon image A */}
            <Frame>
              {videoSrc ? (
                <video
                  src={videoSrc}
                  poster={videoPoster}
                  controls
                  playsInline
                  className="h-full w-full object-cover object-top bg-black"
                />
              ) : imgA.src ? (
                <img src={imgA.src} alt={imgA.alt} loading="lazy" className="h-full w-full object-cover object-top" />
              ) : (
                <Placeholder alt={imgA.alt} />
              )}
            </Frame>

            {/* Deuxième média : toujours une image */}
            <Frame>
              {imgB.src ? (
                <img src={imgB.src} alt={imgB.alt} loading="lazy" className="h-full w-full object-cover object-top" />
              ) : (
                <Placeholder alt={imgB.alt} />
              )}
            </Frame>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
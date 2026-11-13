import React from 'react';
import { motion } from 'framer-motion';
import { SectionHeader } from './SectionHeader';
import { features } from '../data/features';
import { tt } from '@/i18n/translate';

export function FeatureGrid() {
  return (
    <section id="features" className="border-y border-ink-200 bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          eyebrow={tt("Modules & capacités")}
          title={tt("Une couverture fonctionnelle exhaustive")}
          description={tt("De l’arrivée du collaborateur jusqu’à l’édition de sa fiche de paie, rh_manager centralise toutes vos opérations.")}
          align="center"
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, idx) => (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.28, delay: Math.min(idx, 5) * 0.04, ease: [0.23, 1, 0.32, 1] }}
              className="panel panel-hover flex h-full flex-col p-6"
            >
              <span
                className={`mb-5 flex h-12 w-12 items-center justify-center rounded-lg border border-ink-200 shadow-flat ${feature.bg}`}
              >
                <feature.icon className={`h-6 w-6 ${feature.color}`} aria-hidden="true" />
              </span>
              <h3 className="mb-2 font-display text-2xl leading-tight text-ink-900">{feature.title}</h3>
              <p className="mb-6 flex-1 text-sm leading-relaxed text-ink-600">{feature.desc}</p>
              <div className="mt-auto flex flex-wrap gap-2">
                {feature.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

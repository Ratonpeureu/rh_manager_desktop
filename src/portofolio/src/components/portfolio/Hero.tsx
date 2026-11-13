import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRightIcon, LinkedinIcon } from 'lucide-react';
import { profile } from '../../data/profile';
import { roleCategories, totalRoles } from '../../data/roles';
import { PhotoDisc } from './PhotoDisc';
import { tt } from '@/i18n/translate';

const EASE = [0.23, 1, 0.32, 1] as const;

export function Hero() {
  const reduce = useReducedMotion();
  const marquee = roleCategories.flatMap((c) => c.roles.map((r) => r.title));

  return (
    <header className="relative overflow-hidden bg-paper">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -end-24 -top-32 h-[34rem] w-[34rem] rounded-full bg-accent-100"
        aria-hidden="true" />
      
      <div
        className="pointer-events-none absolute -start-40 top-72 h-80 w-80 rounded-full border-2 border-ink-200"
        aria-hidden="true" />
      

      <div className="relative mx-auto grid max-w-shell grid-cols-1 items-center gap-20 px-6 pb-28 pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-8 lg:pb-32 lg:pt-24">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: EASE }}
            className="flex items-center gap-3 font-mono text-micro uppercase text-ink-500">
            
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent-400 ring-2 ring-ink-800" />{tt("Portfolio — solo dev, {{project}}", { project: profile.project })}</motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.04, ease: EASE }}
            className="mt-6 font-display text-[clamp(3.25rem,9vw,7.5rem)] leading-[0.88] tracking-tight text-ink-900">
            
            {profile.name}
            <span className="block italic text-accent-500">{tt("seul aux 42 postes")}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.09, ease: EASE }}
            className="mt-8 max-w-lg text-lg leading-relaxed text-ink-500">{tt("De l’arbitrage de la roadmap aux barèmes IPRES, du VPS au support client :")}{" "}<strong className="font-semibold text-ink-800">{tt("{{totalRoles}} métiers répartis en {{length}} pôles", { totalRoles, length: roleCategories.length })}</strong>{tt(", tous tenus par la même personne sur {{project}}.", { project: profile.project })}</motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.14, ease: EASE }}
            className="mt-10 flex flex-wrap items-center gap-3">
            
            <a
              href="#graphe"
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink-800 bg-accent-400 px-6 py-3 text-sm font-semibold text-ink-900 shadow-raise transition-transform duration-150 ease-out hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">{tt("Explorer le graphe")}<ArrowDownRightIcon className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink-800 bg-paper px-6 py-3 text-sm font-semibold text-ink-800 transition-colors duration-150 ease-out hover:bg-ink-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800">
              
              <LinkedinIcon className="h-4 w-4" aria-hidden="true" />
              {profile.linkedinLabel}
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.32, delay: 0.1, ease: EASE }}
          className={reduce ? '' : 'animate-float'}>
          
          <PhotoDisc />
        </motion.div>
      </div>

      <div className="relative flex overflow-hidden border-y-2 border-ink-800 bg-accent-400 py-2.5">
        <div className={`flex shrink-0 gap-6 pe-6 ${reduce ? '' : 'animate-marquee'}`}>
          {[...marquee, ...marquee].map((title, i) =>
          <span
            key={`${title}-${i}`}
            className="whitespace-nowrap font-mono text-micro uppercase text-ink-800">
            
              {title} <span className="text-ink-600">◦</span>
            </span>
          )}
        </div>
      </div>
    </header>);

}
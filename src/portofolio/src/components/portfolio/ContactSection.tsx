// portofolio/src/components/portfolio/ContactSection.tsx
import React from 'react';
import { motion } from 'framer-motion';
import { LinkedinIcon, Mail, Phone, Send, Copy, Check } from 'lucide-react';
import { profile } from '../../data/profile';
import { roleCategories, totalRoles } from '../../data/roles';
import { useState } from 'react';

export function ContactSection() {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('gorasow026@gmail.com');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyPhone = () => {
    navigator.clipboard.writeText('+221 77 606 28 86');
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  return (
    <section id="contact" className="relative overflow-hidden bg-accent-400 py-24">
      {/* Décoration de fond */}
      <div
        className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full border-2 border-ink-800/20"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 -bottom-20 h-72 w-72 rounded-full border-2 border-ink-800/20"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        className="relative mx-auto max-w-4xl px-6 text-center"
      >
        {/* Badge */}
        <p className="font-mono text-micro uppercase text-ink-700">
          {totalRoles} métiers · {roleCategories.length} pôles · 1 personne
        </p>

        {/* Titre */}
        <h2 className="mt-5 font-display text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[0.95] text-ink-900">
          Un seul interlocuteur pour tout {profile.project}.
        </h2>

        {/* ✅ Contact Cards - Grille 2 colonnes */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
          {/* Email */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="bg-white/80 backdrop-blur-sm border border-ink-200 rounded-xl p-5 text-left shadow-flat hover:shadow-raise transition-shadow group"
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent-100 border border-accent-200 flex items-center justify-center shrink-0">
                <Mail className="h-5 w-5 text-ink-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono uppercase tracking-wider text-ink-500">
                  Email
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <a
                    href="mailto:gorasow026@gmail.com"
                    className="text-sm font-medium text-ink-900 hover:text-accent-600 transition-colors truncate"
                  >
                    gorasow026@gmail.com
                  </a>
                  <button
                    onClick={handleCopyEmail}
                    className="p-1.5 rounded-lg hover:bg-ink-100 transition-colors shrink-0"
                    aria-label="Copier l'email"
                  >
                    {copiedEmail ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-ink-400 hover:text-ink-700" />
                    )}
                  </button>
                </div>
                <a
                  href="mailto:gorasow026@gmail.com"
                  className="inline-flex items-center gap-1 mt-1.5 text-xs text-accent-600 hover:text-accent-700 font-medium transition-colors"
                >
                  <Send className="h-3 w-3" />
                  Envoyer un email
                </a>
              </div>
            </div>
          </motion.div>

          {/* Téléphone */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 }}
            className="bg-white/80 backdrop-blur-sm border border-ink-200 rounded-xl p-5 text-left shadow-flat hover:shadow-raise transition-shadow group"
          >
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent-100 border border-accent-200 flex items-center justify-center shrink-0">
                <Phone className="h-5 w-5 text-ink-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono uppercase tracking-wider text-ink-500">
                  Téléphone
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <a
                    href="tel:+221776062886"
                    className="text-sm font-medium text-ink-900 hover:text-accent-600 transition-colors"
                  >
                    +221 77 606 28 86
                  </a>
                  <button
                    onClick={handleCopyPhone}
                    className="p-1.5 rounded-lg hover:bg-ink-100 transition-colors shrink-0"
                    aria-label="Copier le téléphone"
                  >
                    {copiedPhone ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-ink-400 hover:text-ink-700" />
                    )}
                  </button>
                </div>
                <a
                  href="tel:+221776062886"
                  className="inline-flex items-center gap-1 mt-1.5 text-xs text-accent-600 hover:text-accent-700 font-medium transition-colors"
                >
                  <Phone className="h-3 w-3" />
                  Appeler
                </a>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ✅ LinkedIn - Bouton principal */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="mt-6"
        >
          <a
            href={profile.linkedinUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 rounded-full border-2 border-ink-800 bg-ink-900 px-7 py-3.5 text-sm font-semibold text-paper transition-all duration-150 ease-out hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-800"
          >
            <LinkedinIcon className="h-4 w-4" aria-hidden="true" />
            Me contacter sur LinkedIn
          </a>
        </motion.div>

        {/* ✅ Informations complémentaires */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-ink-600"
        >
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />
            Disponible immédiatement
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />
            Remote / Sénégal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-400" />
            Freelance / CDI
          </span>
        </motion.div>
      </motion.div>
    </section>
  );
}
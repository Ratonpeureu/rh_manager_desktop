import React from 'react'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

import img1 from '@/assets/images_h/images_1.webp'
import img2 from '@/assets/images_h/images_2.webp'
import img3 from '@/assets/images_h/images_3.webp'
import { tt } from '@/i18n/translate';

export function HomePhotoBand() {
  return (
    <section
      aria-hidden="false"
      className="relative py-20 overflow-hidden bg-white"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="relative h-[420px] md:h-[460px]">
          {/* Forme organique en fond */}
          <svg
            className="absolute -top-10 end-0 w-[480px] h-[480px] text-accent-50 -z-0 hidden md:block"
            viewBox="0 0 200 200"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M44.7,-58.9C58.4,-49.7,70.3,-37.4,75.5,-22.4C80.7,-7.4,79.2,10.4,72.1,25.3C65,40.2,52.3,52.2,37.8,60.4C23.3,68.6,7,73,-9.4,72.4C-25.8,71.8,-42.3,66.2,-54.6,55.1C-66.9,44,-75,27.3,-77.2,9.8C-79.4,-7.7,-75.7,-26,-65.6,-39.6C-55.5,-53.2,-39,-62.1,-23.1,-69.8C-7.2,-77.5,8.1,-84,23.4,-80.1C38.7,-76.2,54,-61.9,44.7,-58.9Z"
              transform="translate(100 100)"
            />
          </svg>

          {/* Photo 1 — grande, ancrée à gauche, légèrement inclinée */}
          <motion.figure
            initial={{
              opacity: 0,
              y: 30,
              rotate: -3,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
              rotate: -2,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              duration: 0.6,
            }}
            className="absolute start-0 top-4 w-[54%] md:w-[42%] max-w-[420px] aspect-[4/3] z-10"
          >
            <div className="relative h-full rounded-2xl overflow-hidden shadow-raise border border-ink-200">
              <img
                src={img1}
                alt={tt("Équipe RH collaborant dans un bureau moderne")}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.figure>

          {/* Photo 2 — moyenne, décalée vers le bas-droite */}
          <motion.figure
            initial={{
              opacity: 0,
              y: 40,
              rotate: 4,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
              rotate: 3,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              duration: 0.6,
              delay: 0.12,
            }}
            className="absolute end-2 bottom-4 w-[44%] md:w-[36%] max-w-[360px] aspect-[5/4] z-20"
          >
            <div className="relative h-full rounded-2xl overflow-hidden shadow-raise border-4 border-white">
              <img
                src={img2}
                alt={tt("Collaboratrice consultant un tableau de bord RH")}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.figure>

          {/* Photo 3 — petite vignette ronde, flottante haut-droite */}
          <motion.figure
            initial={{
              opacity: 0,
              scale: 0.9,
            }}
            whileInView={{
              opacity: 1,
              scale: 1,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              duration: 0.5,
              delay: 0.25,
            }}
            className="absolute end-6 top-0 w-[22%] md:w-[18%] max-w-[150px] aspect-square z-30 hidden sm:block"
          >
            <div className="relative h-full rounded-full overflow-hidden shadow-raise border-4 border-white">
              <img
                src={img3}
                alt={tt("Responsable RH souriante")}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.figure>

          {/* Badge flottant — zone libre sous la photo 1 */}
          <motion.div
            initial={{
              opacity: 0,
              y: 10,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              delay: 0.35,
            }}
            className="absolute start-0 bottom-2 z-40 panel px-4 py-3 flex items-center gap-2 shadow-raise bg-ink-900 border-ink-800"
          >
            <Sparkles className="h-4 w-4 text-accent-400" />
            <span className="text-xs font-semibold text-white">{tt("Pensé pour vos équipes, sur le terrain")}</span>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

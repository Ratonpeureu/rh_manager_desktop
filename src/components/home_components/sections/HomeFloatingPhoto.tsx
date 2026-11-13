
import React from 'react'

export type FloatingPhotoVariant = 'card-bottom-left' | 'round-top-left'

const variantClassName: Record<FloatingPhotoVariant, string> = {
  // Carte inclinée, débordant légèrement sous la colonne (section paie)
  'card-bottom-left':
    'absolute -bottom-10 -start-6 w-44 h-32 rounded-2xl rotate-6',
  // Vignette ronde, débordant légèrement au-dessus de la colonne (pointage)
  'round-top-left':
    'absolute -top-10 -start-6 w-40 h-40 rounded-full -rotate-6',
}

export function HomeFloatingPhoto({
  src,
  alt,
  variant,
}: {
  src: string
  alt: string
  variant: FloatingPhotoVariant
}) {
  return (
    <div
      className={`${variantClassName[variant]} overflow-hidden shadow-raise border-4 border-white hidden xl:block z-0 pointer-events-none`}
    >
      <img src={src} alt={alt} className="w-full h-full object-cover" />
    </div>
  )
}

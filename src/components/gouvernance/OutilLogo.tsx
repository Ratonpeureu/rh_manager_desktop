import React, { useState } from 'react'
import {
  outilLogoSrc,
  type OutilAccesResolu,
} from '@/lib/api/gouvernance_and_bank'

/* Affichage du logo d'un outil — strictement ce que le backend renvoie :
   logo_url_resolu (upload custom ou CDN Simple Icons), sinon avatar
   `initiales` teinté par `couleur_primaire`. */

export function OutilLogo({
  outil,
  size = 40,
}: {
  outil: Pick<
    OutilAccesResolu,
    'logo_url_resolu' | 'initiales' | 'couleur_primaire' | 'nom'
  >
  size?: number
}) {
  const [broken, setBroken] = useState(false)
  const src = outilLogoSrc(outil)

  if (src && !broken) {
    return (
      <div
        className="shrink-0 rounded-md bg-white border border-ink-200 shadow-flat flex items-center justify-center overflow-hidden"
        style={{ height: size, width: size }}
      >
        <img
          src={src}
          alt={outil.nom || ''}
          onError={() => setBroken(true)}
          className="h-[70%] w-[70%] object-contain"
        />
      </div>
    )
  }

  return (
    <div
      className="shrink-0 rounded-md flex items-center justify-center font-display font-bold text-ink-900 shadow-flat border border-ink-200"
      style={{
        height: size,
        width: size,
        fontSize: Math.round(size / 2.8),
        background: outil.couleur_primaire || '#FFE26B',
      }}
      aria-hidden
    >
      {outil.initiales || '?'}
    </div>
  )
}



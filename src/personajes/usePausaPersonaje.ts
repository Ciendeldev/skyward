import { useEffect, useState } from 'react'

/** All timers in a character interaction share the same motion/visibility guard. */
export function usePausaPersonaje(animaciones = true): boolean {
  const [pausa, setPausa] = useState(() => typeof document !== 'undefined' &&
    (document.hidden || document.documentElement.dataset.animaciones === 'false' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches))
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const actualizar = () => setPausa(document.hidden || media.matches || document.documentElement.dataset.animaciones === 'false')
    const observador = new MutationObserver(actualizar)
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-animaciones'] })
    media.addEventListener('change', actualizar)
    document.addEventListener('visibilitychange', actualizar)
    actualizar()
    return () => {
      observador.disconnect()
      media.removeEventListener('change', actualizar)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [])
  return !animaciones || pausa
}

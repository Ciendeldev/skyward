import { useCallback, useEffect, useState } from 'react'
import { elegirLinea, type ClaveReaccion, type ReaccionElegida } from '../personajes/elenco'

/** Avisos cortos dentro del contenido ("Movimiento borrado · Deshacer").
 *  Un evento global alcanza: no hace falta una librería de estado. */
export interface Aviso {
  id: number
  texto: string
  accion?: { nombre: string; hacer: () => void }
  reaccion?: ReaccionElegida
}

const EVENTO = 'skyward:aviso'
let siguienteId = 1

export function avisar(texto: string, accion?: Aviso['accion'], reaccion?: ClaveReaccion) {
  window.dispatchEvent(new CustomEvent<Aviso>(EVENTO, {
    detail: { id: siguienteId++, texto, accion, reaccion: reaccion ? elegirLinea(reaccion) : undefined },
  }))
}

/** También sirve para conocer a cada compañero desde Ajustes. */
export function reaccionar(clave: ClaveReaccion, texto = '') { avisar(texto, undefined, clave) }

export function useAvisos() {
  const [lista, setLista] = useState<Aviso[]>([])
  useEffect(() => {
    const alAvisar = (e: Event) => {
      const a = (e as CustomEvent<Aviso>).detail
      // Una sola reacción y como máximo dos avisos visibles. No se acumulan escenas.
      setLista((l) => [...l.filter((x) => !a.reaccion || !x.reaccion).slice(-1), a])
    }
    window.addEventListener(EVENTO, alAvisar)
    return () => window.removeEventListener(EVENTO, alAvisar)
  }, [])
  const quitar = useCallback((id: number) => setLista((l) => l.filter((x) => x.id !== id)), [])
  return { lista, quitar }
}

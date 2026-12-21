import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Quien } from '../ui/piezas'
import secuencias from '../arte/animaciones/secuencias.json'
import versiones from '../arte/animaciones/versiones.json'
import magiaFrieren from '../propuestas/animacion/arte/magia.png'
import mimicoFrieren from '../propuestas/animacion/arte/mimico.png'
import escenasFrieren from '../propuestas/animacion/secuencias.json'
import versionesEscenas from '../propuestas/animacion/arte/versiones.json'
import { RUTINAS, siguienteGesto, type EstadoAnimacion } from './actuaciones'
import { usePausaPersonaje } from './usePausaPersonaje'
import { fotogramaDeProgreso, geometriaRetrato, limitarFotograma } from './geometriaRetrato'
import { versionarHoja } from './versionarHoja'
import { bolsaDeGestos } from './azarMascota'
import './retratos-animados.css'

export type { EstadoAnimacion } from './actuaciones'
type Secuencia = { fila: number; repeticiones: number; duraciones: readonly number[] }
export type FotogramaActuacion = { estado: EstadoAnimacion; indice: number; total: number }
export const ESTADOS_ANIMADOS = secuencias.estados as Record<EstadoAnimacion, Secuencia>
const HOJAS = import.meta.glob('../arte/animaciones/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const ORIGINALES = import.meta.glob('../arte/chibi/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

/** Preserve the approved staff spell and mimic choreography inside the expanded repertoire. */
function escenaEspecial(quien: Quien, estado: EstadoAnimacion, soloPersonaje = false) {
  if (soloPersonaje || quien !== 'frieren') return undefined
  return estado === 'magia' ? 'magia' : estado === 'sorpresa' ? 'mimico' : undefined
}
function secuenciaDe(quien: Quien, estado: EstadoAnimacion, soloPersonaje = false): Secuencia {
  const especial = escenaEspecial(quien, estado, soloPersonaje)
  return especial ? { fila: 0, repeticiones: 1, duraciones: escenasFrieren.propuestas[especial].duraciones }
    : ESTADOS_ANIMADOS[estado] ?? ESTADOS_ANIMADOS.reposo
}

interface Reproduccion {
  clave: string
  estado: EstadoAnimacion
  frame: number
  vueltas: number
  ultimo: EstadoAnimacion
  espera: boolean
  terminado: boolean
  /** Milisegundos de la secuencia, independientes de la velocidad elegida. */
  restante: number
}

/** Real LibreSprite frames in one stable actor frame, with resumable timing. */
export function RetratoAnimado({ quien, tam = 128, estado = 'reposo', pausado = false, alternar = estado === 'reposo', repetir = false, aleatorio = false, soloPersonaje = false, onActuacion, onFotograma, progreso, velocidad = 1 }: {
  quien: Quien
  tam?: number
  estado?: EstadoAnimacion
  pausado?: boolean
  alternar?: boolean
  /** Repite la misma actuación finita al terminar, sólo si alternar es false. */
  repetir?: boolean
  aleatorio?: boolean
  /** Mascotas: utiliza sólo sus gestos, sin escenarios de hechizos ni mímicos. */
  soloPersonaje?: boolean
  onActuacion?: (estado: EstadoAnimacion) => void
  /** Incluye las repeticiones y el último paso antes de volver al reposo. */
  onFotograma?: (fotograma: FotogramaActuacion) => void
  /** Inspección explícita: 0 es el primer fotograma y 1 el último; no corre un reloj. */
  progreso?: number
  velocidad?: number
}) {
  const clave = `${quien}:${estado}:${alternar}:${repetir}:${aleatorio}:${soloPersonaje}`
  const [pose, setPose] = useState({ clave, estado, frame: 0 })
  const reproduccion = useRef<Reproduccion>()
  const bolsa = useRef<EstadoAnimacion[]>([])
  const sinMovimiento = usePausaPersonaje()
  const manual = progreso !== undefined
  const ritmo = Number.isFinite(velocidad) && velocidad > 0 ? velocidad : 1
  const huella = versiones.archivos[`${quien}.png`]
  const src = versionarHoja(HOJAS[`../arte/animaciones/${quien}.png`], huella)
  const avisarActuacion = useRef(onActuacion)
  useEffect(() => { avisarActuacion.current = onActuacion }, [onActuacion])
  const avisarFotograma = useRef(onFotograma)
  useEffect(() => { avisarFotograma.current = onFotograma }, [onFotograma])

  useEffect(() => {
    if (!reproduccion.current || reproduccion.current.clave !== clave) {
      bolsa.current = []
      reproduccion.current = { clave, estado, frame: 0, vueltas: 0, ultimo: estado,
        espera: false, terminado: false, restante: secuenciaDe(quien, estado, soloPersonaje).duraciones[0] }
      setPose({ clave, estado, frame: 0 })
      avisarActuacion.current?.(estado)
    }
    const actual = reproduccion.current
    if (manual) {
      const secuencia = secuenciaDe(quien, estado, soloPersonaje)
      actual.estado = estado
      actual.frame = fotogramaDeProgreso(progreso!, secuencia.duraciones.length)
      actual.vueltas = 0
      actual.ultimo = estado
      actual.espera = false
      actual.terminado = false
      actual.restante = secuencia.duraciones[actual.frame]
      setPose({ clave, estado, frame: actual.frame })
      return
    }
    if (pausado || sinMovimiento || !src || actual.terminado) return
    let reloj: ReturnType<typeof setTimeout>
    let iniciado = 0
    let pendiente = false
    const notificarFotograma = () => {
      const secuencia = secuenciaDe(quien, actual.estado, soloPersonaje)
      avisarFotograma.current?.({ estado: actual.estado,
        indice: actual.vueltas * secuencia.duraciones.length + actual.frame,
        total: secuencia.duraciones.length * (secuencia.repeticiones || 1) })
    }
    const programar = () => {
      iniciado = performance.now()
      pendiente = true
      reloj = setTimeout(avanzar, actual.restante / ritmo)
    }
    const avanzar = () => {
      pendiente = false
      if (actual.espera) {
        if (aleatorio && bolsa.current.length === 0) bolsa.current = bolsaDeGestos(quien, actual.ultimo)
        actual.estado = aleatorio ? bolsa.current.shift() ?? 'reposo' : siguienteGesto(RUTINAS[quien], actual.ultimo)
        actual.ultimo = actual.estado
        actual.frame = 0
        actual.vueltas = 0
        actual.espera = false
        actual.restante = secuenciaDe(quien, actual.estado, soloPersonaje).duraciones[0]
        avisarActuacion.current?.(actual.estado)
      } else {
        const secuencia = secuenciaDe(quien, actual.estado, soloPersonaje)
        actual.frame = (actual.frame + 1) % secuencia.duraciones.length
        const limite = secuencia.repeticiones || (alternar ? 1 : Infinity)
        if (actual.frame === 0 && ++actual.vueltas >= limite) {
          // Entrega el último paso antes de reiniciar la actuación o volver al reposo.
          notificarFotograma()
          actual.vueltas = 0
          if (repetir && !alternar) {
            actual.restante = secuencia.duraciones[0]
            avisarActuacion.current?.(actual.estado)
          } else {
            actual.estado = 'reposo'
            actual.espera = alternar
            actual.terminado = !alternar
            actual.restante = aleatorio ? 3200 + Math.random() * 3800 : 6500
          }
        } else actual.restante = secuencia.duraciones[actual.frame]
      }
      notificarFotograma()
      setPose({ clave, estado: actual.estado, frame: actual.frame })
      if (!actual.terminado) programar()
    }
    programar()
    return () => {
      clearTimeout(reloj)
      if (pendiente) actual.restante = Math.max(0, actual.restante - (performance.now() - iniciado) * ritmo)
    }
  }, [quien, estado, clave, sinMovimiento, pausado, src, alternar, repetir, aleatorio, soloPersonaje, manual, progreso, ritmo])

  // Una nueva propiedad nunca dibuja por un frame la fila de la pose anterior.
  const estadoVisible = manual ? estado : sinMovimiento ? 'reposo' : pose.clave === clave ? pose.estado : estado
  const secuencia = secuenciaDe(quien, estadoVisible, soloPersonaje)
  const especial = escenaEspecial(quien, estadoVisible, soloPersonaje)
  const fotograma = manual ? fotogramaDeProgreso(progreso!, secuencia.duraciones.length)
    : sinMovimiento || pose.clave !== clave ? 0 : limitarFotograma(pose.frame, secuencia.duraciones.length)
  const encuadre = geometriaRetrato(quien, tam, especial ?? 'normal')
  const columnas = especial ? escenasFrieren.columnas : secuencias.columnas
  const filas = especial ? escenasFrieren.filas : secuencias.filas
  const imagen = especial === 'magia' ? versionarHoja(magiaFrieren, versionesEscenas.archivos['magia.png'])
    : especial === 'mimico' ? versionarHoja(mimicoFrieren, versionesEscenas.archivos['mimico.png']) : src
  const estilo = {
    width: encuadre.anchoFotograma, height: encuadre.altoFotograma, left: encuadre.izquierda, top: encuadre.arriba,
    backgroundImage: imagen ? `url("${imagen}")` : undefined,
    backgroundSize: `${encuadre.anchoFotograma * columnas}px ${encuadre.altoFotograma * filas}px`,
    backgroundPosition: `${-(fotograma % columnas) * encuadre.anchoFotograma}px ${-(secuencia.fila + Math.floor(fotograma / columnas)) * encuadre.altoFotograma}px`,
  } satisfies CSSProperties
  return <span className="retrato-animado" style={{ width: encuadre.tamaño, height: encuadre.tamaño,
    transformOrigin: `${encuadre.anclaX}px ${encuadre.piesY}px` }} aria-hidden="true"
    data-personaje={quien} data-estado={estadoVisible} data-fotograma={fotograma} data-pausado={pausado || sinMovimiento || manual}
    data-hoja-disponible={!!src} data-version-arte={especial ? undefined : huella}
    data-escala={encuadre.escala} data-pies={encuadre.piesY} data-fotogramas={secuencia.duraciones.length}>
    {src ? <span className="retrato-animado-fotograma" style={estilo} />
      : <img src={ORIGINALES[`../arte/chibi/${quien}.png`]} alt="" draggable={false} />}
  </span>
}

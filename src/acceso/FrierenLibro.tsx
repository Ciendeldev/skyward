import { useEffect, useId, useRef, useState } from 'react'
import frieren from '../arte/chibi/frieren.png'
import { geometriaRetrato } from '../personajes/geometriaRetrato'
import { usePausaPersonaje } from '../personajes/usePausaPersonaje'
import './frieren-libro.css'

export interface FrierenLibroProps {
  ocultarOjos: boolean
  pausado?: boolean
  tam?: number
}

type Punto = readonly [number, number]
const TIEMPOS_PAGINA = [1700, 160, 160, 180, 160, 160, 180, 1300] as const
const GIRO_PAGINA = [0, .12, .3, .48, .68, .85, 1, 0] as const

/** A short cloth sleeve behind the book; the original shoulder stays in front. */
function manga(hombro: Punto, mano: Punto, derecha: boolean) {
  const [sx, sy] = hombro
  const dx = mano[0] - sx, dy = mano[1] - sy
  const longitud = Math.max(.01, Math.hypot(dx, dy))
  const distancia = Math.min(8.3, longitud)
  const ux = dx / longitud, uy = dy / longitud
  const along = (16 - 20.25 + distancia * distancia) / (2 * distancia)
  const altura = Math.sqrt(Math.max(0, 16 - along * along))
  const opciones = [[sx + ux * along - uy * altura, sy + uy * along + ux * altura],
    [sx + ux * along + uy * altura, sy + uy * along - ux * altura]] as const
  const dir = derecha ? 1 : -1
  const codo = opciones.reduce((a, b) => (a[0] - sx) * dir * .65 + a[1] - sy >
    (b[0] - sx) * dir * .65 + b[1] - sy ? a : b)
  const [ex, ey] = codo
  const [hx, hy] = mano
  const u = Math.max(.1, Math.hypot(ex - sx, ey - sy))
  const v = Math.max(.1, Math.hypot(hx - ex, hy - ey))
  const n1 = [-(ey - sy) / u, (ex - sx) / u]
  const n2 = [-(hy - ey) / v, (hx - ex) / v]
  const n = Math.max(.1, Math.hypot(n1[0] + n2[0], n1[1] + n2[1]))
  const nx = (n1[0] + n2[0]) / n, ny = (n1[1] + n2[1]) / n
  const puntos = [[sx + n1[0] * 1.5, sy + n1[1] * 1.5], [ex + nx * 1.7, ey + ny * 1.7],
    [hx + n2[0], hy + n2[1]], [hx - n2[0], hy - n2[1]],
    [ex - nx * 1.7, ey - ny * 1.7], [sx - n1[0] * 1.5, sy - n1[1] * 1.5]]
  return puntos.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x)} ${Math.round(y)}`).join(' ') + 'Z'
}

/** Original raster body plus one persistent, open book. No password content is read. */
export function FrierenLibro({ ocultarOjos, pausado = false, tam = 192 }: FrierenLibroProps) {
  const id = useId().replace(/:/g, '')
  const pausaPreferencia = usePausaPersonaje()
  const detenido = pausado || pausaPreferencia
  const [pagina, setPagina] = useState(0)
  const [alturaLibro, setAlturaLibro] = useState(ocultarOjos ? 7 : 0)
  const alturaActual = useRef(alturaLibro)
  const encuadre = geometriaRetrato('frieren', tam)
  // This actor has no staff or scene to reserve space for: centre the body while
  // retaining the shared scale and baseline used by the other portraits.
  const izquierda = encuadre.tamaño / 2 - 42 * encuadre.escala

  useEffect(() => {
    if (detenido) return
    const reloj = window.setTimeout(() => setPagina(actual => (actual + 1) % TIEMPOS_PAGINA.length), TIEMPOS_PAGINA[pagina])
    return () => window.clearTimeout(reloj)
  }, [pagina, detenido])

  useEffect(() => {
    const destino = ocultarOjos ? 7 : 0
    // Reduced motion or pause must still honour the focus state, without moving.
    if (detenido) {
      alturaActual.current = destino
      setAlturaLibro(destino)
      return
    }
    let reloj: ReturnType<typeof setTimeout>
    const avanzar = () => {
      if (alturaActual.current === destino) return
      alturaActual.current += Math.sign(destino - alturaActual.current)
      setAlturaLibro(alturaActual.current)
      if (alturaActual.current !== destino) reloj = setTimeout(avanzar, 42)
    }
    avanzar()
    return () => clearTimeout(reloj)
  }, [ocultarOjos, detenido])

  const alzada = detenido ? (ocultarOjos ? 7 : 0) : alturaLibro
  const yLibro = 44 - alzada * 2
  const manoIzquierda: Punto = [11, yLibro + 3]
  const manoDerecha: Punto = [28, yLibro + 3]
  const giro = GIRO_PAGINA[pagina]
  const borde = 20 + Math.round(10 * Math.cos(giro * Math.PI))
  const vuelo = Math.round(2 * Math.sin(giro * Math.PI))
  const recorte = (x: number, y: number, ancho: number, alto: number, desdeX = x) =>
    <svg x={x} y={y} width={ancho} height={alto} viewBox={`${desdeX} ${y} ${ancho} ${alto}`} overflow="hidden">
      <image href={frieren} width="50" height="55" />
    </svg>

  return <span className="frieren-libro" aria-hidden="true" style={{ width: encuadre.tamaño, height: encuadre.tamaño }}
    data-ocultar-ojos={ocultarOjos} data-alzada={alzada} data-pagina={pagina} data-pausado={detenido}>
    <svg className="frieren-libro__lienzo" viewBox="0 0 96 96" focusable="false"
      style={{ width: encuadre.anchoFotograma, height: encuadre.altoFotograma, left: izquierda, top: encuadre.arriba }}>
      <defs>
        <mask id={`${id}-cuerpo`} x="0" y="0" width="50" height="55" maskUnits="userSpaceOnUse">
          <rect width="50" height="55" fill="white" />
          {/* Measured boundary of the staff; preserves hair, ear and clothing. */}
          <path d="M28 0H50V55H26V51H28V46H33V41H30V37H31V34H32V31H33V29H34V27H31V23H30V20H29V18H28Z" fill="black" />
          <path d="M8 43H14V50H8Z M28 41H33V46H28Z" fill="black" />
        </mask>
      </defs>
      <g transform="translate(23 33)">
        <image href={frieren} width="50" height="55" mask={`url(#${id}-cuerpo)`} />
        {recorte(12, 43, 2, 7, 15)}
        <g className="frieren-libro__mangas">
          <path d={manga([12, 41], manoIzquierda, false)} />
          <path d={manga([25, 40], manoDerecha, true)} />
        </g>
        {recorte(11, 39, 3, 3)}
        {recorte(24, 38, 3, 3)}
        {/* This group remains mounted: the same book raises and keeps turning pages. */}
        <g className="frieren-libro__volumen" transform={`translate(0 ${yLibro})`}>
          <path d="M6-6H18L20-5L22-6H34V7H22L20 8L18 7H6Z" fill="#493d57" />
          <path d="M7-5H18L20-4L22-5H33V6H22L20 7L18 6H7Z" fill="#9a789d" />
          <path d="M8-5H18L20-4V6L18 5H8Z M20-4L22-5H32V5H22L20 6Z" fill="#f5e9ce" />
          <path d="M20-4V6" stroke="#bfa37b" strokeWidth="1" />
          <path d="M10-2H16M10 0H17M10 2H16M23-2H30M23 0H29M23 2H30" stroke="#b4a187" strokeWidth="1" />
          {giro > 0 && giro < 1 && <g className="frieren-libro__pagina">
            <path d={`M20-4L${borde} ${-5 - vuelo}V${5 - vuelo}L20 6Z`} fill="#fff4dc" />
            <path d={`M${borde} ${-5 - vuelo}V${5 - vuelo}`} stroke="#c8b797" strokeWidth="1" />
          </g>}
          <path d="M9 3H11V5H10V6H8V4H9Z M29 3H31V4H32V6H30V5H29Z" fill="#f4bdab" />
          <path d="M8 5H10V6H8Z M30 5H32V6H30Z" fill="#c78789" />
        </g>
      </g>
    </svg>
  </span>
}

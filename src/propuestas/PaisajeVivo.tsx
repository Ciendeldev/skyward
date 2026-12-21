import { useEffect, useRef, useState } from 'react'
import { encuadreFondo } from './horarioFondo'
import './paisaje-vivo.css'

type Punto = readonly [number, number]
const AGUA_RIO: Punto[] = [[46,58],[59,58],[67,62],[70,67],[89,73],[86,81],[79,89],[73,100],[51,100],[40,88],[34,84],[30,75],[44,69],[48,66]]
const AGUA_LAGO: Punto[] = [[37,66],[73,66],[75,73],[86,79],[87,87],[92,95],[92,100],[51,100],[44,95],[38,91],[35,84],[34,75]]

/** La pausa del paisaje es independiente de la preferencia de personajes. */
export function usePausaPaisaje() {
  const [pausa, setPausa] = useState(() => document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const actualizar = () => setPausa(document.hidden || media.matches)
    actualizar()
    media.addEventListener('change', actualizar); document.addEventListener('visibilitychange', actualizar)
    return () => { media.removeEventListener('change', actualizar); document.removeEventListener('visibilitychange', actualizar) }
  }, [])
  return pausa
}

/** Imagen estable + agua muestreada por franjas y elementos independientes, nunca un paneo del fondo. */
export function PaisajeVivo({ id, imagen, pausado = false }: { id: string; imagen: string; pausado?: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const pausaSistema = usePausaPaisaje()
  const pausa = pausado || pausaSistema
  useEffect(() => {
    const canvas = lienzo.current
    const ctx = canvas?.getContext('2d', { alpha: true })
    if (!canvas || !ctx || pausa) return
    if (!['rio-azuluna', 'lago-estrellas', 'bosque-memorias', 'biblioteca-lluvia'].includes(id)) return
    let cancelado = false, cuadro = 0, ultimo = -1000
    const fuente = new Image()
    // Rasterizar una vez al tamaño de trabajo evita remuestrear un PNG grande en cada franja de agua.
    const muestra = document.createElement('canvas')
    const m = muestra.getContext('2d')!
    let w = 1000, h = 563
    const medir = () => {
      const r = canvas.getBoundingClientRect()
      const factor = Math.min(1, 960 / Math.max(r.width, r.height))
      canvas.width = Math.max(1, Math.round(r.width * factor))
      canvas.height = Math.max(1, Math.round(r.height * factor))
    }
    const observador = new ResizeObserver(medir)
    observador.observe(canvas)
    medir()

    function recortar(puntos: readonly Punto[]) {
      ctx!.beginPath()
      puntos.forEach(([x, y], i) => i ? ctx!.lineTo(x * w / 100, y * h / 100) : ctx!.moveTo(x * w / 100, y * h / 100))
      ctx!.closePath(); ctx!.clip()
    }
    function pixel(x: number, y: number, ancho: number, alto: number, color: string, opacidad = 1) {
      ctx!.globalAlpha = opacidad; ctx!.fillStyle = color
      ctx!.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(ancho)), Math.max(1, Math.round(alto)))
    }
    function agua(t: number, noche: boolean) {
      ctx!.save(); recortar(noche ? AGUA_LAGO : AGUA_RIO)
      ctx!.globalAlpha = 1
      for (let y = Math.floor(h * .58); y < h; y += 3) {
        const desplazamiento = Math.round(Math.sin(y * .16 + t * 2.4) * (1 + 2 * y / h))
        ctx!.drawImage(muestra, 0, y, w, Math.min(3, h - y), desplazamiento, y, w, Math.min(3, h - y))
      }
      for (let i = 0; i < 46; i++) {
        const progreso = (i / 46 + t * .022) % 1
        const y = h * (.59 + progreso * .41)
        const x = w * (.27 + ((i * .618) % .64)) + Math.sin(t + i) * 6
        pixel(x, y, 4 + progreso * 15, 1, noche ? '#b5bdff' : '#f1feff', (.08 + .2 * Math.sin(t * 1.8 + i) ** 2) * progreso)
      }
      ctx!.restore()
    }
    function nubes(t: number) {
      for (let i = 0; i < 4; i++) {
        const x = ((i * 277 + t * (2 + i * .25)) % (w + 190)) - 140
        const y = h * (.11 + i % 3 * .063)
        pixel(x, y, 110, 3, '#e8e8ff', .22)
        pixel(x + 14, y - 4, 70, 5, '#f4efff', .23)
        pixel(x + 29, y - 8, 29, 6, '#ffffff', .2)
      }
    }
    function estrellas(t: number) {
      for (let i = 0; i < 34; i++) {
        const x = ((i * 79 + 173) % 790) + 90, y = 14 + ((i * 47) % 195)
        const brillo = .12 + .67 * Math.max(0, Math.sin(t * .8 + i * 1.7)) ** 4
        pixel(x, y, 1, 2, '#eee0ff', brillo)
        if (i % 6 === 0) pixel(x - 1, y + 1, 3, 1, '#e9e0ff', brillo * .65)
      }
      const paso = t % 22
      if (paso > 16 && paso < 17.7) {
        const p = (paso - 16) / 1.7
        for (let j = 0; j < 16; j++) pixel(w * (.34 + p * .25) - j * 2, h * (.09 + p * .16) - j, 2, 1, '#f9e9ff', Math.sin(p * Math.PI) * (1 - j / 16) * .8)
      }
    }
    function bosque(t: number) {
      // Los dos saltos de agua se animan dentro de la roca; el resto del paisaje permanece inmóvil.
      for (const [x, y, ancho, alto] of [[.109,.684,.058,.047], [.235,.792,.05,.075]]) {
        ctx!.save(); ctx!.beginPath(); ctx!.rect(w*x,h*y,w*ancho,h*alto); ctx!.clip()
        for (let j = 0; j < 9; j++) {
          const progreso = (t * .8 + j / 9) % 1
          pixel(w * (x + ancho * ((j * .37) % 1)), h * (y + progreso * alto), 2, 5, '#d9f5ff', .4 * Math.sin(progreso * Math.PI))
        }
        ctx!.restore()
      }
      for (let i = 0; i < 15; i++) {
        const p = (i / 15 + t * .032) % 1
        const x = w * (.15 + ((i * .37) % .7)) + p * 32 + Math.sin(t + i) * 12
        pixel(x, h * p, 3, 1, i % 3 ? '#a8bd7c' : '#dcd9a0', Math.sin(p * Math.PI) * .65)
        pixel(x + 1, h * p + 1, 2, 1, '#687d64', Math.sin(p * Math.PI) * .6)
      }
    }
    function biblioteca(t: number) {
      // Lluvia sólo en la apertura central, nunca sobre libros, suelo o marcos.
      ctx!.save(); recortar([[37,25],[39,19],[43,17],[49,25],[53,19],[58,17],[63,23],[64,65],[37,65]])
      for (let i = 0; i < 65; i++) {
        const p = (i / 65 + t * (.29 + (i % 3) * .04)) % 1
        const x = w * (.33 + ((i * .618) % .36)) - p * 17
        const y = h * (.14 + p * .56)
        pixel(x, y, 1, 6 + i % 4, '#cdd1f9', .18 + i % 3 * .055)
        pixel(x - 1, y + 6, 1, 3, '#dbe1ff', .13)
      }
      ctx!.restore()
      // La llama se ilumina sin mover la vela ni el candelabro.
      pixel(w * .894, h * .592, 2, 9 + Math.sin(t * 8) * 2, '#fff4bf', .32 + .22 * Math.sin(t * 7) ** 2)
      for (let i = 0; i < 10; i++) pixel(w * (.24 + (i * .37) % .53) + Math.sin(t * .2 + i) * 8, h * (.2 + (i * .173 + t * .007) % .62), 1, 1, '#e5c6f0', .12 + .15 * Math.sin(t + i) ** 2)
    }
    const dibujar = (ahora: number) => {
      if (cancelado) return
      cuadro = requestAnimationFrame(dibujar)
      if (ahora - ultimo < 1000 / 24) return
      ultimo = ahora
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height)
      const encuadre = encuadreFondo(canvas.width, canvas.height, w, h)
      ctx.setTransform(encuadre.escala, 0, 0, encuadre.escala, encuadre.x, encuadre.y)
      ctx.imageSmoothingEnabled = false
      const t = ahora / 1000
      if (id === 'rio-azuluna') { agua(t, false); nubes(t) }
      if (id === 'lago-estrellas') { agua(t, true); estrellas(t) }
      if (id === 'bosque-memorias') bosque(t)
      if (id === 'biblioteca-lluvia') biblioteca(t)
      ctx.globalAlpha = 1
    }
    fuente.onload = () => {
      if (cancelado) return
      h = Math.round(w * fuente.naturalHeight / fuente.naturalWidth)
      muestra.width = w; muestra.height = h
      m.imageSmoothingEnabled = false; m.drawImage(fuente, 0, 0, w, h)
      cuadro = requestAnimationFrame(dibujar)
    }
    fuente.src = imagen
    return () => {
      cancelado = true; cancelAnimationFrame(cuadro); observador.disconnect(); fuente.onload = null
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [id, imagen, pausa])
  return <div className="paisaje-vivo" data-paisaje={id} data-pausado={pausa} aria-hidden="true" style={{ backgroundImage: `url("${imagen}")` }}>
    <canvas ref={lienzo} />
  </div>
}

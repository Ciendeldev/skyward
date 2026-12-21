import { useEffect, useState, type CSSProperties } from 'react'
import secuencias from './secuencias.json'
import tranquila from './arte/tranquila.png'
import mimico from './arte/mimico.png'
import magia from './arte/magia.png'
import versiones from './arte/versiones.json'
import { versionarHoja } from '../../personajes/versionarHoja'
import './galeria-animacion.css'

export type PropuestaAnimacionId = 'tranquila' | 'mimico' | 'magia'
const OPCIONES = [
  { id: 'tranquila', letra: 'A', titulo: 'Compañera tranquila', imagen: tranquila,
    accion: 'Lee, pasa una página y te saluda. El cabello termina el gesto después de la mano.',
    frase: 'Ya está anotado. Ahora puedo seguir con este grimorio.',
    uso: 'Para acompañar el inicio y los momentos de calma.' },
  { id: 'mimico', letra: 'B', titulo: 'Comedia chibi', imagen: mimico,
    accion: 'Se acerca al cofre, espera, descubre los dientes y retrocede con las manos arriba.',
    frase: 'Podría haber un grimorio. Sí, ya sé lo de los dientes.',
    uso: 'Para una reacción ocasional; nunca para juzgar un gasto.' },
  { id: 'magia', letra: 'C', titulo: 'Magia delicada', imagen: magia,
    accion: 'Prepara el brazo, levanta el bastón y libera un arco de luz. La capa se asienta al final.',
    frase: 'Una meta cumplida. Creo que merece una magia pequeña.',
    uso: 'Para una meta cumplida o una acción importante.' },
] as const

function useMovimientoReducido() {
  const [reducido, setReducido] = useState(() => typeof window !== 'undefined' &&
    (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animaciones === 'false'))
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const actualizar = () => setReducido(media.matches || document.documentElement.dataset.animaciones === 'false')
    const observer = new MutationObserver(actualizar)
    media.addEventListener('change', actualizar)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-animaciones'] })
    actualizar()
    return () => { media.removeEventListener('change', actualizar); observer.disconnect() }
  }, [])
  return reducido
}

function FotogramaAnimacion({ id, frame }: { id: PropuestaAnimacionId; frame: number }) {
  const opcion = OPCIONES.find(o => o.id === id)!
  const estilo = {
    backgroundImage: `url("${versionarHoja(opcion.imagen, versiones.archivos[`${id}.png`])}")`,
    backgroundPosition: `${(frame % 8) / 7 * 100}% ${Math.floor(frame / 8) / 2 * 100}%`,
  } satisfies CSSProperties
  return <div className="propuesta-animacion-escena" role="img" aria-label={`Frieren: ${opcion.accion}`}>
    <div className="propuesta-animacion-hoja" style={estilo} aria-hidden="true" data-demo={id} data-frame={frame} />
  </div>
}

/** Escena sin controles para situarla en un ambiente; pausa y preferencias muestran la pose inicial. */
export function EscenaAnimacion({ id, pausa = false, repetir = true }: { id: PropuestaAnimacionId; pausa?: boolean; repetir?: boolean }) {
  const [frame, setFrame] = useState(0)
  const [oculta, setOculta] = useState(() => typeof document !== 'undefined' && document.hidden)
  const reducido = useMovimientoReducido()
  const quieta = pausa || reducido || oculta
  const tiempos = secuencias.propuestas[id].duraciones
  useEffect(() => {
    const cambio = () => setOculta(document.hidden)
    document.addEventListener('visibilitychange', cambio)
    return () => document.removeEventListener('visibilitychange', cambio)
  }, [])
  useEffect(() => setFrame(0), [id, quieta])
  useEffect(() => {
    if (quieta || (!repetir && frame === tiempos.length - 1)) return
    const reloj = window.setTimeout(() => setFrame(f => (f + 1) % tiempos.length), tiempos[frame])
    return () => window.clearTimeout(reloj)
  }, [frame, tiempos, quieta, repetir])
  return <div className="propuesta-animacion-integrada escena-animacion-integrada"><FotogramaAnimacion id={id} frame={quieta ? 0 : frame} /></div>
}

function TarjetaAnimacion({ opcion, seleccionada, onElegir, movimientoReducido }: {
  opcion: typeof OPCIONES[number]
  seleccionada: boolean
  onElegir: (id: PropuestaAnimacionId) => void
  movimientoReducido: boolean
}) {
  const [frame, setFrame] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(!movimientoReducido)
  const [reinicio, setReinicio] = useState(0)
  const [oculta, setOculta] = useState(() => typeof document !== 'undefined' && document.hidden)
  const tiempos = secuencias.propuestas[opcion.id].duraciones
  useEffect(() => {
    if (movimientoReducido) { setReproduciendo(false); setFrame(0) }
  }, [movimientoReducido])
  useEffect(() => {
    const cambio = () => setOculta(document.hidden)
    document.addEventListener('visibilitychange', cambio)
    return () => document.removeEventListener('visibilitychange', cambio)
  }, [])
  useEffect(() => {
    if (!reproduciendo || oculta) return
    const reloj = window.setTimeout(() => setFrame(f => (f + 1) % tiempos.length), tiempos[frame])
    return () => window.clearTimeout(reloj)
  }, [frame, reproduciendo, oculta, tiempos, reinicio])
  return <article className="propuesta-animacion" data-elegida={seleccionada}>
    <div className="propuesta-animacion-cabecera"><span>{opcion.letra}</span><h3>{opcion.titulo}</h3></div>
    <FotogramaAnimacion id={opcion.id} frame={frame} />
    <p className="propuesta-animacion-frase">«{opcion.frase}»</p>
    <p className="propuesta-animacion-accion">{opcion.accion}</p>
    <div className="propuesta-animacion-controles">
      <button type="button" onClick={() => setReproduciendo(p => !p)} aria-label={`${reproduciendo ? 'Pausar' : 'Reproducir'} ${opcion.titulo}`}>
        {reproduciendo ? 'Pausar' : 'Reproducir'}
      </button>
      <button type="button" onClick={() => { setFrame(0); setReinicio(n => n + 1); setReproduciendo(true) }} aria-label={`Repetir ${opcion.titulo}`}>Repetir</button>
    </div>
    <label className="propuesta-animacion-fotogramas">
      <span>Examinar poses <output>{String(frame + 1).padStart(2, '0')} / 24</output></span>
      <input type="range" min="0" max="23" value={frame} aria-label={`Fotograma de ${opcion.titulo}`}
        onChange={e => { setReproduciendo(false); setFrame(Number(e.target.value)) }} />
    </label>
    <p className="propuesta-animacion-uso">{opcion.uso}</p>
    <button type="button" className="propuesta-animacion-elegir" aria-pressed={seleccionada} onClick={() => onElegir(opcion.id)}>
      {seleccionada ? 'Dirección elegida' : `Elegir ${opcion.letra}`}
    </button>
  </article>
}

/** Prototipos de una sola actriz: elegir aquí no sustituye arte ni guarda ajustes. */
export function GaleriaAnimacion({ onElegir, seleccion }: { onElegir?: (id: string) => void; seleccion?: string }) {
  const [interna, setInterna] = useState<PropuestaAnimacionId | null>(null)
  const elegida = seleccion === undefined ? interna : seleccion
  const reducido = useMovimientoReducido()
  return <section className="galeria-animacion" aria-label="Tres propuestas de animación para Frieren">
    <p className="galeria-animacion-nota">Pruebas de dirección artística · Frieren · 24 fotogramas por propuesta. Elegí el tipo de actuación que te gusta; las animaciones actuales siguen intactas.</p>
    {reducido && <p className="galeria-animacion-nota">La reproducción automática está detenida por tu preferencia de movimiento. Podés examinar las poses o reproducir una prueba.</p>}
    <div className="galeria-animacion-tarjetas">
      {OPCIONES.map(opcion => <TarjetaAnimacion key={opcion.id} opcion={opcion} seleccionada={elegida === opcion.id} movimientoReducido={reducido}
        onElegir={id => { setInterna(id); onElegir?.(id) }} />)}
    </div>
    <p className="galeria-animacion-resultado" role="status">{elegida ? `Seleccionaste ${OPCIONES.find(o => o.id === elegida)?.titulo}. Esta elección es una propuesta; todavía no cambia la app.` : 'Todavía no hay una dirección elegida.'}</p>
  </section>
}

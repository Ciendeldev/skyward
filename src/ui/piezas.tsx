import { SelectorLila } from './SelectorLila'
import { IconoPropuesta } from '../propuestas/IconosPropuesta'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { infoMoneda, mesActual, moverMes, nombreMes } from '../datos/moneda'
import { useAvisos, type Aviso } from './avisos'
import { NOMBRES } from '../personajes/elenco'
import { t } from '../i18n'
import { RetratoAnimado } from '../personajes/RetratoAnimado'
import '../personajes/personajes.css'

/* El arte se empaqueta con la app (no se pide al servidor), así funciona
   offline y se puede publicar como un solo archivo. */
const ICONOS = import.meta.glob('../arte/iconos/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const CHIBIS = import.meta.glob('../arte/chibi/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

function buscar(mapa: Record<string, string>, archivo: string): string | undefined {
  const clave = Object.keys(mapa).find((k) => k.endsWith('/' + archivo))
  return clave ? mapa[clave] : undefined
}

export function Icono({ nombre, tam = 18 }: { nombre: string; tam?: number }) {
  if (nombre.startsWith('catalogo:')) return <IconoPropuesta categoria={nombre.slice(9)} familia="inventario" tam={tam} />
  const src = buscar(ICONOS, `${nombre}.svg`) ?? buscar(ICONOS, 'coin.svg')
  if (!src) return <span style={{ width: tam, height: tam, display: 'block' }} />
  return (
    <img src={src} width={tam} height={tam} alt=""
         style={{ imageRendering: 'pixelated', display: 'block' }} />
  )
}

export const ICONOS_DISPONIBLES = Object.keys(ICONOS)
  .map((k) => k.split('/').pop()!.replace('.svg', ''))
  .sort()

export type Quien = 'frieren' | 'fern' | 'stark' | 'himmel' | 'heiter' | 'eisen'
export type Cara = 'neutral' | 'cold' | 'happy' | 'sleepy' | 'shock' | 'smug' | 'pout' | 'cheer'

/** Dimensiones originales. Se conserva la escala nativa siempre que cabe;
 *  ampliar usa múltiplos enteros y reducir mantiene la proporción. */
const SPRITE: Record<Quien, { w: number; h: number }> = {
  frieren: { w: 50, h: 55 },
  himmel: { w: 50, h: 80 },
  heiter: { w: 57, h: 77 },
  stark: { w: 59, h: 45 },
  fern: { w: 38, h: 44 },
  eisen: { w: 82, h: 72 },
}

/** La imagen del chibi, para dibujarla en un canvas. */
export function urlChibi(quien: Quien): string | undefined {
  return buscar(CHIBIS, `${quien}.png`)
}

/** Las escenas grandes usan fotogramas reales; las miniaturas conservan el PNG. */
export function Retrato({ quien, cara, tam = 76, escenario = tam >= 64 }: {
  quien: Quien; cara: Cara; tam?: number; escenario?: boolean
}) {
  if (tam >= 64) {
    const estado = cara === 'cheer' ? 'celebrar' : cara === 'smug' ? 'magia'
      : cara === 'sleepy' ? 'dormir' : cara === 'shock' ? 'sorpresa'
      : cara === 'pout' || cara === 'cold' ? 'pensar' : cara === 'happy' ? 'saludar' : 'reposo'
    return <span className={`chibi personaje personaje-${quien}`} style={{ width: tam, height: tam }} aria-hidden="true">
      <RetratoAnimado quien={quien} tam={tam} estado={estado} />
    </span>
  }
  const s = SPRITE[quien]
  const altoDisponible = Math.max(1, tam - (escenario ? 8 : 0))
  const escalaMax = Math.min(altoDisponible / s.h, tam / s.w)
  const escala = escalaMax >= 1 ? Math.floor(escalaMax) : escalaMax
  const ancho = Math.round(s.w * escala)
  return (
    <span className={`chibi personaje personaje-${quien} gesto-${cara} ${escenario ? 'con-escena' : ''}`}
          style={{ width: tam, height: tam }} aria-hidden="true">
      {escenario && <span className="personaje-suelo" />}
      <img
        src={buscar(CHIBIS, `${quien}.png`)}
        alt=""
        width={ancho}
        height={Math.round(ancho * s.h / s.w)}
        style={{ width: ancho, height: 'auto' }}
        draggable={false}
      />
      {escenario && <><span className="personaje-particula p1" /><span className="personaje-particula p2" /></>}
    </span>
  )
}

export function Tile({ etiqueta, valor, sub, tono }: {
  etiqueta: string
  valor: ReactNode
  sub?: string
  tono?: 'up' | 'down' | 'key'
}) {
  return (
    <div className={`tile ${tono ?? ''}`}>
      <span className="lb">{etiqueta}</span>
      <span className="v">{valor}</span>
      {sub && <span className="sub">{sub}</span>}
    </div>
  )
}

/** Barra de maná: el presupuesto de una categoría. */
export function BarraMana({ usado, limite }: { usado: number; limite: number }) {
  const pct = limite > 0 ? (usado / limite) * 100 : 0
  const estado = pct > 100 ? 'over' : pct >= 85 ? 'warn' : ''
  return (
    <div className={`bar ${estado}`}>
      <i style={{ width: `${Math.min(100, Math.max(pct, pct > 0 ? 2 : 0))}%` }} />
    </div>
  )
}

export function Vacio({ titulo, texto, quien = 'frieren', cara = 'sleepy', children }: {
  titulo: string
  texto: string
  quien?: Quien
  cara?: Cara
  children?: ReactNode
}) {
  return (
    <div className="vacio">
      <Retrato quien={quien} cara={cara} tam={76} />
      <div>
        <h3 style={{ color: 'var(--tx-dim)', marginBottom: 4 }}>{titulo}</h3>
        <p>{texto}</p>
      </div>
      {children}
    </div>
  )
}

/** Un personaje diciendo algo, con su nombre y su rol. */
export function Charla({ quien, cara, nombre, rol, children }: {
  quien: Quien
  cara: Cara
  nombre: string
  rol: string
  children: ReactNode
}) {
  const [cerrada, setCerrada] = useState<string | null>(null)
  const clave = `${quien}:${cara}:${typeof children === 'string' ? children : rol}`
  if (cerrada === clave) return null
  return (
    <div className="card charla-card companero-card">
      <div className="charla">
        <div className="charla-cara" key={`${quien}-${cara}`}>
          <Retrato quien={quien} cara={cara} tam={88} />
        </div>
        <div className="charla-texto">
          <p className="charla-quien">{nombre} <span>· {rol}</span></p>
          <p className="charla-dice">{children}</p>
        </div>
      </div>
      <button type="button" className="companero-cerrar" onClick={() => setCerrada(clave)}
              aria-label={t('Cerrar comentario')}><span aria-hidden="true">×</span></button>
    </div>
  )
}

/** Cada diálogo mantiene el foco dentro de la ventana superior. */
const abiertas: HTMLElement[] = []

export function Modal({ titulo, alCerrar, children, ancho }: {
  titulo: string
  alCerrar: () => void
  children: ReactNode
  ancho?: number
}) {
  const contenedor = useRef<HTMLDivElement>(null)
  const cerrarActual = useRef(alCerrar)
  cerrarActual.current = alCerrar
  useEffect(() => {
    const nodo = contenedor.current!
    const anterior = document.activeElement as HTMLElement | null
    const scrollAnterior = document.body.style.overflow
    abiertas.push(nodo)
    document.body.style.overflow = 'hidden'
    const enfocables = () => Array.from(nodo.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], [tabindex]'))
      .filter((e) => !e.hasAttribute('disabled') && e.tabIndex >= 0 && e.getClientRects().length > 0)
    const focoInicial = nodo.querySelector<HTMLElement>('[autofocus]') ?? enfocables().find((e) => e.matches('input, select, textarea, [role=combobox]')) ?? enfocables()[0] ?? nodo
    focoInicial.focus()
    const alTeclear = (e: KeyboardEvent) => {
      if (abiertas[abiertas.length - 1] !== nodo) return
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarActual.current() }
      if (e.key === 'Tab') {
        const lista = enfocables()
        const primero = lista[0] ?? nodo, ultimo = lista[lista.length - 1] ?? nodo
        if (!nodo.contains(document.activeElement) || (e.shiftKey && document.activeElement === primero) || (!e.shiftKey && document.activeElement === ultimo)) {
          e.preventDefault(); (e.shiftKey ? ultimo : primero).focus()
        }
      }
    }
    const mantenerFoco = (e: FocusEvent) => {
      if (abiertas[abiertas.length - 1] === nodo && !nodo.contains(e.target as Node)) (enfocables()[0] ?? nodo).focus()
    }
    document.addEventListener('keydown', alTeclear, true)
    document.addEventListener('focusin', mantenerFoco)
    return () => {
      abiertas.splice(abiertas.indexOf(nodo), 1)
      document.removeEventListener('keydown', alTeclear, true)
      document.removeEventListener('focusin', mantenerFoco)
      document.body.style.overflow = scrollAnterior
      if (anterior?.isConnected) anterior.focus()
    }
  }, [])
  return (
    <div
      className="velo"
      ref={contenedor}
      tabIndex={-1}
      onMouseDown={(e) => { if (e.target === e.currentTarget) alCerrar() }}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div className="modal" style={ancho ? { width: `min(${ancho}px, 100%)` } : undefined}>
        <div className="modal-cab">
          <h2>{titulo}</h2>
          <button className="cerrar" onClick={alCerrar} aria-label={t('Cerrar')}>×</button>
        </div>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>
  )
}

/** ◀ septiembre 2026 ▶ */
export function SelectorMes({ mes, cambiar }: { mes: string; cambiar: (m: string) => void }) {
  const actual = mesActual()
  return (
    <div className="selector-mes">
      <button className="btn chico" onClick={() => cambiar(moverMes(mes, -1))} aria-label={t('Mes anterior')}>‹</button>
      <span className="selector-mes-nombre">{nombreMes(mes)}</span>
      <button className="btn chico" onClick={() => cambiar(moverMes(mes, 1))} aria-label={t('Mes siguiente')}>›</button>
      {mes !== actual && (
        <button className="btn chico" onClick={() => cambiar(actual)}>{t('Hoy')}</button>
      )}
    </div>
  )
}

/** Campo de etiquetas: Enter o coma para agregar, tocá una sugerencia para sumarla. */
export function CampoEtiquetas({ valor, cambiar, sugerencias }: {
  valor: string[]
  cambiar: (v: string[]) => void
  sugerencias: string[]
}) {
  const [texto, setTexto] = useState('')
  const agregar = (t: string) => {
    const e = t.trim().replace(/^#/, '').toLowerCase()
    if (e && !valor.includes(e)) cambiar([...valor, e])
    setTexto('')
  }
  const libres = sugerencias.filter((s) => !valor.includes(s) && s.includes(texto.toLowerCase())).slice(0, 6)
  return (
    <div className="etiquetas">
      <div className="etiquetas-fila">
        {valor.map((e) => (
          <button key={e} type="button" className="chip on" onClick={() => cambiar(valor.filter((x) => x !== e))}
                  aria-label={t('Quitar {nombre}', { nombre: e })}>
            #{e} ×
          </button>
        ))}
        <input
          type="text"
          value={texto}
          onChange={(e) => {
            const v = e.target.value
            if (v.endsWith(',')) agregar(v.slice(0, -1))
            else setTexto(v)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); agregar(texto) }
            if (e.key === 'Backspace' && !texto && valor.length) cambiar(valor.slice(0, -1))
          }}
          onBlur={() => texto && agregar(texto)}
          placeholder={valor.length ? '' : t('viaje, trabajo, cumple...')}
          aria-label={t('Etiquetas')}
        />
      </div>
      {libres.length > 0 && (
        <div className="etiquetas-fila">
          {libres.map((s) => (
            <button key={s} type="button" className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => agregar(s)}>
              #{s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Región de avisos dentro del contenido. Permanece montada para anunciar cambios. */
export function Avisos() {
  const { lista, quitar } = useAvisos()
  return (
    <div className="avisos companero-avisos" aria-live="polite" aria-relevant="additions">
      {lista.map((a) => <AvisoVisible key={a.id} aviso={a} quitar={quitar} />)}
    </div>
  )
}

function AvisoVisible({ aviso: a, quitar }: { aviso: Aviso; quitar: (id: number) => void }) {
  const [punteroDentro, setPunteroDentro] = useState(false)
  const [focoDentro, setFocoDentro] = useState(false)
  const pausado = punteroDentro || focoDentro
  useEffect(() => {
    if (pausado) return
    const temporizador = window.setTimeout(() => quitar(a.id), a.accion ? 12000 : a.reaccion ? 10000 : 6000)
    return () => window.clearTimeout(temporizador)
  }, [a.id, a.accion, a.reaccion, pausado, quitar])
  return (
    <div className={`aviso companero-aviso ${a.reaccion ? 'con-reaccion' : ''}`}
         onPointerEnter={() => setPunteroDentro(true)} onPointerLeave={() => setPunteroDentro(false)}
         onFocusCapture={() => setFocoDentro(true)}
         onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocoDentro(false) }}>
      {a.reaccion && <Retrato quien={a.reaccion.quien} cara={a.reaccion.cara} tam={64} escenario={false} />}
      <div className="aviso-contenido">
        {a.texto && <p className="aviso-resultado">{t(a.texto)}</p>}
        {a.reaccion && (
          <p className="aviso-reaccion"><b>{NOMBRES[a.reaccion.quien]}</b>{' · '}{a.reaccion.linea}</p>
        )}
      </div>
      {a.accion && <button type="button" className="aviso-accion" onClick={() => { a.accion!.hacer(); quitar(a.id) }}>{t(a.accion.nombre)}</button>}
      <button type="button" className="companero-cerrar" onClick={() => quitar(a.id)} aria-label={t('Cerrar aviso')}>
        <span aria-hidden="true">×</span>
      </button>
    </div>
  )
}

/** Selector de ícono entre los que trae la app. */
export function ElegirIcono({ valor, cambiar }: { valor: string; cambiar: (v: string) => void }) {
  return (
    <div className="botones">
      {ICONOS_DISPONIBLES.map((i) => (
        <button key={i} type="button" className={`btn icono-b ${valor === i ? 'on' : ''}`}
                onClick={() => cambiar(i)} aria-label={i}>
          <Icono nombre={i} tam={22} />
        </button>
      ))}
    </div>
  )
}

/** Selector de moneda: las que están en uso (Zirkel → Monedas). */
export function SelectorMoneda({ valor, cambiar, monedas, id }: {
  valor: string
  cambiar: (m: string) => void
  monedas: string[]
  id?: string
}) {
  const lista = monedas.includes(valor) ? monedas : [...monedas, valor]
  return (
    <SelectorLila id={id} value={valor} onValueChange={(valor) => cambiar(valor)}>
      {lista.map((m) => {
        const i = infoMoneda(m)
        return <option key={m} value={m}>{i.nombre} ({i.simbolo})</option>
      })}
    </SelectorLila>
  )
}

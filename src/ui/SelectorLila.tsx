import { Children, Fragment, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './selector-lila.css'

interface Opcion { valor: string; texto: string; grupo?: string; deshabilitada: boolean }
interface PropiedadesOpcion { value?: string | number; label?: string; children?: ReactNode; disabled?: boolean; hidden?: boolean }

function textoDe(nodos: ReactNode): string {
  return Children.toArray(nodos).map((nodo) => {
    if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo)
    return isValidElement<PropiedadesOpcion>(nodo) ? textoDe(nodo.props.children) : ''
  }).join('')
}

/** Reutiliza los datos declarados como option/optgroup sin abrir el menú nativo de Windows. */
function leerOpciones(nodos: ReactNode, grupo?: string, deshabilitado = false): Opcion[] {
  return Children.toArray(nodos).flatMap((nodo): Opcion[] => {
    if (!isValidElement<PropiedadesOpcion>(nodo)) return []
    if (nodo.type === Fragment) return leerOpciones(nodo.props.children, grupo, deshabilitado)
    if (nodo.type === 'optgroup') return leerOpciones(nodo.props.children, nodo.props.label, deshabilitado || !!nodo.props.disabled)
    if (nodo.type !== 'option' || nodo.props.hidden) return []
    const texto = nodo.props.label ?? textoDe(nodo.props.children)
    return [{ valor: String(nodo.props.value ?? texto), texto, grupo, deshabilitada: deshabilitado || !!nodo.props.disabled }]
  })
}

export interface SelectorLilaProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'children' | 'type' | 'onClick'> {
  value: string | number
  onValueChange: (valor: string) => void
  children: ReactNode
  placeholder?: string
  required?: boolean
}

/** Select-only combobox: el foco DOM permanece en el botón y aria-activedescendant recorre la lista. */
export function SelectorLila({ value, onValueChange, children, placeholder = '—', required, id, className = '', disabled,
  'aria-label': etiqueta, 'aria-labelledby': etiquetadoPor, 'aria-describedby': descritoPor, onKeyDown, onBlur, name, ...resto }: SelectorLilaProps) {
  const generado = useId()
  const idControl = id ?? `selector-${generado}`
  const idLista = `${idControl}-lista`
  const boton = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLDivElement>(null)
  const busqueda = useRef({ texto: '', momento: 0 })
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(-1)
  const [idEtiqueta, setIdEtiqueta] = useState<string>()
  const [posicion, setPosicion] = useState({ top: 0, left: 0, width: 0, maxHeight: 300 })
  const opciones = useMemo(() => leerOpciones(children), [children])
  const bloques = useMemo(() => {
    const resultado: { grupo?: string; indices: number[] }[] = []
    opciones.forEach((opcion, indice) => {
      const ultimo = resultado[resultado.length - 1]
      if (ultimo && ultimo.grupo === opcion.grupo) ultimo.indices.push(indice)
      else resultado.push({ grupo: opcion.grupo, indices: [indice] })
    })
    return resultado
  }, [opciones])
  const seleccionada = opciones.findIndex((opcion) => opcion.valor === String(value))
  const habilitadas = opciones.map((opcion, indice) => opcion.deshabilitada ? -1 : indice).filter((indice) => indice >= 0)
  const host = boton.current?.closest<HTMLElement>('[role="dialog"]') ?? document.body

  useLayoutEffect(() => {
    if (etiqueta || etiquetadoPor) return
    const contenedor = boton.current?.closest('label, .campo')
    const texto = contenedor?.querySelector<HTMLElement>('.lb, span:not(.selector-lila-valor):not(.selector-lila-flecha)')
    if (!texto) return
    if (!texto.id) texto.id = `${idControl}-etiqueta`
    setIdEtiqueta(texto.id)
  }, [etiqueta, etiquetadoPor, idControl])

  function abrir(indice = seleccionada >= 0 && !opciones[seleccionada].deshabilitada ? seleccionada : habilitadas[0] ?? -1) {
    if (disabled || !habilitadas.length) return
    setActivo(indice)
    setAbierto(true)
    busqueda.current = { texto: '', momento: 0 }
  }
  function cerrar(restaurar = true) {
    setAbierto(false)
    busqueda.current = { texto: '', momento: 0 }
    if (restaurar) boton.current?.focus({ preventScroll: true })
  }
  function elegir(indice: number, restaurar = true) {
    const opcion = opciones[indice]
    if (!opcion || opcion.deshabilitada) return
    onValueChange(opcion.valor)
    cerrar(restaurar)
  }
  function mover(pasos: number) {
    const actual = habilitadas.indexOf(activo)
    const siguiente = Math.max(0, Math.min(habilitadas.length - 1, actual + pasos))
    setActivo(habilitadas[siguiente] ?? -1)
  }
  function buscar(letra: string) {
    const ahora = Date.now()
    const anterior = ahora - busqueda.current.momento < 700 ? busqueda.current.texto : ''
    const texto = anterior + letra
    busqueda.current = { texto, momento: ahora }
    const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
    const repetido = [...texto].every((s) => s === texto[0])
    const prefijo = normalizar(repetido ? letra : texto)
    const desde = repetido ? activo + 1 : Math.max(0, activo)
    const orden = [...habilitadas.filter((n) => n >= desde), ...habilitadas.filter((n) => n < desde)]
    const encontrado = orden.find((n) => normalizar(opciones[n].texto.trim()).startsWith(prefijo))
    if (encontrado !== undefined) setActivo(encontrado)
  }

  useLayoutEffect(() => {
    if (!abierto) return
    const colocar = () => {
      const rect = boton.current?.getBoundingClientRect()
      if (!rect) return
      const visual = window.visualViewport
      const x = visual?.offsetLeft ?? 0, y = visual?.offsetTop ?? 0
      const ancho = visual?.width ?? window.innerWidth, alto = visual?.height ?? window.innerHeight
      if (rect.bottom < y + 8 || rect.top > y + alto - 8) { setAbierto(false); return }
      const debajo = y + alto - rect.bottom - 12, encima = rect.top - y - 12
      const arriba = debajo < Math.min(240, opciones.length * 44 + 12) && encima > debajo
      const maxHeight = Math.max(44, Math.min(320, arriba ? encima : debajo))
      const width = Math.min(Math.max(rect.width, 200), ancho - 16)
      // Medir con el ancho definitivo evita un salto al abrir una lista corta hacia arriba.
      if (lista.current) lista.current.style.width = `${width}px`
      const contenido = Math.min(maxHeight, lista.current ? lista.current.scrollHeight + 2 : maxHeight)
      setPosicion({ top: arriba ? Math.max(y + 8, rect.top - contenido - 5) : rect.bottom + 5,
        left: Math.max(x + 8, Math.min(rect.left, x + ancho - width - 8)), width, maxHeight })
    }
    colocar()
    window.addEventListener('resize', colocar)
    document.addEventListener('scroll', colocar, true)
    window.visualViewport?.addEventListener('resize', colocar)
    window.visualViewport?.addEventListener('scroll', colocar)
    return () => {
      window.removeEventListener('resize', colocar)
      document.removeEventListener('scroll', colocar, true)
      window.visualViewport?.removeEventListener('resize', colocar)
      window.visualViewport?.removeEventListener('scroll', colocar)
    }
  }, [abierto, opciones.length])

  useEffect(() => {
    if (!abierto) return
    lista.current?.querySelector<HTMLElement>(`[data-indice="${activo}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [abierto, activo])

  useEffect(() => {
    if (!abierto) return
    const afuera = (evento: PointerEvent) => {
      const destino = evento.target as Node
      if (!boton.current?.contains(destino) && !lista.current?.contains(destino)) cerrar(false)
    }
    // Antes del manejador Escape del diálogo padre; nunca cierra el formulario por explorar opciones.
    const teclado = (evento: KeyboardEvent) => {
      if (document.activeElement !== boton.current) return
      if (evento.key === 'Tab') { if (activo >= 0) elegir(activo, false); else cerrar(false); return }
      if (evento.key === 'Escape') { evento.preventDefault(); evento.stopPropagation(); cerrar(); return }
      if (evento.ctrlKey || evento.metaKey) return
      if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(evento.key)) {
        evento.preventDefault(); evento.stopPropagation()
        if (evento.key === 'ArrowDown') mover(1)
        if (evento.key === 'ArrowUp') { if (evento.altKey) cerrar(); else mover(-1) }
        if (evento.key === 'Home') setActivo(habilitadas[0] ?? -1)
        if (evento.key === 'End') setActivo(habilitadas[habilitadas.length - 1] ?? -1)
        if (evento.key === 'Enter' || evento.key === ' ') elegir(activo)
      } else if (evento.key.length === 1 && !evento.altKey) { evento.preventDefault(); evento.stopPropagation(); buscar(evento.key) }
    }
    document.addEventListener('pointerdown', afuera, true)
    window.addEventListener('keydown', teclado, true)
    return () => { document.removeEventListener('pointerdown', afuera, true); window.removeEventListener('keydown', teclado, true) }
  })

  useEffect(() => { if (disabled) setAbierto(false) }, [disabled])

  return <>
    {name && <input type="hidden" name={name} value={String(value)} disabled={disabled} />}
    <button {...resto} ref={boton} id={idControl} type="button" role="combobox" className={`selector-lila ${className}`}
      disabled={disabled || !habilitadas.length} aria-label={etiqueta} aria-labelledby={etiquetadoPor ?? idEtiqueta}
      aria-describedby={[descritoPor, etiqueta ? `${idControl}-valor` : undefined].filter(Boolean).join(' ') || undefined}
      aria-expanded={abierto} aria-haspopup="listbox" aria-controls={abierto ? idLista : undefined} aria-required={required}
      aria-activedescendant={abierto && activo >= 0 ? `${idLista}-${activo}` : undefined}
      onClick={() => abierto ? cerrar() : abrir()}
      onBlur={(evento) => { onBlur?.(evento); if (!lista.current?.contains(evento.relatedTarget)) setAbierto(false) }}
      onKeyDown={(evento) => {
        onKeyDown?.(evento)
        if (evento.defaultPrevented || abierto || evento.ctrlKey || evento.metaKey) return
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(evento.key)) {
          evento.preventDefault()
          abrir(evento.key === 'End' ? habilitadas[habilitadas.length - 1] : evento.key === 'Home' ? habilitadas[0] : undefined)
        } else if (evento.key.length === 1 && evento.key !== ' ' && !evento.altKey) {
          evento.preventDefault(); abrir(); buscar(evento.key)
        }
      }}>
      <span id={`${idControl}-valor`} className="selector-lila-valor">{opciones[seleccionada]?.texto ?? placeholder}</span>
      <span className="selector-lila-flecha" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16" focusable="false">
          <path d="M4 6 8 10 12 6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
    {abierto && createPortal(
      <div ref={lista} id={idLista} role="listbox" className="selector-lila-lista" style={posicion}
        aria-label={etiqueta} aria-labelledby={etiquetadoPor ?? idEtiqueta ?? idControl}
        onMouseDown={(evento) => evento.preventDefault()}>
        {bloques.map((bloque, numero) => <div key={numero} role={bloque.grupo ? 'group' : 'presentation'} aria-labelledby={bloque.grupo ? `${idLista}-grupo-${numero}` : undefined}>
          {bloque.grupo && <div id={`${idLista}-grupo-${numero}`} className="selector-lila-grupo">{bloque.grupo}</div>}
          {bloque.indices.map((indice) => {
            const opcion = opciones[indice]
            return <div key={indice} id={`${idLista}-${indice}`} role="option" aria-selected={indice === activo} aria-disabled={opcion.deshabilitada || undefined}
              data-indice={indice} data-activa={indice === activo} data-elegida={indice === seleccionada} className="selector-lila-opcion"
              onPointerMove={() => { if (!opcion.deshabilitada) setActivo(indice) }} onClick={() => elegir(indice)}>
              <span>{opcion.texto}</span><span className="selector-lila-check" aria-hidden="true">{indice === seleccionada ? '✓' : ''}</span>
            </div>
          })}
        </div>)}
      </div>, host,
    )}
  </>
}

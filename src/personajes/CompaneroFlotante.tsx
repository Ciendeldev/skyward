import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { db } from '../datos/db'
import { useAjustes } from '../datos/consultas'
import type { Movimiento, TipoMovimiento } from '../datos/tipos'
import { t, useIdioma } from '../i18n'
import { avisar, type Aviso } from '../ui/avisos'
import { Modal, type Quien } from '../ui/piezas'
import { RetratoAnimado } from './RetratoAnimado'
import { type EstadoAnimacion } from './actuaciones'
import { bolsaDeGestos } from './azarMascota'
import { NOMBRES } from './elenco'
import { PERSONAJES_MASCOTA, FRASES_MASCOTA, elegirFraseMascota } from './mascotas'
import { usePausaPersonaje } from './usePausaPersonaje'
import { crearPulsacionMascota } from './pulsacionMascota'
import { avanzarPaseo, crearPaseo, detenerPaseo, iniciarPaseo } from './paseoMascota'
import './companero-flotante.css'

const ACCIONES: { tipo: TipoMovimiento; texto: string; etiqueta: string; simbolo: string }[] = [
  { tipo: 'gasto', texto: 'Gasto', etiqueta: 'Registrar un gasto', simbolo: '−' },
  { tipo: 'ingreso', texto: 'Ingreso', etiqueta: 'Registrar un ingreso', simbolo: '+' },
  { tipo: 'transferencia', texto: 'Transferir', etiqueta: 'Transferir entre mis cuentas', simbolo: '⇄' },
]
function personajeAlAzar(anterior?: Quien): Quien {
  const opciones = PERSONAJES_MASCOTA.filter(p => p !== anterior)
  return opciones[Math.floor(Math.random() * opciones.length)] ?? 'frieren'
}
function hayEdicion(): boolean {
  return !!document.querySelector('[role="dialog"], dialog[open], [role="combobox"][aria-expanded="true"]') ||
    !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')
}
const RITMO_PASEO: Record<Quien, number> = { frieren: .7, fern: .8, stark: 1, himmel: .9, heiter: .75, eisen: .65 }

/** La mascota es el acceso. No abre globos ni paneles automáticamente. */
export function CompaneroFlotante({ seccion, onNuevo, suspendido = false }: {
  seccion: string
  onNuevo: (base?: Partial<Movimiento>) => void
  suspendido?: boolean
}) {
  useIdioma()
  const ajustes = useAjustes()
  const preferencia = ajustes?.mascota ?? 'frieren'
  const [sorteado, setSorteado] = useState<Quien>(() => personajeAlAzar())
  const quien = preferencia === 'azar' ? sorteado : preferencia
  const [abierto, setAbierto] = useState(false)
  const [pausaManual, setPausaManual] = useState(false)
  const [ocupado, setOcupado] = useState(hayEdicion)
  const [frase, setFrase] = useState<{ quien: Quien; texto: string }>({ quien, texto: FRASES_MASCOTA[quien][0] })
  const [gesto, setGesto] = useState<{ estado: EstadoAnimacion; pulso: number }>({ estado: 'reposo', pulso: 0 })
  const [paseo, setPaseo] = useState(crearPaseo)
  const [bajoPuntero, setBajoPuntero] = useState(false)
  const [conFoco, setConFoco] = useState(false)
  const [presionada, setPresionada] = useState(false)
  const retenida = bajoPuntero || conFoco || presionada
  const desplazamiento = useRef<HTMLDivElement>(null)
  const [reaccionPendiente, setReaccionPendiente] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const pausaSistema = usePausaPersonaje(ajustes?.animaciones !== false)
  const ultimoGesto = useRef<EstadoAnimacion>('saludar')
  const bolsaManual = useRef<EstadoAnimacion[]>([])
  const botonMascota = useRef<HTMLButtonElement>(null)
  const botonNuevo = useRef<HTMLButtonElement>(null)
  const panelAnterior = useRef(false)
  const devolverFocoAlMas = useRef(false)
  const companeros = ajustes?.companeros !== false
  const visible = companeros && ajustes?.mascotaOculta !== true
  const pausado = pausaSistema || pausaManual || suspendido
  const fraseActual = frase.quien === quien ? frase.texto : FRASES_MASCOTA[quien][0]
  const ocultarActual = useRef<() => void>(() => {})
  const [pulsacion] = useState(() => crearPulsacionMascota(() => ocultarActual.current()))

  async function ocultar() {
    devolverFocoAlMas.current = true
    try {
      await db.ajustes.update(1, { mascotaOculta: true })
      setAbierto(false)
      setBajoPuntero(false); setConFoco(false); setPresionada(false)
      botonNuevo.current?.focus({ preventScroll: true })
      avisar(t('Mascota oculta. Podés mostrarla en Ajustes.'), {
        nombre: t('Deshacer'), hacer: () => { void db.ajustes.update(1, { mascotaOculta: false }).catch(() => avisar(t('No se pudo guardar. Intentá de nuevo.'))) },
      })
    } catch { devolverFocoAlMas.current = false; avisar(t('No se pudo guardar. Intentá de nuevo.')) }
  }
  useEffect(() => { ocultarActual.current = () => { void ocultar() } })
  useEffect(() => () => pulsacion.cancelar(), [pulsacion])

  function actuar(estado: EstadoAnimacion) {
    ultimoGesto.current = estado
    setPaseo(detenerPaseo)
    setGesto(actual => ({ estado, pulso: actual.pulso + 1 }))
  }
  function otraFrase() { setFrase({ quien, texto: elegirFraseMascota(quien, fraseActual) }) }
  function otroGesto() {
    bolsaManual.current = bolsaManual.current.filter(g => g !== ultimoGesto.current)
    if (!bolsaManual.current.length) bolsaManual.current = bolsaDeGestos(quien, ultimoGesto.current)
    actuar(bolsaManual.current.shift() ?? 'saludar')
  }
  async function elegirCompanero(personaje: Quien | 'azar') {
    if (guardando) return
    setGuardando(true)
    try {
      await db.ajustes.update(1, { mascota: personaje })
      if (personaje === 'azar') setSorteado(personajeAlAzar(quien))
    } catch { avisar(t('No se pudo guardar. Intentá de nuevo.')) }
    finally { setGuardando(false) }
  }
  useEffect(() => {
    bolsaManual.current = []
    ultimoGesto.current = 'caminar'
    setPaseo(crearPaseo())
    setGesto(actual => ({ estado: 'caminar', pulso: actual.pulso + 1 }))
    setFrase({ quien, texto: elegirFraseMascota(quien) })
  }, [quien])
  useEffect(() => { setAbierto(false) }, [seccion])
  useEffect(() => {
    const elemento = desplazamiento.current
    if (!elemento) return
    const observador = new ResizeObserver(() => {
      const limite = Math.max(0, elemento.clientWidth - 100)
      setPaseo(actual => {
        if (limite > 0 && actual.x >= -limite && actual.destino >= -limite) return actual
        const x = Math.max(-limite, Math.min(0, actual.x))
        if (!actual.andando && actual.x === x) return actual
        return { ...actual, x, origen: x, destino: x, andando: false }
      })
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [visible])
  useEffect(() => {
    if (suspendido || !visible) {
      setAbierto(false); setBajoPuntero(false); setConFoco(false); setPresionada(false); pulsacion.cancelar()
    }
  }, [suspendido, visible, pulsacion])
  useEffect(() => {
    const restaurar = !abierto && !suspendido && (devolverFocoAlMas.current || panelAnterior.current)
    panelAnterior.current = abierto
    if (!restaurar) return
    // Esperar la retirada del diálogo y su propia restauración de foco.
    const frame = requestAnimationFrame(() => {
      if (hayEdicion()) return
      const destino = devolverFocoAlMas.current ? botonNuevo.current : botonMascota.current
      destino?.focus({ preventScroll: true })
      devolverFocoAlMas.current = false
    })
    return () => cancelAnimationFrame(frame)
  }, [abierto, suspendido, visible])
  useEffect(() => {
    const actualizar = () => setOcupado(hayEdicion())
    const observador = new MutationObserver(actualizar)
    observador.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] })
    document.addEventListener('focusin', actualizar)
    document.addEventListener('focusout', actualizar)
    actualizar()
    return () => {
      observador.disconnect()
      document.removeEventListener('focusin', actualizar)
      document.removeEventListener('focusout', actualizar)
    }
  }, [])
  useEffect(() => {
    if (!companeros) return
    const alAvisar = (evento: Event) => {
      if ((evento as CustomEvent<Aviso>).detail?.reaccion) setReaccionPendiente(true)
    }
    window.addEventListener('skyward:aviso', alAvisar)
    return () => window.removeEventListener('skyward:aviso', alAvisar)
  }, [companeros])
  useEffect(() => {
    if (!reaccionPendiente || ocupado || pausado || !companeros) return
    actuar('celebrar')
    setReaccionPendiente(false)
  }, [reaccionPendiente, ocupado, pausado, companeros])

  const pausaFlotante = pausado || ocupado || abierto || retenida || !visible
  const retrato = (enPanel: boolean) => <RetratoAnimado key={`${quien}:${gesto.pulso}`} quien={quien} tam={enPanel ? 192 : 144}
    estado={gesto.estado} pausado={enPanel ? pausado : pausaFlotante} alternar aleatorio soloPersonaje
    velocidad={enPanel ? 1 : RITMO_PASEO[quien]}
    onActuacion={actual => {
      ultimoGesto.current = actual
      if (!enPanel && actual === 'caminar') {
        const limite = Math.max(0, (desplazamiento.current?.clientWidth ?? 0) - 100)
        setPaseo(anterior => iniciarPaseo(anterior, limite))
      }
    }}
    onFotograma={enPanel ? undefined : fotograma => {
      setPaseo(actual => fotograma.estado === 'caminar'
        ? avanzarPaseo(actual, fotograma.indice, fotograma.total) : detenerPaseo(actual))
    }} />

  return <>
    <aside className="companero-dock" data-con-personaje={visible} hidden={suspendido || abierto}
      aria-label={t('Mascota y registro rápido')}>
      {visible && <div className="mascota-trayecto" data-personaje={quien}
        data-paseo={paseo.andando ? paseo.direccion : 'quieto'} data-pausado={pausaFlotante}
        style={{ '--desplazamiento-paseo': `${paseo.x}px` } as CSSProperties}>
        <div ref={desplazamiento} className="mascota-desplazamiento"><button ref={botonMascota} type="button" className="mascota-flotante"
        onClick={e => { const consumida = pulsacion.consumirClick(); if (e.detail === 0 || !consumida) { otraFrase(); setAbierto(true) } }}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setBajoPuntero(true) }}
        onPointerLeave={e => { if (e.pointerType === 'mouse') setBajoPuntero(false) }}
        onFocus={() => setConFoco(true)} onBlur={() => { setConFoco(false); setPresionada(false); pulsacion.cancelar() }}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setPresionada(true)
          pulsacion.iniciar(e.pointerId, e.clientX, e.clientY)
        }}
        onPointerMove={e => pulsacion.mover(e.pointerId, e.clientX, e.clientY)}
        onPointerUp={e => { pulsacion.terminar(e.pointerId); setPresionada(false) }}
        onPointerCancel={() => { pulsacion.cancelar(); setPresionada(false) }}
        onLostPointerCapture={() => { pulsacion.cancelar(); setPresionada(false) }}
        onContextMenu={e => e.preventDefault()}
        aria-label={t('Hablar con {nombre}', { nombre: NOMBRES[quien] })} aria-haspopup="dialog" aria-expanded={abierto}
        title={t('Tocá para hablar. Mantené presionado para ocultar.')}>{retrato(false)}</button></div>
      </div>}
      <button ref={botonNuevo} type="button" className="companero-nuevo" onClick={() => { if (!hayEdicion()) onNuevo({ tipo: 'gasto' }) }}
        aria-label={t('Nuevo movimiento')} title={t('Nuevo movimiento')}><span aria-hidden="true">+</span></button>
    </aside>
    {abierto && companeros && !suspendido && <div className="mascota-ventana">
      <Modal titulo={t('{nombre}, de guardia', { nombre: NOMBRES[quien] })} alCerrar={() => setAbierto(false)} ancho={360}>
        <div className="mascota-escena">{retrato(true)}</div>
        <p className="mascota-frase" aria-live="polite" aria-atomic="true">{t(fraseActual)}</p>
        <div className="mascota-jugar">
          <button type="button" onClick={otraFrase}>{t('Otra frase')}</button>
          <button type="button" onClick={otroGesto} disabled={pausado}>{t('Otro gesto')}</button>
          <button type="button" onClick={() => setPausaManual(p => !p)} disabled={pausaSistema}
            aria-pressed={pausaManual}>{t(pausaManual ? 'Reanudar mascota' : 'Pausar mascota')}</button>
        </div>
        <button type="button" className="mascota-ocultar" onClick={() => { void ocultar() }}>{t('Ocultar mascota')}</button>
        <fieldset className="mascota-eleccion">
          <legend>{t('Elegí tu compañero')}</legend>
          <div className="mascota-elenco">{PERSONAJES_MASCOTA.map(p => <button type="button" key={p} disabled={guardando}
            aria-pressed={preferencia === p} onClick={() => elegirCompanero(p)}>
            <span>{NOMBRES[p]}</span>{preferencia === p && <span aria-hidden="true">✦</span>}
          </button>)}</div>
          <button type="button" className="mascota-sorpresa" onClick={() => elegirCompanero('azar')} disabled={guardando}
            aria-pressed={preferencia === 'azar'}>{t('Al azar al entrar')} <span aria-hidden="true">✧</span></button>
        </fieldset>
        <div className="companero-acciones" role="group" aria-label={t('Registro rápido')}>
          {ACCIONES.map(accion => <button type="button" key={accion.tipo} className={`companero-accion accion-${accion.tipo}`}
            onClick={() => { setAbierto(false); onNuevo({ tipo: accion.tipo }) }} aria-label={t(accion.etiqueta)}>
            <span className="companero-signo" aria-hidden="true">{accion.simbolo}</span><span>{t(accion.texto)}</span>
          </button>)}
        </div>
      </Modal>
    </div>}
  </>
}

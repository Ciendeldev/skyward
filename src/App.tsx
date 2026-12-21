import { SelectorLila } from './ui/SelectorLila'
import { CalendarioFecha, fechaCompleta } from './ui/CalendarioFecha'
import { fechaEnMes, resolverFechaInicio } from './ui/fechasCalendario'
import { useFechaActual } from './ui/useFechaActual'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './datos/db'
import { hashPin } from './datos/adjuntos'
import { procesarRituales } from './datos/rituales'
import { hoy, mesActual } from './datos/moneda'
import type { GastoGrupo, Movimiento } from './datos/tipos'
import { avisar } from './ui/avisos'
import { Avisos, Icono, Retrato } from './ui/piezas'
import { LogoFrieren } from './ui/LogoFrieren'
import { Aussicht } from './pantallas/Aussicht'
import { Beutel } from './pantallas/Beutel'
import { Chronik } from './pantallas/Chronik'
import { EditorMovimiento } from './pantallas/EditorMovimiento'
import { EditorGastoGrupo, Gefaehrten } from './pantallas/Gefaehrten'
import { Rituale } from './pantallas/Rituale'
import { Schatzkammer } from './pantallas/Schatzkammer'
import { Segen } from './pantallas/Segen'
import { Versprechen } from './pantallas/Versprechen'
import { Vorrat } from './pantallas/Vorrat'
import { Zauberbuch } from './pantallas/Zauberbuch'
import { aplicarTema, Zirkel } from './pantallas/Zirkel'
import { establecerIdioma, IDIOMAS, t, useIdioma, type Idioma } from './i18n'
import { CompaneroFlotante } from './personajes/CompaneroFlotante'
import { AvisoNube, CerrarSesion, EstadoNube } from './nube/SesionNube'
import './ui/menu-mas.css'

const SECCIONES = [
  { id: 'aussicht', nombre: 'Inicio', icono: 'journey', tab: true },
  { id: 'chronik', nombre: 'Movimientos', icono: 'hourglass', tab: true },
  { id: 'beutel', nombre: 'Cuentas', icono: 'bag', tab: true },
  { id: 'zauberbuch', nombre: 'Informes', icono: 'grimoire', tab: false },
  { id: 'vorrat', nombre: 'Presupuestos', icono: 'potion', tab: false },
  { id: 'schatzkammer', nombre: 'Metas', icono: 'mimic', tab: false },
  { id: 'rituale', nombre: 'Pagos recurrentes', icono: 'staff', tab: false },
  { id: 'segen', nombre: 'Beneficios', icono: 'ring', tab: false },
  { id: 'gefaehrten', nombre: 'Compartidos', icono: 'flower', tab: false },
  { id: 'versprechen', nombre: 'Deudas y préstamos', icono: 'sword', tab: false },
] as const

const GRUPOS_MENU = [
  { nombre: 'Tu día a día', secciones: ['aussicht', 'chronik', 'beutel'] },
  { nombre: 'Planificar', secciones: ['vorrat', 'schatzkammer', 'rituale'] },
  { nombre: 'Herramientas', secciones: ['zauberbuch', 'segen', 'gefaehrten', 'versprechen'] },
] as const

type Editor = { movimiento?: Movimiento; base?: Partial<Movimiento> }
const seccionActual = () => {
  const id = window.location.hash.slice(1)
  return id === 'zirkel' || SECCIONES.some((s) => s.id === id) ? id : 'aussicht'
}

export default function App() {
  const [seccion, setSeccion] = useState(seccionActual)
  const seccionRef = useRef(seccion)
  const [mes, setMes] = useState(mesActual())
  const fechaActual = useFechaActual()
  const [fechaInicio, setFechaInicio] = useState<string | null>(null)
  const [vistaActividad, setVistaActividad] = useState<'recientes' | 'dia'>('recientes')
  const fechaConsulta = resolverFechaInicio(fechaInicio, fechaActual)
  const mesInicio = fechaConsulta.slice(0, 7)
  const [calendarioAbierto, setCalendarioAbierto] = useState(false)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [editorGrupo, setEditorGrupo] = useState<GastoGrupo | null>(null)
  const [mas, setMas] = useState(false)
  const ajustes = useLiveQuery(() => db.ajustes.get(1), [])
  const [abierta, setAbierta] = useState(false)
  const idioma = useIdioma()

  const ir = (id: string) => {
    if (id === 'aussicht') { setFechaInicio(null); setMes(hoy().slice(0, 7)); setVistaActividad('recientes') }
    seccionRef.current = id
    setSeccion(id); setMas(false)
    window.location.hash = id
    window.scrollTo({ top: 0 })
  }
  const nuevo = (base?: Partial<Movimiento>) => setEditor({ base })
  // un gasto compartido se edita desde su grupo, que mantiene las partes de todos
  const editar = async (m: Movimiento) => {
    const g = m.gastoGrupoId ? await db.gastosGrupo.get(m.gastoGrupoId) : undefined
    if (g) setEditorGrupo(g)
    else setEditor({ movimiento: m })
  }

  useEffect(() => {
    const actualizar = () => aplicarTema(ajustes?.tema)
    actualizar()
    const sistema = window.matchMedia('(prefers-color-scheme: dark)')
    sistema.addEventListener('change', actualizar)
    return () => sistema.removeEventListener('change', actualizar)
  }, [ajustes?.tema])
  useEffect(() => {
    establecerIdioma(ajustes?.idioma ?? 'es')
    document.documentElement.dataset.animaciones = String(ajustes?.animaciones !== false)
    document.documentElement.dataset.companeros = String(ajustes?.companeros !== false)
  }, [ajustes?.idioma, ajustes?.animaciones, ajustes?.companeros])
  useEffect(() => {
    const cambiar = () => {
      const siguiente = seccionActual()
      if (siguiente === 'aussicht' && seccionRef.current !== siguiente) {
        setFechaInicio(null)
        setMes(hoy().slice(0, 7))
        setVistaActividad('recientes')
      }
      seccionRef.current = siguiente
      setSeccion(siguiente); setMas(false)
    }
    window.addEventListener('hashchange', cambiar)
    return () => window.removeEventListener('hashchange', cambiar)
  }, [])
  useEffect(() => {
    document.documentElement.lang = idioma
    const actual = SECCIONES.find((s) => s.id === seccion)
    document.title = `${t(actual?.nombre ?? 'Ajustes')} · Skyward`
  }, [seccion, idioma])
  useEffect(() => { if (seccion === 'aussicht') setMes(mesInicio) }, [seccion, mesInicio])

  const elegirFecha = (fecha: string) => {
    ir('aussicht')
    setFechaInicio(fecha === hoy() ? null : fecha)
    setMes(fecha.slice(0, 7))
    setVistaActividad('dia')
  }
  const cambiarMesInicio = (siguiente: string) => {
    setFechaInicio(siguiente === fechaActual.slice(0, 7) ? null : fechaEnMes(fechaConsulta, siguiente))
    setMes(siguiente)
    setVistaActividad('recientes')
  }

  // Los rituales automáticos se anotan al abrir y cada vez que la app
  // vuelve al frente (por si quedó abierta de un día para el otro).
  useEffect(() => {
    let ultimo = ''
    const revisar = async () => {
      if (document.visibilityState !== 'visible' || ultimo === hoy()) return
      ultimo = hoy()
      const n = await procesarRituales()
      if (n > 0) avisar(t('Heiter registró {n} pagos recurrentes.', { n }), undefined, 'ritualAnotado')
    }
    revisar()
    document.addEventListener('visibilitychange', revisar)
    return () => document.removeEventListener('visibilitychange', revisar)
  }, [])

  // Atajos de escritorio: N para cargar un movimiento.
  useEffect(() => {
    function alTeclear(e: KeyboardEvent) {
      const enCampo = ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName ?? '')
      if (enCampo || (e.target as HTMLElement)?.isContentEditable || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || (ajustes?.pinHash && !abierta)) return
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setEditor({}) }
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [ajustes?.pinHash, abierta])

  if (ajustes === undefined) return null
  if (ajustes?.pinHash && !abierta) return <Sello hash={ajustes.pinHash} abrir={() => setAbierta(true)} />

  const pantalla = () => {
    switch (seccion) {
      case 'chronik': return <Chronik editar={editar} duplicar={(m) => nuevo(duplicado(m))} />
      case 'vorrat': return <Vorrat mes={mes} setMes={setMes} />
      case 'beutel': return <Beutel nuevoMovimiento={nuevo} />
      case 'rituale': return <Rituale nuevoMovimiento={nuevo} />
      case 'versprechen': return <Versprechen />
      case 'segen': return <Segen editar={editar} />
      case 'gefaehrten': return <Gefaehrten />
      case 'schatzkammer': return <Schatzkammer />
      case 'zauberbuch': return <Zauberbuch mes={mes} setMes={setMes} />
      case 'zirkel': return <Zirkel irA={ir} />
      default: return <Aussicht mes={mesInicio} fecha={fechaConsulta} fechaHoy={fechaActual} setMes={cambiarMesInicio} irA={ir} editar={editar} nuevoMovimiento={nuevo}
        vistaActividad={vistaActividad} setVistaActividad={setVistaActividad} />
    }
  }

  const enMas = !SECCIONES.find((s) => s.id === seccion)?.tab

  return (
    <div className="app">
      <a className="saltar" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus() }}>{t('Saltar al contenido')}</a>
      <nav className="rail" aria-label={t('Secciones')}>
        <div className="rail-marca">
          <LogoFrieren tam={48} />
          <span><b>Skyward</b><small>{t('Oro para grimorios')}</small></span>
        </div>
        <EnlacesSecciones seccion={seccion} ir={ir} />
        <button className="btn fuerte" style={{ margin: '14px 4px 0' }} onClick={() => setEditor({})}>
          + {t('Nuevo movimiento')}
        </button>
        <button className={`nav-i nav-sep ${seccion === 'zirkel' ? 'on' : ''}`} onClick={() => ir('zirkel')} aria-current={seccion === 'zirkel' ? 'page' : undefined}>
          <Icono nombre="settings" />
          <span>{t('Ajustes')}</span>
        </button>
        <CerrarSesion className="nav-i" />
        <p className="rail-nota"><EstadoNube /></p>
      </nav>

      <div className="contenido-app">
        <header className="barra-app">
          <button type="button" className="inicio-fecha-trigger" aria-haspopup="dialog" aria-expanded={calendarioAbierto}
            onClick={() => setCalendarioAbierto(true)} aria-label={`${t('Elegir fecha')}: ${fechaCompleta(seccion === 'aussicht' ? fechaConsulta : fechaActual)}`}>
            <Icono nombre="hourglass" tam={18} />
            <time dateTime={seccion === 'aussicht' ? fechaConsulta : fechaActual}>
              {(seccion !== 'aussicht' || fechaConsulta === fechaActual) && `${t('Hoy,')} `}{fechaCompleta(seccion === 'aussicht' ? fechaConsulta : fechaActual)}
            </time>
          </button>
          <div className="barra-marca-movil">
            <button type="button" className="abrir-menu" onClick={() => setMas(true)}
              aria-label={t('Abrir menú')} aria-haspopup="dialog" aria-expanded={mas} aria-controls="menu-lateral">
              <BarrasMenu />
            </button>
            <div className="marca-movil-cara"><LogoFrieren tam={36} /><b>Skyward</b></div>
          </div>
          <div className="barra-preferencias">
            <SelectorLila aria-label={t('Idioma')} value={idioma} onValueChange={async (valor) => {
              const elegido = valor as Idioma
              await db.ajustes.update(1, { idioma: elegido })
              establecerIdioma(elegido)
            }}>
              {IDIOMAS.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}
            </SelectorLila>
            <button type="button" className="btn chico ajustes-cabecera" onClick={() => ir('zirkel')}
              aria-label={t('Ajustes')} title={t('Ajustes')} aria-current={seccion === 'zirkel' ? 'page' : undefined}>
              <Icono nombre="settings" tam={22} /><span>{t('Ajustes')}</span>
            </button>
          </div>
        </header>
        <AvisoNube revisar={() => ir('zirkel')} />
        <main id="contenido" className="hoja" tabIndex={-1}><Avisos />{pantalla()}</main>
      </div>

      <nav className="tabs" aria-label={t('Secciones')}>
        {/* Sin + en el medio: en el celular lo reemplaza el de la esquina, como en Budge. */}
        {SECCIONES.filter((s) => s.tab).map((s) => (
          <button key={s.id} className={`tab ${seccion === s.id ? 'on' : ''}`} onClick={() => ir(s.id)}
                  aria-current={seccion === s.id ? 'page' : undefined}>
            <Icono nombre={s.icono} tam={24} />
            {t(s.nombre)}
          </button>
        ))}
        <button className={`tab ${enMas ? 'on' : ''}`} onClick={() => setMas(true)} aria-haspopup="dialog" aria-expanded={mas} aria-controls="menu-lateral">
          <BarrasMenu />
          {t('Más')}
        </button>
      </nav>

      <CompaneroFlotante seccion={seccion} onNuevo={nuevo} suspendido={!!editor || !!editorGrupo || mas || calendarioAbierto} />

      {calendarioAbierto && <CalendarioFecha fecha={seccion === 'aussicht' ? fechaConsulta : fechaActual} actual={fechaActual}
        elegir={elegirFecha} alCerrar={() => setCalendarioAbierto(false)} />}

      {mas && (
        <MenuLateral alCerrar={() => setMas(false)}>
          <header className="menu-lateral-cabecera">
            <div className="rail-marca menu-lateral-marca">
              <LogoFrieren tam={48} />
              <span><b>Skyward</b><small>{t('Oro para grimorios')}</small></span>
            </div>
            <button type="button" className="cerrar-menu" aria-label={t('Cerrar menú')} onClick={() => setMas(false)}>
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <div className="menu-lateral-contenido">
            <h2 id="menu-lateral-titulo" className="menu-lateral-titulo">{t('Menú')}</h2>
            <nav className="menu-lateral-nav" aria-label={t('Secciones')}>
              <EnlacesSecciones seccion={seccion} ir={ir} />
              <button className={`nav-i nav-sep ${seccion === 'zirkel' ? 'on' : ''}`} onClick={() => ir('zirkel')}
                aria-current={seccion === 'zirkel' ? 'page' : undefined}>
                <Icono nombre="settings" tam={24} /><span>{t('Ajustes')}</span>
              </button>
              <CerrarSesion className="nav-i" />
            </nav>
            <button className="btn fuerte menu-lateral-nuevo" onClick={() => { setMas(false); setEditor({}) }}>
              + {t('Nuevo movimiento')}
            </button>
            <p className="rail-nota"><EstadoNube /></p>
          </div>
        </MenuLateral>
      )}

      {editor && (
        <EditorMovimiento movimiento={editor.movimiento} base={editor.base} alCerrar={() => setEditor(null)} />
      )}
      {editorGrupo && (
        <EditorGastoGrupo grupoId={editorGrupo.grupoId} gasto={editorGrupo} alCerrar={() => setEditorGrupo(null)} />
      )}
    </div>
  )
}

function EnlacesSecciones({ seccion, ir }: { seccion: string; ir: (id: string) => void }) {
  return GRUPOS_MENU.map(grupo => <div className="menu-grupo" key={grupo.nombre}>
    <p className="nav-grupo">{t(grupo.nombre)}</p>
    {grupo.secciones.map(id => {
      const entrada = SECCIONES.find(s => s.id === id)!
      return <button key={id} className={`nav-i ${seccion === id ? 'on' : ''}`} onClick={() => ir(id)}
        aria-current={seccion === id ? 'page' : undefined}>
        <Icono nombre={entrada.icono} tam={24} /><span>{t(entrada.nombre)}</span>
      </button>
    })}
  </div>)
}

function BarrasMenu() {
  return <span className="barras-menu" aria-hidden="true"><i /><i /><i /></span>
}

/** El diálogo nativo vuelve inerte el fondo; el foco vuelve al botón que lo abrió. */
function MenuLateral({ alCerrar, children }: { alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const cerrar = useRef(alCerrar)
  cerrar.current = alCerrar
  const fondoPulsado = useRef(false)
  useEffect(() => {
    const dialogo = ref.current!
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogo.showModal()
    dialogo.querySelector<HTMLButtonElement>('.cerrar-menu')?.focus()
    const contenerFoco = (e: FocusEvent) => {
      if (dialogo.open && e.target instanceof Node && !dialogo.contains(e.target)) {
        dialogo.querySelector<HTMLButtonElement>('.cerrar-menu')?.focus()
      }
    }
    const recorrer = (e: KeyboardEvent) => {
      if (!dialogo.open || e.key !== 'Tab') return
      const botones = Array.from(dialogo.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
        .filter(boton => boton.getClientRects().length > 0)
      const primero = botones[0], ultimo = botones[botones.length - 1]
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo?.focus() }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero?.focus() }
    }
    document.addEventListener('focusin', contenerFoco)
    document.addEventListener('keydown', recorrer, true)
    const escritorio = window.matchMedia('(min-width: 861px)')
    const alCambiarAncho = () => { if (escritorio.matches) cerrar.current() }
    escritorio.addEventListener('change', alCambiarAncho)
    return () => {
      escritorio.removeEventListener('change', alCambiarAncho)
      document.removeEventListener('focusin', contenerFoco)
      document.removeEventListener('keydown', recorrer, true)
      dialogo.close()
      document.body.style.overflow = overflow
      if (previo?.isConnected) previo.focus({ preventScroll: true })
    }
  }, [])
  return <dialog ref={ref} id="menu-lateral" className="menu-lateral" role="dialog" aria-modal="true"
    aria-labelledby="menu-lateral-titulo" onCancel={e => { e.preventDefault(); alCerrar() }}
    onPointerDown={e => { fondoPulsado.current = e.target === e.currentTarget }}
    onClick={e => { if (fondoPulsado.current && e.target === e.currentTarget) alCerrar() }}>
    <div className="menu-lateral-panel">{children}</div>
  </dialog>
}

/** Copia de un movimiento para volver a cargarlo hoy. */
function duplicado(m: Movimiento): Partial<Movimiento> {
  const { id: _id, grupo: _g, cuota: _c, ritualId: _r, tieneAdjunto: _a, reintegro: _re, miParte: _p, gastoGrupoId: _gg, ...resto } = m
  return { ...resto, fecha: hoy(), creado: Date.now() }
}

/** La pantalla del PIN. */
function Sello({ hash, abrir }: { hash: string; abrir: () => void }) {
  const [pin, setPin] = useState('')
  const [mal, setMal] = useState(false)

  async function probar(valor: string) {
    setPin(valor)
    setMal(false)
    if (valor.length < 4) return
    if ((await hashPin(valor)) === hash) abrir()
    else if (valor.length >= 8) { setMal(true); setPin('') }
  }

  return (
    <div className="sello">
      <Retrato quien="frieren" cara={mal ? 'cold' : 'neutral'} tam={110} />
      <h2>Skyward</h2>
      <p className="lb">{t(mal ? 'PIN incorrecto. Volvé a intentarlo.' : 'Escribí tu PIN')}</p>
      <input
        type="password" inputMode="numeric" autoComplete="current-password" autoFocus
        value={pin} maxLength={8} aria-label="PIN"
        onChange={(e) => probar(e.target.value.replace(/\D/g, ''))}
        onKeyDown={(e) => { if (e.key === 'Enter' && pin.length >= 4) { setMal(true); setPin('') } }}
      />
      <CerrarSesion />
    </div>
  )
}

import { SelectorLila } from '../ui/SelectorLila'
import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../datos/db'
import { prepararDemo, restablecerDemo } from './datosDemo'
import { BASE_PREVIEW } from './entorno'
import { RetratoAnimado, type EstadoAnimacion } from '../personajes/RetratoAnimado'
import { NOMBRES } from '../personajes/elenco'
import { establecerIdioma, t, useIdioma } from '../i18n'
import { NOMBRES_ANIMACIONES } from '../i18n/animaciones'
import type { Quien } from '../ui/piezas'
import './preview.css'

type Vista = 'ambas' | 'celular' | 'escritorio'
const ENLACE_DEMO = `/?demo=${BASE_PREVIEW}`

function ProbarAnimaciones() {
  useIdioma()
  const [estado, setEstado] = useState<EstadoAnimacion>('reposo')
  const [repeticion, setRepeticion] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [pasoAPaso, setPasoAPaso] = useState(false)
  const [progreso, setProgreso] = useState(0)
  const [velocidad, setVelocidad] = useState(1)
  return <section id="animaciones" className="preview-animations" aria-labelledby="preview-animations-title" tabIndex={-1}>
    <div className="preview-animations-heading"><div><p>{t('La compañía del viaje')}</p><h2 id="preview-animations-title">{t('Probar animaciones')}</h2><span>{t('Elegí un gesto y mirá cómo reacciona cada personaje.')}</span></div>
      <div className="preview-animation-actions"><div className="preview-tabs preview-animation-choices" role="group" aria-label={t('Animación de los personajes')}>
        {(Object.keys(NOMBRES_ANIMACIONES) as EstadoAnimacion[]).map((opcion) => <button key={opcion} type="button" aria-pressed={estado === opcion}
          onClick={() => { setEstado(opcion); setProgreso(0); setRepeticion((actual) => actual + 1) }}>{t(NOMBRES_ANIMACIONES[opcion])}</button>)}
      </div><div className="preview-animation-playback">
        <button type="button" className="preview-reset" onClick={() => { setPasoAPaso(false); setPausado(false); setRepeticion((actual) => actual + 1) }}>{t('Repetir animación')}</button>
        <button type="button" className="preview-reset" aria-pressed={pausado} disabled={pasoAPaso} onClick={() => setPausado((actual) => !actual)}>{t(pausado ? 'Reanudar' : 'Pausar')}</button>
      </div></div>
    </div>
    <div className="preview-animation-inspection">
      <div className="preview-tabs" role="group" aria-label={t('Velocidad de animación')}>
        {[0.5, 1].map(valor => <button key={valor} type="button" aria-pressed={velocidad === valor}
          onClick={() => setVelocidad(valor)}>{valor === 0.5 ? t('Cámara lenta') : t('Velocidad normal')}</button>)}
      </div>
      <button type="button" className="preview-reset" aria-pressed={pasoAPaso} onClick={() => {
        setPasoAPaso(actual => !actual); setPausado(false); setProgreso(0)
      }}>{t('Paso a paso')}</button>
      {pasoAPaso && <label className="preview-animation-progress">
        <span>{t('Posición de la animación')} <output>{progreso} %</output></span>
        <input type="range" min="0" max="100" step="1" value={progreso} aria-label={t('Posición de la animación')}
          onChange={e => setProgreso(Number(e.target.value))} />
        <small>{t('Arrastrá para revisar las poses sin movimiento.')}</small>
      </label>}
    </div>
    <div className="preview-character-grid">{(Object.keys(NOMBRES) as Quien[]).map((quien) => <div className="preview-character" key={quien}>
      <div className="preview-character-stage" role="img" aria-label={`${t('Animación de {nombre}', { nombre: NOMBRES[quien] })}: ${t(NOMBRES_ANIMACIONES[estado])}`}>
        <RetratoAnimado key={`${quien}-${repeticion}`} quien={quien} tam={192} estado={estado} pausado={pausado} alternar={false}
          progreso={pasoAPaso ? progreso / 100 : undefined} velocidad={velocidad} />
      </div><strong>{NOMBRES[quien]}</strong>
    </div>)}</div>
    <p className="preview-motion-note">{t('Las animaciones respetan la preferencia de movimiento reducido de tu dispositivo.')}</p>
  </section>
}

function Dispositivo({ tipo, version }: { tipo: 'celular' | 'escritorio'; version: number }) {
  const movil = tipo === 'celular'
  const opciones = movil ? [{ ancho: 390, alto: 844 }, { ancho: 360, alto: 800 }, { ancho: 430, alto: 932 }]
    : [{ ancho: 1440, alto: 960 }, { ancho: 1280, alto: 860 }]
  const [ancho, setAncho] = useState(opciones[0].ancho)
  const [espacio, setEspacio] = useState(movil ? 330 : 800)
  const contenedor = useRef<HTMLDivElement>(null)
  const dimensiones = opciones.find((opcion) => opcion.ancho === ancho)!
  const escala = Math.min(1, espacio / dimensiones.ancho)
  const nombre = movil ? 'Celular' : 'Escritorio'

  useEffect(() => {
    const elemento = contenedor.current
    if (!elemento) return
    const observador = new ResizeObserver((entradas) => {
      const disponible = entradas[0]?.contentRect.width
      if (disponible > 0) setEspacio(disponible)
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  return <section className={`preview-device preview-device-${tipo}`} aria-label={`Vista interactiva de ${nombre.toLowerCase()}`}>
    <div className="preview-device-header">
      <div><span className="preview-device-label">{movil ? '↟' : '▱'} {nombre}</span><small>{Math.round(escala * 100)} % · interactivo</small></div>
      <label className="preview-size"><span className="preview-sr">Tamaño de {nombre.toLowerCase()}</span><SelectorLila value={ancho} onValueChange={(valor) => setAncho(Number(valor))}>
        {opciones.map((opcion) => <option key={opcion.ancho} value={opcion.ancho}>{opcion.ancho} × {opcion.alto}</option>)}
      </SelectorLila></label>
    </div>
    <div className="preview-device-canvas" ref={contenedor}>
      <div className={`preview-device-screen ${movil ? 'preview-phone' : 'preview-computer'}`}
        style={{ width: dimensiones.ancho * escala, height: dimensiones.alto * escala }}>
        <iframe key={version} src={`${ENLACE_DEMO}&marco=1`} title={`Skyward — ${nombre.toLowerCase()}, datos de ejemplo`}
          style={{ width: dimensiones.ancho, height: dimensiones.alto, transform: `scale(${escala})` }} />
      </div>
    </div>
    <div className="preview-device-footer"><span>{movil ? 'Navegación inferior · tamaño móvil real' : 'Menú lateral · tamaño de escritorio real'}</span><a href={ENLACE_DEMO} target="_blank" rel="noreferrer">Abrir aparte ↗</a></div>
  </section>
}

export function VistaPrevia() {
  const idioma = useIdioma()
  const ajustes = useLiveQuery(() => db.ajustes.get(1), [])
  const [vista, setVista] = useState<Vista>('ambas')
  const [estado, setEstado] = useState<'preparando' | 'lista' | 'error'>('preparando')
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    establecerIdioma(ajustes?.idioma ?? 'es')
    document.documentElement.dataset.animaciones = String(ajustes?.animaciones !== false)
  }, [ajustes?.idioma, ajustes?.animaciones])
  useEffect(() => { document.documentElement.lang = idioma }, [idioma])

  useEffect(() => {
    let vigente = true
    document.title = 'Skyward · Probá celular y escritorio'
    prepararDemo().then(() => { if (vigente) setEstado('lista') }).catch((e: unknown) => {
      if (vigente) { setError(e instanceof Error ? e.message : 'No se pudo preparar el ejemplo.'); setEstado('error') }
    })
    return () => { vigente = false }
  }, [])

  async function reiniciar() {
    setEstado('preparando')
    setAviso('')
    // Permite desmontar ambos marcos antes de reemplazar los datos compartidos de la demo.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    try {
      await restablecerDemo()
      setVersion((actual) => actual + 1)
      setEstado('lista')
      setAviso('Ejemplo restablecido. Podés volver a probar desde el comienzo.')
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo restablecer el ejemplo.'); setEstado('error') }
  }

  return <main className="preview-workspace">
    <header className="preview-header">
      <div className="preview-brand"><span className="preview-brand-mark" aria-hidden="true">✧</span><div><p>SKYWARD · VISTA INTERACTIVA</p><h1>La misma aventura, en dos pantallas.</h1><span>Probá la app real: navegá, abrí gráficos y registrá un gasto de ejemplo.</span></div></div>
      <div className="preview-header-links">
        <a className="preview-open preview-animation-link" href="#animaciones" onClick={(evento) => {
          evento.preventDefault()
          const seccion = document.getElementById('animaciones')
          seccion?.scrollIntoView({ block: 'start' })
          seccion?.focus({ preventScroll: true })
        }}>{t('Probar las {n} animaciones', { n: Object.keys(NOMBRES_ANIMACIONES).length })}</a>
        <a className="preview-open" href={ENLACE_DEMO} target="_blank" rel="noreferrer">Abrir a tamaño real <span aria-hidden="true">↗</span></a>
      </div>
    </header>

    <div className="preview-toolbar">
      <div className="preview-tabs" role="group" aria-label="Pantallas visibles">
        {(['ambas', 'celular', 'escritorio'] as const).map((opcion) => <button key={opcion} type="button" aria-pressed={vista === opcion}
          onClick={() => setVista(opcion)}>{opcion === 'ambas' ? 'Ambas pantallas' : opcion === 'celular' ? 'Sólo celular' : 'Sólo escritorio'}</button>)}
      </div>
      <div className="preview-demo-state"><span aria-hidden="true" />Datos de ejemplo aislados</div>
      <button className="preview-reset" onClick={reiniciar} disabled={estado === 'preparando'}>↻ Restablecer ejemplo</button>
    </div>

    <p className="preview-explanation">Las dos vistas comparten el mismo ejemplo: un cambio que guardes en una se refleja en la otra. Tus datos personales permanecen separados.</p>
    {aviso && <p role="status" className="preview-message">{aviso}</p>}

    {estado === 'preparando' ? <div className="preview-loading" role="status"><span className="preview-loader" /><h2>Preparando tu recorrido…</h2><p>Cargando cuentas, categorías y movimientos de ejemplo.</p></div>
      : estado === 'error' ? <div className="preview-loading" role="alert"><h2>No se pudo abrir la vista de prueba</h2><p>{error}</p><button className="preview-open" onClick={reiniciar}>Volver a intentar</button></div>
        : <div className={`preview-stage preview-stage-${vista}`}>
          <div hidden={vista === 'escritorio'}><Dispositivo tipo="celular" version={version} /></div>
          <div hidden={vista === 'celular'}><Dispositivo tipo="escritorio" version={version} /></div>
        </div>}

    <ProbarAnimaciones />
    <footer className="preview-footer"><span>01 · Explorá el resumen</span><span>02 · Tocá una categoría</span><span>03 · Registrá un gasto</span><span>04 · Cambiá el idioma o el tema</span></footer>
  </main>
}

export function AvisoDemo() {
  return <div className="preview-standalone-notice"><strong>Modo de prueba</strong><span>Usás datos de ejemplo, separados de tus cuentas personales.</span><a href="/?vista=preview">Ver ambas pantallas ↗</a></div>
}

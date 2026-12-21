import { createContext, useContext, useRef, useState } from 'react'
import { useIdioma, t } from '../i18n'
import { guardarArchivo } from '../datos/descargar'
import { textosNube } from './textosNube'
import { clasificarErrorSync, presentarEstadoSync } from './mensajesSync'
import type { ConflictoSync, ControlSincronizacion, EstadoSincronizacion } from './sincronizacion'
import './nube.css'

export const SesionNube = createContext<{
  correo: string
  estado: EstadoSincronizacion
  control: ControlSincronizacion | null
  salir: () => Promise<void>
} | null>(null)

export function EstadoNube() {
  const sesion = useContext(SesionNube)
  const textos = textosNube(useIdioma())
  return <>{sesion ? textos[sesion.estado.fase] : t('Guardado en este dispositivo')}</>
}

/** Un mismo acceso a la salida para navegación, ajustes y bloqueo por PIN. */
export function CerrarSesion({ className = 'btn', disabled = false }: { className?: string; disabled?: boolean }) {
  const sesion = useContext(SesionNube)
  const textos = textosNube(useIdioma())
  const enCurso = useRef(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(false)
  if (!sesion) return null

  async function salir() {
    if (enCurso.current || disabled || !sesion) return
    enCurso.current = true
    setOcupado(true)
    setError(false)
    try { await sesion.salir() }
    catch { setError(true) }
    finally { enCurso.current = false; setOcupado(false) }
  }

  return <div className="cerrar-sesion">
    <button type="button" className={`${className} cerrar-sesion-boton`} disabled={disabled || ocupado}
      aria-busy={ocupado} onClick={salir}>
      <svg className="cerrar-sesion-icono" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
        <path d="M3 3h9v3H6v12h6v3H3V3zm12 3h3v3h3v6h-3v3h-3v-5H9v-2h6V6z" />
      </svg>
      <span>{ocupado ? textos.saliendo : textos.salir}</span>
    </button>
    {error && <p className="cerrar-sesion-error" role="alert">{textos.errorSalir}</p>}
  </div>
}

export function AvisoNube({ revisar }: { revisar: () => void }) {
  const sesion = useContext(SesionNube)
  const idioma = useIdioma()
  if (!sesion || !['conflicto', 'error', 'pendiente'].includes(sesion.estado.fase)) return null
  return <div className="aviso-nube" role="status"><span>{presentarEstadoSync(sesion.estado, idioma).titulo}</span><button className="btn chico" onClick={revisar}>{t('Ajustes')}</button></div>
}

export function CuentaNube() {
  const sesion = useContext(SesionNube)
  const idioma = useIdioma()
  const textos = textosNube(idioma)
  const [copias, setCopias] = useState<ConflictoSync[] | null>(null)
  const [conflictoActual, setConflictoActual] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const enCurso = useRef(false)
  if (!sesion) return null
  const presentacion = presentarEstadoSync(sesion.estado, idioma)
  async function ejecutar(accion: () => Promise<void>) {
    if (enCurso.current) return
    enCurso.current = true
    setOcupado(true); setError('')
    try { await accion() } catch (causa) {
      const fallo = presentarEstadoSync({ fase: 'error', codigo: clasificarErrorSync(causa, navigator.onLine) }, idioma)
      setError(`${fallo.titulo}. ${fallo.paso}`)
    } finally { enCurso.current = false; setOcupado(false) }
  }
  async function cargarCopias() {
    const [lista, actual] = await Promise.all([sesion!.control?.listarCopias(), sesion!.control?.consultarConflicto()])
    setCopias(lista ?? [])
    setConflictoActual(actual?.id ?? null)
  }
  async function resolver(copia: ConflictoSync, eleccion: 'local' | 'remoto') {
    const actual = await sesion!.control?.consultarConflicto()
    if (actual?.id !== copia.id) { await cargarCopias(); return }
    if (!window.confirm(eleccion === 'local' ? textos.confirmLocal : textos.confirmRemoto)) return
    await sesion!.control?.resolverConflicto(copia.id, eleccion)
    await cargarCopias()
  }
  return <section className="card cuenta-nube" aria-labelledby="cuenta-nube-titulo">
    <h2 id="cuenta-nube-titulo">{textos.cuenta}</h2>
    <p>{sesion.correo}</p><p className="lb">{textos.soloPropia}</p>
    <p role="status"><span className={`estado-nube estado-nube--${sesion.estado.fase}`} /> {presentacion.titulo}</p>
    {sesion.estado.fase !== 'sincronizado' && <p className="lb">{presentacion.mensaje} {presentacion.paso}</p>}
    <div className="acciones-nube">
      <button className="btn" disabled={ocupado || !sesion.control} onClick={() => ejecutar(async () => { await sesion.control?.sincronizar() })}>{textos.sincronizar}</button>
      <button className="btn" disabled={ocupado || !sesion.control} onClick={() => ejecutar(cargarCopias)}>{textos.copias}</button>
      <CerrarSesion disabled={ocupado} />
    </div>
    {error && <p role="alert">{error}</p>}
    {copias && <div className="copias-nube">
      <h3>{textos.revisar}</h3><p className="lb">{textos.explicacionConflicto}</p>
      {copias.length === 0 && <p>{textos.sinCopias}</p>}
      {copias.map(copia => <article key={copia.id}>
        <p><time dateTime={copia.creado}>{new Date(copia.creado).toLocaleString({ es:'es-PY', pt:'pt-BR', en:'en-US', ja:'ja-JP' }[idioma])}</time></p>
        <div className="acciones-nube">
          <button className="btn" onClick={() => ejecutar(async () => { await guardarArchivo(`skyward-local-${copia.id}.json`, copia.local) })}>{textos.bajarLocal}</button>
          {copia.remoto && <button className="btn" onClick={() => ejecutar(async () => { await guardarArchivo(`skyward-nube-${copia.id}.json`, copia.remoto!) })}>{textos.bajarRemoto}</button>}
          {!copia.resuelto && copia.id === conflictoActual && <><button className="btn fuerte" disabled={ocupado} onClick={() => ejecutar(() => resolver(copia, 'local'))}>{textos.elegirLocal}</button>
            {copia.remoto && <button className="btn fuerte" disabled={ocupado} onClick={() => ejecutar(() => resolver(copia, 'remoto'))}>{textos.elegirRemoto}</button>}</>}
        </div>
      </article>)}
    </div>}
  </section>
}

import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import App from '../App'
import { AmbienteDemo } from '../propuestas/AmbienteDemo'
import { PantallaAcceso, type DatosAcceso } from '../acceso/PantallaAcceso'
import type { IdiomaAcceso } from '../propuestas/acceso/textosAcceso'
import { cerrarBaseUsuario, configurarBaseUsuario, preparar } from '../datos/db'
import { cerrarSesionLocal, clienteNube, EVENTO_CIERRE_LOCAL, prepararNuevoAcceso, sesionLocalHabilitada, terminarRecuperacion, urlProyectoNube, usuarioRecuperacion } from './cliente'
import { crearEpocaSesion, crearVigilanteIdentidad } from './controlSesion'
import { enviarAcceso } from './servicioAcceso'
import { SesionNube } from './SesionNube'
import { iniciarSincronizacion, type ControlSincronizacion, type EstadoSincronizacion } from './sincronizacion'
import { textosNube } from './textosNube'

const requiereRecarga = crearVigilanteIdentidad()
function idiomaGuardado(): IdiomaAcceso {
  try { const valor = localStorage.getItem('skyward-idioma-acceso'); if (valor === 'pt' || valor === 'en' || valor === 'ja') return valor } catch { /* Preferencia opcional. */ }
  return 'es'
}
function limpiarRutaRecuperacion() {
  const url = new URL(window.location.href)
  url.searchParams.delete('recuperar')
  if (new URLSearchParams(url.hash.slice(1)).has('error')) url.hash = ''
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
}

export function Autenticacion() {
  const [sesion, setSesion] = useState<Session | null>()
  const [recuperando, setRecuperando] = useState(false)
  const [idioma, setIdioma] = useState<IdiomaAcceso>(idiomaGuardado)
  const [error, setError] = useState(false)
  const recargando = useRef(false)
  useEffect(() => {
    if (!clienteNube) { setSesion(null); return }
    const epoca = crearEpocaSesion()
    const aplicar = (actual: Session | null) => {
      if (!epoca.activa() || recargando.current) return
      if (actual && !sesionLocalHabilitada()) actual = null
      if (requiereRecarga(actual?.user.id ?? null)) {
        recargando.current = true
        cerrarBaseUsuario()
        setSesion(undefined)
        window.location.reload()
        return
      }
      if (!actual) cerrarBaseUsuario()
      const recuperacion = !!actual && usuarioRecuperacion() === actual.user.id
      setRecuperando(recuperacion)
      if (!recuperacion) limpiarRutaRecuperacion()
      setError(false)
      setSesion(actual)
    }
    const { data: { subscription } } = clienteNube.auth.onAuthStateChange((evento, actual) => {
      if (!epoca.activa()) return
      epoca.evento()
      if (evento === 'SIGNED_OUT') terminarRecuperacion()
      aplicar(actual)
    })
    const inicial = epoca.tomar()
    clienteNube.auth.getSession().then(({ data, error }) => {
      if (!epoca.vigente(inicial)) return
      if (error) { setSesion(null); setError(true) } else aplicar(data.session)
    }).catch(() => { if (epoca.vigente(inicial)) { setSesion(null); setError(true) } })
    const cierreLocal = () => { epoca.evento(); terminarRecuperacion(); aplicar(null) }
    window.addEventListener(EVENTO_CIERRE_LOCAL, cierreLocal)
    return () => { epoca.detener(); subscription.unsubscribe(); window.removeEventListener(EVENTO_CIERRE_LOCAL, cierreLocal) }
  }, [])
  async function entrar(datos: DatosAcceso, idioma: IdiomaAcceso = datos.idioma) {
    setIdioma(idioma)
    try { localStorage.setItem('skyward-idioma-acceso', idioma) } catch { /* Preferencia opcional. */ }
    if (!clienteNube) return { error: textosNube(idioma).sinConfig }
    if (datos.modo === 'actualizar' && (!sesion || usuarioRecuperacion() !== sesion.user.id)) return { error: textosNube(idioma).errorClave }
    await prepararNuevoAcceso()
    if (datos.modo === 'entrar' || datos.modo === 'crear') terminarRecuperacion()
    const respuesta = await enviarAcceso(clienteNube, datos, idioma)
    if (datos.modo === 'actualizar' && !respuesta.error) {
      terminarRecuperacion()
      setRecuperando(false)
      limpiarRutaRecuperacion()
    }
    return respuesta
  }
  if (sesion === undefined) return <main className="inicio-nube" role="status">{textosNube(idioma).conectar}</main>
  if (error) return <main className="inicio-nube"><p role="alert">{textosNube(idioma).errorRed}</p><button onClick={() => window.location.reload()}>{textosNube(idioma).reintentar}</button></main>
  if (!sesion || recuperando) return <PantallaAcceso onSubmit={entrar} idioma={idioma} recuperando={recuperando && !!sesion} configuracionPendiente={!clienteNube} />
  return <CuentaConectada key={sesion.user.id} sesion={sesion} idioma={idioma} />
}

function CuentaConectada({ sesion, idioma }: { sesion: Session; idioma: IdiomaAcceso }) {
  const [lista, setLista] = useState(false)
  const [error, setError] = useState(false)
  const [estado, setEstado] = useState<EstadoSincronizacion>({ fase: 'cargando' })
  const [control, setControl] = useState<ControlSincronizacion | null>(null)
  const detener = useRef<ControlSincronizacion | null>(null)
  const [errorSalir, setErrorSalir] = useState(false)
  useEffect(() => {
    const abortar = new AbortController()
    async function abrir() {
      try {
        const base = configurarBaseUsuario(sesion.user.id, urlProyectoNube!)
        await base.open()
        const baseNueva = await base.ajustes.count() === 0
        await preparar(base)
        if (abortar.signal.aborted) return
        if (baseNueva) await base.ajustes.update(1, { sueldoMensual: 0 })
        const sincronizacion = await iniciarSincronizacion({ cliente: clienteNube!, usuarioId: sesion.user.id, base, baseNueva,
          signal: abortar.signal, onEstado: valor => { if (!abortar.signal.aborted) setEstado(valor) } })
        if (abortar.signal.aborted) { sincronizacion.detener(); return }
        detener.current = sincronizacion; setControl(sincronizacion); setLista(true)
      } catch { if (!abortar.signal.aborted) setError(true) }
    }
    void abrir()
    return () => { abortar.abort(); detener.current?.detener(); detener.current = null }
  }, [sesion.user.id])
  async function salir() {
    detener.current?.detener()
    cerrarBaseUsuario()
    await cerrarSesionLocal()
  }
  if (error) return <main className="inicio-nube"><p role="alert">{textosNube(idioma).errorAbrir}</p><button onClick={() => window.location.reload()}>{textosNube(idioma).reintentar}</button><button onClick={() => { void salir().catch(() => setErrorSalir(true)) }}>{textosNube(idioma).salir}</button>{errorSalir && <p role="alert">{textosNube(idioma).errorRed}</p>}</main>
  if (!lista) return <main className="inicio-nube" role="status">{textosNube(idioma).preparar}</main>
  return <SesionNube.Provider value={{ correo: sesion.user.email ?? '', estado, control, salir }}><AmbienteDemo /><App /></SesionNube.Provider>
}

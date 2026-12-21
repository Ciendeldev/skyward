import { liveQuery } from 'dexie'
import type { SupabaseClient } from '@supabase/supabase-js'
import { db, type SkywardDB } from '../datos/db'
import { TABLAS_RESPALDO } from '../datos/respaldo'
import { nombreBaseUsuario } from '../datos/identidadBase'
import { crearAlmacenLocal, MemoriaSincronizacion, prepararSnapshot } from './sincronizacionPersistencia'
import { crearMotorSync, ErrorSync, type ControlSincronizacion, type EstadoSync, type RemotoSync } from './sincronizacionMotor'
import { clasificarErrorRemoto, clasificarErrorSync } from './mensajesSync'
export type { ConflictoSync, ControlSincronizacion, EstadoSync } from './sincronizacionMotor'
export type { CodigoSync } from './mensajesSync'
export type EstadoSincronizacion = EstadoSync

export interface OpcionesSincronizacion {
  cliente: SupabaseClient
  usuarioId: string
  onEstado: (estado: EstadoSync) => void
  base?: SkywardDB
  /** Sólo true cuando el llamador comprobó que la DB estaba vacía ANTES de preparar(). */
  baseNueva?: boolean
  signal?: AbortSignal
}

/** El SDK expone el endpoint realtime públicamente, pero protege supabaseUrl. */
export function urlProyectoSincronizacion(endpoint: string): string {
  const url = new URL(endpoint)
  if (!['wss:', 'ws:', 'https:', 'http:'].includes(url.protocol) || !/\/realtime\/v1(?:\/websocket)?\/?$/.test(url.pathname)) {
    throw new ErrorSync('No se pudo identificar el proyecto de esta conexión.', false, false, 'nube_sin_configurar')
  }
  url.protocol = url.protocol === 'wss:' ? 'https:' : url.protocol === 'ws:' ? 'http:' : url.protocol
  url.pathname = url.pathname.replace(/\/realtime\/v1(?:\/websocket)?\/?$/, '')
  url.search = ''; url.hash = ''
  return url.href
}

/** No migra la DB local anónima ni mezcla datos de usuarios. */
export async function iniciarSincronizacion(opciones: OpcionesSincronizacion): Promise<ControlSincronizacion> {
  const { cliente, usuarioId, onEstado } = opciones
  if (opciones.signal?.aborted) throw new ErrorSync('La sincronización de esta sesión se detuvo.', false, false, 'sesion_cambiada')
  const base = opciones.base ?? db
  const proyectoURL = urlProyectoSincronizacion(cliente.realtime.endPoint)
  let nombreEsperado: string
  try { nombreEsperado = nombreBaseUsuario(usuarioId, proyectoURL) }
  catch { throw new ErrorSync('No se pudo asociar la base con esta cuenta y proyecto.', false, false, 'cache_otra_cuenta') }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(usuarioId)
      || base.name !== nombreEsperado) {
    throw new ErrorSync('La base local no está asociada a esta cuenta. No se inició la sincronización.', false, false, 'cache_otra_cuenta')
  }
  let detenido = false
  let falloPermanente = false
  let debounce: ReturnType<typeof setTimeout> | undefined
  const solicitudes = new Set<AbortController>()
  const activo = () => !detenido && !opciones.signal?.aborted && base.isOpen()
  const conectado = () => typeof navigator === 'undefined' || navigator.onLine !== false
  const origen = new URL(proyectoURL).host
  const memoria = new MemoriaSincronizacion(`${base.name}-sync-${origen}`, usuarioId)
  const local = crearAlmacenLocal(base, activo)
  const abortarSolicitudes = () => { solicitudes.forEach(c => c.abort()) }
  opciones.signal?.addEventListener('abort', abortarSolicitudes, { once: true })
  let inicial
  try {
    await base.open()
    if (!activo()) throw new ErrorSync('La sincronización de esta sesión se detuvo.', false, false, 'sesion_cambiada')
    await memoria.open()
    inicial = opciones.baseNueva ? await local.leer() : undefined
    if (!activo()) throw new ErrorSync('La sincronización de esta sesión se detuvo.', false, false, 'sesion_cambiada')
  } catch (error) {
    opciones.signal?.removeEventListener('abort', abortarSolicitudes)
    memoria.close()
    throw error
  }

  // Fijar Authorization al token comprobado impide que un refresh/cambio de
  // usuario entre getSession y fetch envíe una copia A bajo la identidad B.
  async function token() {
    if (!activo()) throw new ErrorSync('La sincronización de esta sesión se detuvo.', false, false, 'sesion_cambiada')
    const { data, error } = await cliente.auth.getSession()
    if (error || !data.session || data.session.user.id !== usuarioId) {
      throw new ErrorSync('La sesión cambió. Iniciá sesión para continuar con esta cuenta.', false, false, 'sesion_cambiada')
    }
    return data.session.access_token
  }
  async function solicitud<T>(accion: (token: string, signal: AbortSignal) => PromiseLike<{ data: T | null; error: { message: string; code?: string } | null; status?: number }>): Promise<T | null> {
    const jwt = await token()
    const controlador = new AbortController()
    solicitudes.add(controlador)
    const limite = setTimeout(() => controlador.abort(), 20_000)
    try {
      if (!activo()) throw new ErrorSync('La sincronización de esta sesión se detuvo.', false, false, 'sesion_cambiada')
      let respuesta
      try { respuesta = await accion(jwt, controlador.signal) }
      catch { throw new ErrorSync('No se pudo conectar con la nube. Los cambios locales se conservan.', true) }
      const { data, error, status } = respuesta
      if (error) {
        // No incluye contenido financiero ni claves en mensajes/logs.
        const codigo = clasificarErrorRemoto(error, status)
        const temporal = codigo === 'sin_conexion' || codigo === 'limite_temporal'
        throw new ErrorSync(temporal ? 'No se pudo conectar con la nube. Los cambios locales se conservan.' : `La nube rechazó la operación (${error.code || status}). Los datos locales se conservan.`, temporal, !temporal, codigo)
      }
      return data
    } finally { clearTimeout(limite); solicitudes.delete(controlador) }
  }
  const motor = crearMotorSync({
    usuarioId, local, memoria, preparar: prepararSnapshot, activo, conectado,
    uuid: () => crypto.randomUUID(), ahora: () => new Date().toISOString(),
    estado: estado => {
      falloPermanente = estado.fase === 'error'
      if (falloPermanente && debounce) { clearTimeout(debounce); debounce = undefined }
      onEstado(estado)
    }, inicial,
    exclusivo: async accion => typeof navigator !== 'undefined' && navigator.locks
      ? await navigator.locks.request(`skyward-sync:${origen}:${usuarioId}`, async () => await accion()) : await accion(),
    remoto: {
      async leer(completo) {
        const columnas = completo ? 'user_id,revision,mutation_id,updated_at,snapshot' : 'user_id,revision,mutation_id,updated_at'
        return solicitud<RemotoSync>((jwt, signal) => cliente.from('skyward_snapshots').select(columnas)
          .eq('user_id', usuarioId).abortSignal(signal).maybeSingle().setHeader('Authorization', `Bearer ${jwt}`)
          .overrideTypes<RemotoSync | null, { merge: false }>())
      },
      async guardar(envio) {
        const resultado = await solicitud<RemotoSync & { aceptado: boolean }>((jwt, signal) => cliente.rpc('skyward_guardar_snapshot', {
          p_revision: envio.revision, p_snapshot: JSON.parse(envio.snapshot.json), p_mutacion: envio.id,
        }).setHeader('Authorization', `Bearer ${jwt}`).abortSignal(signal))
        if (!resultado) throw new ErrorSync('La nube no devolvió una confirmación. La copia local se conserva.', false, false, 'confirmacion_pendiente')
        return resultado
      },
    },
  })
  const programar = () => {
    if (!activo()) return
    if (debounce) clearTimeout(debounce)
    debounce = setTimeout(() => { debounce = undefined; void motor.sincronizar() }, 1200)
  }
  // toArray observa también ediciones que no cambian el número de filas.
  const observador = liveQuery(() => Promise.all(TABLAS_RESPALDO.map(t => base.table(t).toArray()))).subscribe({
    next: () => { falloPermanente = false; programar() },
    error: error => { if (activo()) onEstado({ fase: 'error', codigo: clasificarErrorSync(error), mensaje: 'No se pudieron observar los cambios locales.' }) },
  })
  // Un límite de tamaño/esquema/permisos no se arregla repitiendo el mismo envío.
  // Se reintenta tras un cambio local o con el botón manual del usuario.
  const volver = () => { if (!falloPermanente && (typeof document === 'undefined' || !document.hidden)) programar() }
  const sondeo = setInterval(volver, 30_000)
  if (typeof window !== 'undefined') { window.addEventListener('online', volver); window.addEventListener('focus', volver) }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', volver)
  onEstado({ fase: 'cargando' })
  await motor.sincronizar()
  const control = {
    ...motor,
    detener() {
      detenido = true
      if (debounce) clearTimeout(debounce)
      clearInterval(sondeo); observador.unsubscribe()
      solicitudes.forEach(c => c.abort())
      opciones.signal?.removeEventListener('abort', abortarSolicitudes)
      opciones.signal?.removeEventListener('abort', detenerPorSignal)
      if (typeof window !== 'undefined') { window.removeEventListener('online', volver); window.removeEventListener('focus', volver) }
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', volver)
      // Espera los turnos iniciados para no cerrar un archivo a mitad de archivado.
      void motor.sincronizar().finally(() => memoria.close())
    },
  }
  const detenerPorSignal = () => control.detener()
  opciones.signal?.addEventListener('abort', detenerPorSignal, { once: true })
  if (opciones.signal?.aborted) control.detener()
  return control
}

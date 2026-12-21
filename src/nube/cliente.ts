import { createClient } from '@supabase/supabase-js'
import { crearAlmacenSesion } from './almacenSesion'

export const urlProyectoNube = import.meta.env.VITE_SUPABASE_URL?.trim()
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const almacen = urlProyectoNube && clave ? crearAlmacenSesion(window.localStorage, urlProyectoNube) : null
const claveRecuperacion = almacen ? `${almacen.clave}-recuperacion` : ''
export const EVENTO_CIERRE_LOCAL = 'skyward:cerrar-sesion-local'

/** El navegador recibe únicamente la clave pública. RLS decide qué datos puede leer. */
export const clienteNube = urlProyectoNube && clave && almacen ? createClient(urlProyectoNube, clave, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storage: almacen, storageKey: almacen.clave },
}) : null

/** Registra el evento validado incluso si llega antes de montar React. */
clienteNube?.auth.onAuthStateChange((evento, sesion) => {
  if (evento === 'PASSWORD_RECOVERY' && sesion) window.sessionStorage.setItem(claveRecuperacion, sesion.user.id)
  if (evento === 'SIGNED_OUT') terminarRecuperacion()
})
export function usuarioRecuperacion() { return claveRecuperacion ? window.sessionStorage.getItem(claveRecuperacion) : null }
export function terminarRecuperacion() { if (claveRecuperacion) window.sessionStorage.removeItem(claveRecuperacion) }
export function sesionLocalHabilitada() { return almacen?.vigente() ?? false }

let cierrePendiente: Promise<void> | undefined
export async function prepararNuevoAcceso() {
  await cierrePendiente
  almacen?.habilitar()
  await clienteNube?.auth.startAutoRefresh()
}

/** Retira primero las credenciales locales; revocar en el servidor no bloquea el cierre offline. */
export function cerrarSesionLocal(): Promise<void> {
  if (cierrePendiente) return cierrePendiente
  if (!clienteNube || !almacen) return Promise.resolve()
  const token = almacen.tokenActual()
  almacen.cerrar()
  terminarRecuperacion()
  window.dispatchEvent(new Event(EVENTO_CIERRE_LOCAL))
  const cliente = clienteNube
  const tarea = (async () => {
    await cliente.auth.stopAutoRefresh()
    // El adaptador ya devuelve null: signOut emite SIGNED_OUT sin renovar ni esperar red.
    await cliente.auth.signOut({ scope: 'local' })
    // API pública del SDK; mejor esfuerzo, sin bloquear la salida ni borrar IndexedDB.
    if (token) void cliente.auth.admin.signOut(token, 'local').catch(() => {})
  })()
  cierrePendiente = tarea.finally(() => { cierrePendiente = undefined })
  return cierrePendiente
}

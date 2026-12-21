import type { SupabaseClient } from '@supabase/supabase-js'
import type { DatosAcceso } from '../acceso/PantallaAcceso'
import type { IdiomaAcceso } from '../propuestas/acceso/textosAcceso'
import { textosNube } from './textosNube'

/** Envía las claves sólo a Supabase Auth o a la función privada de login por alias. */
export async function enviarAcceso(cliente: SupabaseClient, datos: DatosAcceso, idioma: IdiomaAcceso) {
  const t = textosNube(idioma)
  const destino = new URL('/', window.location.origin).href
  try {
    if (datos.modo === 'entrar') {
      if (datos.identidad.includes('@')) {
        const { error } = await cliente.auth.signInWithPassword({ email: datos.identidad.trim(), password: datos.clave })
        return error ? { error: error.status === 429 ? t.esperar : t.errorAcceso } : {}
      }
      const { data, error } = await cliente.functions.invoke('skyward-login', { body: { usuario: datos.identidad.trim().toLowerCase(), clave: datos.clave } })
      if (error || !data?.access_token || !data?.refresh_token) return { error: t.errorAcceso }
      const resultado = await cliente.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token })
      return resultado.error ? { error: t.errorAcceso } : {}
    }
    if (datos.modo === 'crear') {
      if (!/^[a-zA-Z0-9_]{3,32}$/.test(datos.usuario) || datos.clave.length < 10) return { error: t.errorRegistro }
      const { error } = await cliente.auth.signUp({
        email: datos.identidad.trim(), password: datos.clave,
        options: { emailRedirectTo: destino, data: { username: datos.usuario.toLowerCase() } },
      })
      return error ? { error: error.status === 429 ? t.esperar : t.errorRegistro } : { mensaje: t.enviado }
    }
    if (datos.modo === 'recuperar') {
      const { error } = await cliente.auth.resetPasswordForEmail(datos.identidad.trim(), { redirectTo: `${destino}?recuperar=1` })
      return error ? { error: error.status === 429 ? t.esperar : t.errorCorreo } : { mensaje: t.recuperacion }
    }
    if (datos.modo !== 'actualizar' || datos.clave.length < 10) return { error: t.errorClave }
    const { error } = await cliente.auth.updateUser({ password: datos.clave })
    return error ? { error: t.errorClave } : { mensaje: t.claveGuardada }
  } catch { return { error: t.errorRed } }
}

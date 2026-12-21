/** Handler aislable: no accede a Deno, base local, navegador ni secretos globales. */
export interface ConfiguracionLogin {
  url: string
  publicKey: string
  serviceKey: string
  hmacSecret: string
  origins: string[]
  trustedIpHeader?: string
}
type Entorno = (nombre: string) => string | undefined
type Dependencias = { fetch?: typeof fetch; timeoutMs?: number; minimumMs?: number }
type Json = Record<string, unknown>
const LIMITE_BYTES = 4096
const CORREO_INEXISTENTE = 'skyward-login-inexistente@example.invalid'
const UUID_INEXISTENTE = '00000000-0000-0000-0000-000000000000'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ERROR = { error: 'No se pudo iniciar sesión.' }
const CODIFICADOR = new TextEncoder()

export function leerConfiguracion(env: Entorno): ConfiguracionLogin | null {
  const url = env('SUPABASE_URL')?.replace(/\/$/, '') ?? ''
  const publicKey = env('SKYWARD_PUBLISHABLE_KEY') || env('SUPABASE_ANON_KEY') || ''
  const serviceKey = env('SKYWARD_SECRET_KEY') || env('SUPABASE_SERVICE_ROLE_KEY') || ''
  const hmacSecret = env('SKYWARD_RATE_LIMIT_SECRET') || ''
  const origins = (env('SKYWARD_ALLOWED_ORIGINS') || '').split(',').map(x => x.trim()).filter(Boolean)
  const trustedIpHeader = env('SKYWARD_TRUSTED_IP_HEADER')?.trim().toLowerCase() || undefined
  try {
    const backend = new URL(url)
    if (!['https:', 'http:'].includes(backend.protocol) || backend.username || backend.password
        || backend.pathname !== '/' || backend.search || backend.hash) return null
    if (backend.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]', 'kong'].includes(backend.hostname)) return null
    if (!publicKey || !serviceKey || publicKey === serviceKey || hmacSecret.length < 32 || !origins.length) return null
    if (publicKey.startsWith('sb_secret_')) return null
    // Una clave legacy de servicio nunca debe ocupar el lugar de la clave pública.
    if (!publicKey.startsWith('sb_publishable_')) {
      try {
        const payload = publicKey.split('.')[1]
        const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
        if (claims.role !== 'anon') return null
      } catch { return null }
    }
    if (trustedIpHeader && !/^[a-z][a-z0-9-]{0,63}$/.test(trustedIpHeader)) return null
    for (const origin of origins) {
      const u = new URL(origin)
      if (u.origin !== origin || u.username || u.password
          || !(u.protocol === 'https:' || u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))) return null
    }
  } catch { return null }
  return { url, publicKey, serviceKey, hmacSecret, origins, trustedIpHeader }
}

function cabecerasClave(clave: string): Record<string, string> {
  // Las claves sb_* no son JWT. El gateway admite apikey; nunca Bearer sb_*.
  return { apikey: clave, ...(!clave.startsWith('sb_') ? { Authorization: `Bearer ${clave}` } : {}),
    'Content-Type': 'application/json' }
}

function ipConfiable(req: Request, header?: string): string | null {
  // Sin proxy verificado no se confía en headers que cualquier cliente podría enviar.
  // Sin IP verificada sólo se limita el alias; nunca mezcla a todos en un bucket.
  const valor = header ? req.headers.get(header)?.trim() : undefined
  if (!valor || valor.length > 64 || valor.includes(',')) return null
  if (/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(valor)
      && valor.split('.').every(n => Number(n) <= 255)) return valor
  if (valor.includes(':') && /^[a-f0-9:]+$/i.test(valor)) {
    try { return new URL(`http://[${valor}]/`).hostname } catch { /* fallback */ }
  }
  return null
}

async function hash(clave: CryptoKey, texto: string): Promise<string> {
  const resultado = await crypto.subtle.sign('HMAC', clave, CODIFICADOR.encode(texto))
  return Array.from(new Uint8Array(resultado), x => x.toString(16).padStart(2, '0')).join('')
}

class SolicitudInvalida extends Error {
  constructor(readonly status: number) { super('Solicitud inválida') }
}

async function leerCuerpo(req: Request, signal: AbortSignal): Promise<Json> {
  const longitud = req.headers.get('content-length')
  if (longitud && (!/^\d+$/.test(longitud) || Number(longitud) > LIMITE_BYTES)) throw new SolicitudInvalida(413)
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new SolicitudInvalida(415)
  if (!req.body) throw new SolicitudInvalida(400)
  const reader = req.body.getReader()
  const partes: Uint8Array[] = []
  let total = 0
  const cancelar = () => { void reader.cancel().catch(() => {}) }
  signal.addEventListener('abort', cancelar, { once: true })
  try {
    while (true) {
      signal.throwIfAborted()
      const { value, done } = await reader.read()
      signal.throwIfAborted()
      if (done) break
      total += value.byteLength
      if (total > LIMITE_BYTES) throw new SolicitudInvalida(413)
      partes.push(value)
    }
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const parte of partes) { bytes.set(parte, offset); offset += parte.byteLength }
    let objeto: unknown
    try { objeto = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) } catch { throw new SolicitudInvalida(400) }
    if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)) throw new SolicitudInvalida(400)
    return objeto as Json
  } finally {
    signal.removeEventListener('abort', cancelar)
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export function crearLogin(config: ConfiguracionLogin | null, dependencias: Dependencias = {}) {
  const solicitar = dependencias.fetch ?? fetch
  const timeoutMs = dependencias.timeoutMs ?? 8000
  const minimumMs = dependencias.minimumMs ?? 350
  // Se prepara una vez por instancia de Edge; el secreto nunca sale del backend.
  const hmac = config ? crypto.subtle.importKey('raw', CODIFICADOR.encode(config.hmacSecret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']) : null
  return async (req: Request): Promise<Response> => {
    const inicio = Date.now()
    const origin = req.headers.get('origin')
    const cors: Record<string, string> = origin && config?.origins.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}
    const responder = (status: number, cuerpo: object = ERROR, extra: Record<string, string> = {}) => new Response(
      status === 204 ? null : JSON.stringify(cuerpo), { status, headers: {
        'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'Pragma': 'no-cache', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...cors, ...extra,
      } })
    if (!config) return responder(503)
    if (origin && !config.origins.includes(origin)) return responder(403)
    if (req.method === 'OPTIONS') return responder(204, {}, {
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      // Lista del SDK oficial instalado (supabase-js/cors), manteniendo métodos/orígenes acotados.
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-retry-count, traceparent, tracestate, baggage',
      'Access-Control-Max-Age': '600',
    })
    if (req.method !== 'POST') return responder(405, ERROR, { Allow: 'POST, OPTIONS' })
    const abort = new AbortController()
    const plazo = setTimeout(() => abort.abort(), timeoutMs)
    const desconectar = () => abort.abort()
    req.signal.addEventListener('abort', desconectar, { once: true })
    if (req.signal.aborted) abort.abort()
    const api = async (ruta: string, clave: string, body?: object): Promise<Response> => solicitar(`${config.url}${ruta}`, {
      method: body ? 'POST' : 'GET', headers: cabecerasClave(clave),
      body: body ? JSON.stringify(body) : undefined, signal: abort.signal, redirect: 'error',
    })
    try {
      const body = await leerCuerpo(req, abort.signal)
      if (typeof body.usuario !== 'string' || typeof body.clave !== 'string'
          || body.usuario.length > 128 || !body.clave.length || CODIFICADOR.encode(body.clave).length > 1024
          || Object.keys(body).some(k => !['usuario', 'clave'].includes(k))) throw new SolicitudInvalida(400)
      const original = body.usuario.trim()
      const valido = /^[a-zA-Z0-9_]{3,32}$/.test(original)
      const alias = original.toLowerCase()
      const key = await hmac!
      const ip = ipConfiable(req, config.trustedIpHeader)
      // Si se configuró un proxy confiable, su header es obligatorio: fallar
      // cerrado evita que omitirlo/alterarlo permita eludir un límite ya activo.
      if (config.trustedIpHeader && !ip) return responder(503)
      const [ipHash, aliasHash] = await Promise.all([
        ip ? hash(key, `ip:${ip}`) : Promise.resolve(null), hash(key, `alias:${valido ? alias : '<invalido>'}`),
      ])
      const limite = await api('/rest/v1/rpc/skyward_login_attempt', config.serviceKey,
        { p_ip_hash: ipHash, p_alias_hash: aliasHash })
      if (!limite.ok) return responder(503)
      const permiso = await limite.json() as Json
      if (permiso.allowed !== true) {
        if (permiso.allowed !== false || !Number.isInteger(permiso.retry_after)) return responder(503)
        return responder(429, ERROR, { 'Retry-After': String(Math.min(900, Math.max(1, Number(permiso.retry_after)))) })
      }
      const consulta = new URLSearchParams({ select: 'user_id', username: `eq.${valido ? alias : '!invalido!'}`, limit: '1' })
      const perfil = await api(`/rest/v1/skyward_profiles?${consulta}`, config.serviceKey)
      if (!perfil.ok) return responder(503)
      const perfiles: unknown = await perfil.json()
      if (!Array.isArray(perfiles)) return responder(503)
      const id = valido && perfiles.length === 1 && typeof perfiles[0]?.user_id === 'string'
        && UUID.test(perfiles[0].user_id) ? perfiles[0].user_id as string : null
      // Mantiene la misma secuencia de solicitudes para alias existente/inexistente.
      const admin = await api(`/auth/v1/admin/users/${id ?? UUID_INEXISTENTE}`, config.serviceKey)
      if (!admin.ok && admin.status !== 404) return responder(503)
      const adminBody = admin.ok ? await admin.json() as Json : null
      // Auth REST ha usado ambas formas; coincide con _userResponse del SDK oficial.
      const usuario = adminBody?.user && typeof adminBody.user === 'object' ? adminBody.user as Json : adminBody
      const email = id && usuario?.id === id && typeof usuario.email === 'string' && usuario.email
        ? usuario.email : CORREO_INEXISTENTE
      const auth = await api('/auth/v1/token?grant_type=password', config.publicKey, { email, password: body.clave })
      if (auth.status === 429) return responder(429, ERROR, { 'Retry-After': '60' })
      if (auth.status >= 500) return responder(503)
      const tokens = auth.ok ? await auth.json() as Json : null
      const autentico = tokens && typeof tokens.user === 'object' && tokens.user !== null
        && (tokens.user as Json).id === id
      if (id && email !== CORREO_INEXISTENTE && autentico
          && typeof tokens?.access_token === 'string' && tokens.access_token
          && typeof tokens.refresh_token === 'string' && tokens.refresh_token) {
        return responder(200, { access_token: tokens.access_token, refresh_token: tokens.refresh_token })
      }
      // Un suelo común amortigua diferencias triviales; NO garantiza tiempo constante.
      const restante = minimumMs - (Date.now() - inicio)
      if (restante > 0) await new Promise(resolve => setTimeout(resolve, restante))
      return responder(401)
    } catch (error) {
      return responder(error instanceof SolicitudInvalida ? error.status : 503)
    } finally {
      clearTimeout(plazo)
      req.signal.removeEventListener('abort', desconectar)
    }
  }
}

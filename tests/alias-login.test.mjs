/** Handler real, upstreams simulados. Nunca consulta cuentas ni bases reales. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'

const source = fs.readFileSync(new URL('../supabase/functions/skyward-login/login.ts', import.meta.url), 'utf8')
const module = { exports: {} }
new Function('module', 'exports', ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText)(module, module.exports)
const { crearLogin, leerConfiguracion } = module.exports
const id = 'a1234567-1234-4567-89ab-0123456789ab'
const secret = 'sb_secret_solo_backend'
const conf = { url: 'https://test.supabase.co', publicKey: 'sb_publishable_test', serviceKey: secret,
  origins: ['https://skyward.example'], hmacSecret: 'secreto-HMAC-aislado-32-caracteres-o-mas', trustedIpHeader: 'x-real-ip' }
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const peticion = (body = { usuario: '  Alice_1 ', clave: ' contraseña sin recortar ' }, headers = {}, method = 'POST') => new Request('https://test.supabase.co/functions/v1/skyward-login', {
  method, headers: { 'content-type': 'application/json', origin: conf.origins[0], 'x-real-ip': '192.0.2.8', ...headers },
  body: method === 'POST' ? JSON.stringify(body) : undefined,
})
function preparar({ existe = true, adminStatus = 200, authStatus = 200, allowed = true, tokenId = id, fetchExtra } = {}) {
  const llamadas = []
  const solicitar = async (url, init) => {
    llamadas.push({ url, ...init, datos: init.body ? JSON.parse(init.body) : undefined })
    if (fetchExtra) { const resp = await fetchExtra(url, init); if (resp) return resp }
    if (url.includes('/rpc/')) return json({ allowed, retry_after: allowed ? 0 : 177 })
    if (url.includes('/skyward_profiles')) return json(existe ? [{ user_id: id }] : [])
    if (url.includes('/admin/users/')) return existe ? json({ id, email: 'privado@example.test' }, adminStatus) : json({ error: 'no existe' }, 404)
    if (url.includes('/token?')) return json(authStatus === 200 ? {
      access_token: 'access-prueba', refresh_token: 'refresh-prueba', user: { id: tokenId, email: 'privado@example.test' },
      expires_in: 3600, token_type: 'bearer',
    } : { error: 'Email no confirmado o contraseña incorrecta' }, authStatus)
    throw new Error('Ruta inesperada')
  }
  return { llamadas, handler: crearLogin(conf, { fetch: solicitar, minimumMs: 0 }) }
}

test('alias normalizado, contraseña intacta; respuesta sólo tokens y ningún correo/clave backend', async () => {
  const { handler, llamadas } = preparar()
  const res = await handler(peticion())
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { access_token: 'access-prueba', refresh_token: 'refresh-prueba' })
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('access-control-allow-origin'), conf.origins[0])
  assert.match(llamadas[1].url, /username=eq.alice_1/)
  assert.deepEqual(llamadas[3].datos, { email: 'privado@example.test', password: ' contraseña sin recortar ' })
  assert.equal(llamadas[3].headers.apikey, conf.publicKey)
  assert.equal(llamadas[3].headers.Authorization, undefined)
  for (const llamada of llamadas.slice(0, 3)) assert.equal(llamada.headers.apikey, secret)
  assert(!JSON.stringify(llamadas[0].datos).includes('alice'))
  assert.deepEqual(Object.keys(llamadas[0].datos).sort(), ['p_alias_hash', 'p_ip_hash'])
  for (const v of Object.values(llamadas[0].datos)) assert.match(v, /^[a-f0-9]{64}$/)
})

test('alias ausente, contraseña errónea y correo sin confirmar comparten error 401', async () => {
  let esperado
  for (const caso of [{ existe: false, authStatus: 400 }, { authStatus: 400 }, { authStatus: 422 }]) {
    const { handler, llamadas } = preparar(caso)
    const res = await handler(peticion())
    assert.equal(res.status, 401)
    const body = await res.text()
    esperado ??= body
    assert.equal(body, esperado)
    assert.equal(llamadas.length, 4)
    if (caso.existe === false) {
      assert(llamadas[2].url.endsWith('00000000-0000-0000-0000-000000000000'))
      assert.equal(llamadas[3].datos.email, 'skyward-login-inexistente@example.invalid')
    }
  }
})

test('aunque el dummy autentique accidentalmente, no entrega tokens; tampoco si Auth devuelve otro usuario', async () => {
  for (const caso of [{ existe: false }, { tokenId: 'b1234567-1234-4567-89ab-0123456789ab' }]) {
    const { handler } = preparar(caso)
    const res = await handler(peticion())
    assert.equal(res.status, 401)
    assert(!JSON.stringify(await res.json()).includes('token'))
  }
})

test('respuesta Admin anidada y directa mantienen el mismo contrato sin exponer el usuario', async () => {
  const { handler } = preparar({ fetchExtra: url => url.includes('/admin/users/')
    ? json({ user: { id, email: 'privado@example.test' } }) : undefined })
  const res = await handler(peticion())
  assert.equal(res.status, 200)
  assert.deepEqual(Object.keys(await res.json()).sort(), ['access_token', 'refresh_token'])
})

test('rate limit denegado corta antes de buscar perfil y no revela existencia', async () => {
  const { handler, llamadas } = preparar({ allowed: false })
  const res = await handler(peticion())
  assert.equal(res.status, 429)
  assert.equal(res.headers.get('retry-after'), '177')
  assert.equal(llamadas.length, 1)
})

test('fallos del limiter, perfil y Admin fallan cerrados sin exponer detalles ni probar contraseñas', async () => {
  for (const ruta of ['/rpc/', '/skyward_profiles', '/admin/users/']) {
    const { handler, llamadas } = preparar({ fetchExtra: url => url.includes(ruta) ? json({ secreto: secret }, 500) : undefined })
    const res = await handler(peticion())
    assert.equal(res.status, 503)
    assert(!JSON.stringify(await res.json()).includes(secret))
    assert(!llamadas.some(l => l.url.includes('/token?')))
  }
})

test('CORS exacto, preflight sin auth, método y origen rechazados antes del backend', async () => {
  const { handler, llamadas } = preparar()
  const preflight = await handler(peticion(undefined, {}, 'OPTIONS'))
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('access-control-allow-origin'), conf.origins[0])
  for (const header of ['authorization', 'apikey', 'content-type', 'x-client-info', 'x-retry-count', 'traceparent', 'tracestate', 'baggage'])
    assert(preflight.headers.get('access-control-allow-headers').split(', ').includes(header))
  assert.equal((await handler(peticion(undefined, { origin: 'https://skyward.example.atacante.test' }))).status, 403)
  assert.equal((await handler(peticion(undefined, {}, 'GET'))).status, 405)
  assert.equal(llamadas.length, 0)
})

test('bytes reales acotados incluso sin Content-Length; validación estructural no consulta Auth', async () => {
  const { handler, llamadas } = preparar()
  const grande = new Request('https://test.supabase.co/functions/v1/skyward-login', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ usuario: 'alice', clave: 'x'.repeat(5000) }),
  })
  assert.equal((await handler(grande)).status, 413)
  for (const b of [[], null, {}, { usuario: 'alice', clave: '' }, { usuario: 'alice', clave: 'x', user_id: id }]) {
    assert.equal((await handler(peticion(b))).status, 400)
  }
  assert.equal((await handler(peticion(undefined, { 'content-type': 'text/plain' }))).status, 415)
  assert.equal(llamadas.length, 0)
})

test('alias fuera del patrón se limita y autentica dummy; nunca construye un filtro inyectable', async () => {
  for (const usuario of ['a,b).or(user_id.neq.null)', 'Kevin', 'josé']) {
    const { handler, llamadas } = preparar({ existe: false, authStatus: 400 })
    const res = await handler(peticion({ usuario, clave: 'prueba' }))
    assert.equal(res.status, 401)
    assert.equal(new URL(llamadas[1].url).searchParams.get('username'), 'eq.!invalido!')
    assert.equal(llamadas.length, 4)
  }
})

test('HMAC estable normaliza alias e IPv6 y separa ambas clases sin datos en claro', async () => {
  const { handler, llamadas } = preparar({ authStatus: 400 })
  await handler(peticion({ usuario: 'ALICE_1', clave: 'x' }, { 'x-real-ip': '2001:db8:0:0:0:0:0:1' }))
  await handler(peticion({ usuario: 'alice_1', clave: 'y' }, { 'x-real-ip': '2001:db8::1' }))
  assert.deepEqual(llamadas[0].datos, llamadas[4].datos)
  assert.notEqual(llamadas[0].datos.p_ip_hash, llamadas[0].datos.p_alias_hash)
})

test('sin header verificado ignora IP aportada por cliente y evita bloquear globalmente aliases diferentes', async () => {
  const buckets = []
  const handler = crearLogin({ ...conf, trustedIpHeader: undefined }, { minimumMs: 0, fetch: async (_url, init) => {
    buckets.push(JSON.parse(init.body)); return json({ allowed: false, retry_after: 9 })
  } })
  await handler(peticion(undefined, { 'x-real-ip': '192.0.2.10' }))
  await handler(peticion(undefined, { 'x-real-ip': '192.0.2.99' }))
  assert.deepEqual(buckets[0], buckets[1])
  assert.equal(buckets[0].p_ip_hash, null)
  await handler(peticion({ usuario: 'otro_alias', clave: 'x' }))
  assert.notEqual(buckets[0].p_alias_hash, buckets[2].p_alias_hash)
  assert.equal(buckets[2].p_ip_hash, null)
})

test('con proxy configurado, un header faltante, múltiple o inválido falla cerrado', async () => {
  const { handler, llamadas } = preparar()
  for (const ip of ['', '192.0.2.10, 192.0.2.99', 'no-ip', '999.0.0.1']) {
    assert.equal((await handler(peticion(undefined, { 'x-real-ip': ip }))).status, 503)
  }
  assert.equal(llamadas.length, 0)
})

test('timeout aborta upstream y cuerpo lento sin dejar login pendiente', async () => {
  const handler = crearLogin(conf, { minimumMs: 0, timeoutMs: 25, fetch: (_url, init) => new Promise((_resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
  }) })
  assert.equal((await handler(peticion())).status, 503)
  let cancelado = false
  const lento = new Request('https://test.supabase.co/functions/v1/skyward-login', {
    method: 'POST', headers: { 'content-type': 'application/json' }, duplex: 'half',
    body: new ReadableStream({ cancel() { cancelado = true } }),
  })
  assert.equal((await handler(lento)).status, 503)
  assert(cancelado)
})

test('configuración incompleta, clave pública privilegiada o CORS abierto se rechaza', async () => {
  const vars = { SUPABASE_URL: conf.url, SKYWARD_PUBLISHABLE_KEY: conf.publicKey, SKYWARD_SECRET_KEY: secret,
    SKYWARD_RATE_LIMIT_SECRET: conf.hmacSecret, SKYWARD_ALLOWED_ORIGINS: conf.origins.join(',') }
  assert(leerConfiguracion(k => vars[k]))
  for (const mal of [{ SKYWARD_ALLOWED_ORIGINS: '*' }, { SKYWARD_RATE_LIMIT_SECRET: '' },
    { SKYWARD_PUBLISHABLE_KEY: secret }, { SUPABASE_URL: 'https://test.supabase.co/other' }]) {
    assert.equal(leerConfiguracion(k => ({ ...vars, ...mal })[k]), null)
  }
  assert.equal((await crearLogin(null)(peticion())).status, 503)
  const jwt = role => `e30.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.firma_ficticia`
  assert(leerConfiguracion(k => ({ ...vars, SKYWARD_PUBLISHABLE_KEY: jwt('anon') })[k]))
  assert.equal(leerConfiguracion(k => ({ ...vars, SKYWARD_PUBLISHABLE_KEY: jwt('service_role') })[k]), null)
})

test('claves legacy anon/service_role usan Bearer y apikey, sin enviar servicio a password auth', async () => {
  const llamadas = []
  const handler = crearLogin({ ...conf, publicKey: 'legacy-anon-jwt', serviceKey: 'legacy-service-jwt' }, { minimumMs: 0,
    fetch: async (url, init) => {
      llamadas.push({ url, ...init })
      if (url.includes('/rpc/')) return json({ allowed: true, retry_after: 0 })
      if (url.includes('/skyward_profiles')) return json([])
      if (url.includes('/admin/users/')) return json({}, 404)
      return json({}, 400)
    },
  })
  assert.equal((await handler(peticion())).status, 401)
  for (const l of llamadas.slice(0, 3)) assert.equal(l.headers.Authorization, 'Bearer legacy-service-jwt')
  assert.equal(llamadas[3].headers.Authorization, 'Bearer legacy-anon-jwt')
  assert.equal(llamadas[3].headers.apikey, 'legacy-anon-jwt')
})

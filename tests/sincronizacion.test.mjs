/** Contratos de sync con transporte CAS simulado y Dexie/fake-indexeddb, sin red ni datos reales. */
import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const raiz = process.cwd()
const cache = new Map()
function cargar(archivo) {
  let ruta = path.resolve(raiz, archivo)
  if (!path.extname(ruta)) ruta += fs.existsSync(`${ruta}.ts`) ? '.ts' : '.tsx'
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }; cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const resolver = nombre => nombre.startsWith('.')
    ? cargar(path.resolve(path.dirname(ruta), nombre === '../i18n' ? '../i18n/index' : nombre)) : require(nombre)
  new Function('require', 'module', 'exports', codigo)(resolver, modulo, modulo.exports)
  return modulo.exports
}
const { crearMotorSync, ErrorSync } = cargar('src/nube/sincronizacionMotor.ts')
const { CODIGOS_SYNC, presentarEstadoSync, clasificarErrorSync, clasificarErrorRemoto } = cargar('src/nube/mensajesSync.ts')
const USUARIO = '11111111-1111-4111-8111-111111111111'
const copiar = v => structuredClone(v)
const snapshot = valor => ({ json: JSON.stringify({ valor }), huella: valor })
function servidor(valor = null) {
  return {
    fila: valor === null ? null : { user_id: USUARIO, revision: 1, mutation_id: 'inicial', updated_at: '2026-09-20', snapshot: { valor } },
    metadata: 0, completos: 0, envios: [], antesGuardar: null, despuesGuardar: null, alLeerCompleto: null,
    cambiar(valor) { this.fila = { ...this.fila, user_id: USUARIO, revision: (this.fila?.revision ?? 0) + 1, mutation_id: `externa-${valor}`, snapshot: { valor }, updated_at: '2026-09-20' } },
    async leer(completo) {
      if (completo) this.completos++; else this.metadata++
      const fila = copiar(this.fila)
      if (completo) await this.alLeerCompleto?.()
      if (fila && !completo) delete fila.snapshot
      return fila
    },
    async guardar(envio) {
      this.envios.push(copiar(envio))
      await this.antesGuardar?.(envio)
      if (this.fila?.mutation_id === envio.id) return { ...copiar(this.fila), aceptado: true }
      if (envio.revision !== (this.fila?.revision ?? 0)) return { ...(this.fila ?? { user_id: USUARIO, revision: 0 }), aceptado: false }
      this.fila = { user_id: USUARIO, revision: envio.revision + 1, mutation_id: envio.id, updated_at: '2026-09-20', snapshot: JSON.parse(envio.snapshot.json) }
      await this.despuesGuardar?.(envio)
      return { ...copiar(this.fila), aceptado: true }
    },
  }
}
let secuencia = 0
function equipo(remoto, valor, { base = null, nueva = false } = {}) {
  const e = { local: snapshot(valor), meta: base === null ? undefined : { usuarioId: USUARIO, revision: 1, huella: base }, copias: [], estados: [], activo: true, conectado: true, aplicaciones: 0 }
  e.motor = crearMotorSync({
    usuarioId: USUARIO, activo: () => e.activo, conectado: () => e.conectado,
    uuid: () => `operacion-${++secuencia}`, ahora: () => '2026-09-20T12:00:00Z', estado: v => e.estados.push(v),
    exclusivo: f => f(), inicial: nueva ? copiar(e.local) : undefined,
    preparar: async json => snapshot(JSON.parse(json).valor), remoto,
    local: {
      leer: async () => copiar(e.local),
      aplicar: async (esperado, nuevo) => {
        if (e.local.huella !== esperado.huella || !e.activo) return false
        e.local = copiar(nuevo); e.aplicaciones++; return true
      },
    },
    memoria: {
      leer: async () => copiar(e.meta), guardar: async m => { e.meta = copiar(m) },
      guardarCopia: async c => { const i = e.copias.findIndex(x => x.id === c.id); if (i < 0) e.copias.push(copiar(c)); else e.copias[i] = copiar(c) },
      copia: async id => copiar(e.copias.find(c => c.id === id)), copias: async () => copiar(e.copias),
    },
  })
  return e
}
const fase = e => e.estados.at(-1)?.fase

test('primera copia crea revisión1 mediante CAS0', async () => {
  const s = servidor(); const e = equipo(s, 'local')
  await e.motor.sincronizar()
  assert.equal(s.fila.revision, 1); assert.equal(s.fila.snapshot.valor, 'local')
  assert.equal(s.envios[0].revision, 0); assert.equal(fase(e), 'sincronizado')
})
test('base nueva descarga remoto y conserva copia inicial, sin subir semillas', async () => {
  const s = servidor('nube'); const e = equipo(s, 'semillas', { nueva: true })
  await e.motor.sincronizar()
  assert.equal(e.local.huella, 'nube'); assert.equal(s.envios.length, 0)
  assert.equal(e.copias[0].local, snapshot('semillas').json)
})
test('base existente sin historial pide elección; no asume que es reemplazable', async () => {
  const s = servidor('nube'); const e = equipo(s, 'local')
  await e.motor.sincronizar()
  assert.equal(fase(e), 'conflicto'); assert.equal(e.aplicaciones, 0); assert.equal(s.envios.length, 0)
  assert.equal((await e.motor.consultarConflicto()).remoto, snapshot('nube').json)
})
test('sin conexión guarda pendiente sin hacer llamadas; reconectar sube local', async () => {
  const s = servidor('base'); const e = equipo(s, 'edición', { base: 'base' }); e.conectado = false
  await e.motor.sincronizar()
  assert.equal(fase(e), 'pendiente'); assert.equal(s.metadata, 0); assert.equal(e.local.huella, 'edición')
  e.conectado = true; await e.motor.sincronizar()
  assert.equal(s.fila.snapshot.valor, 'edición'); assert.equal(fase(e), 'sincronizado')
})
test('sondeos sin cambios leen sólo metadata y no vuelven a subir/bajar adjuntos', async () => {
  const s = servidor('base'); const e = equipo(s, 'base', { base: 'base' })
  for (let i = 0; i < 4; i++) await e.motor.sincronizar()
  assert.equal(s.metadata, 4); assert.equal(s.completos, 0); assert.equal(s.envios.length, 0)
})
test('cambio remoto se aplica a local sin cambios y no genera bucle de subida', async () => {
  const s = servidor('base'); const e = equipo(s, 'base', { base: 'base' }); s.cambiar('remoto2')
  await e.motor.sincronizar(); await e.motor.sincronizar()
  assert.equal(e.local.huella, 'remoto2'); assert.equal(e.aplicaciones, 1); assert.equal(s.envios.length, 0)
  assert.equal(s.completos, 1)
})
test('edición local durante descarga gana protección atómica y archiva conflicto', async () => {
  const s = servidor('base'); const e = equipo(s, 'base', { base: 'base' }); s.cambiar('remoto2')
  s.alLeerCompleto = () => { e.local = snapshot('nueva edición') }
  await e.motor.sincronizar()
  assert.equal(e.local.huella, 'nueva edición'); assert.equal(fase(e), 'conflicto')
  assert.equal(JSON.parse(e.copias.at(-1).local).valor, 'nueva edición')
})
test('edición durante envío se sube después con revisión nueva, sin perderla', async () => {
  const s = servidor('base'); const e = equipo(s, 'uno', { base: 'base' })
  s.despuesGuardar = () => { if (s.envios.length === 1) e.local = snapshot('dos') }
  await e.motor.sincronizar()
  assert.equal(s.fila.snapshot.valor, 'dos'); assert.equal(s.fila.revision, 3)
  assert.deepEqual(s.envios.map(x => x.revision), [1, 2]); assert.equal(fase(e), 'sincronizado')
})
test('dos equipos: el segundo no sobreescribe una revisión que no conocía', async () => {
  const s = servidor('base'); const a = equipo(s, 'A', { base: 'base' }); const b = equipo(s, 'B', { base: 'base' })
  await a.motor.sincronizar(); await b.motor.sincronizar()
  assert.equal(s.fila.snapshot.valor, 'A'); assert.equal(fase(b), 'conflicto'); assert.equal(b.local.huella, 'B')
})
test('CAS detecta carrera incluso si otro equipo escribe después de consultar metadata', async () => {
  const s = servidor('base'); const e = equipo(s, 'local', { base: 'base' })
  s.antesGuardar = () => s.cambiar('otro equipo')
  await e.motor.sincronizar()
  assert.equal(s.fila.snapshot.valor, 'otro equipo'); assert.equal(fase(e), 'conflicto'); assert.equal(e.local.huella, 'local')
})
test('respuesta perdida después de commit se recupera por UUID sin duplicar revisión', async () => {
  const s = servidor('base'); const e = equipo(s, 'nuevo', { base: 'base' })
  s.despuesGuardar = () => { throw new ErrorSync('Sin red', true) }
  await e.motor.sincronizar()
  assert.equal(fase(e), 'pendiente'); assert.ok(e.meta.envio)
  s.despuesGuardar = null; await e.motor.sincronizar()
  assert.equal(s.envios.length, 1); assert.equal(s.fila.revision, 2); assert.equal(e.meta.envio, undefined)
  assert.equal(fase(e), 'sincronizado')
})
test('reintento previo al commit conserva UUID/cuerpo; edición posterior tiene otro envío', async () => {
  const s = servidor('base'); const e = equipo(s, 'uno', { base: 'base' })
  s.antesGuardar = () => { throw new ErrorSync('Sin red', true) }
  await e.motor.sincronizar(); e.local = snapshot('dos'); s.antesGuardar = null
  await e.motor.sincronizar()
  assert.equal(s.envios[0].id, s.envios[1].id); assert.deepEqual(s.envios[0].snapshot, s.envios[1].snapshot)
  assert.notEqual(s.envios[1].id, s.envios[2].id); assert.equal(s.fila.snapshot.valor, 'dos')
})
test('rechazo definitivo permite corregir el cuerpo en lugar de insistir con el rechazado', async () => {
  const s = servidor('base'); const e = equipo(s, 'rechazado', { base: 'base' })
  s.antesGuardar = () => { throw new ErrorSync('El servidor rechazó la copia.', false, true) }
  await e.motor.sincronizar(); assert.equal(fase(e), 'error'); assert.equal(e.meta.envio, undefined)
  e.local = snapshot('corregido'); s.antesGuardar = null; await e.motor.sincronizar()
  assert.equal(s.fila.snapshot.valor, 'corregido'); assert.notEqual(s.envios[0].id, s.envios[1].id)
})
for (const eleccion of ['local', 'remoto']) test(`resolver explícitamente ${eleccion} conserva las dos copias descargables`, async () => {
  const s = servidor('nube'); const e = equipo(s, 'equipo')
  await e.motor.sincronizar(); const c = await e.motor.consultarConflicto()
  await e.motor.resolverConflicto(c.id, eleccion)
  assert.equal(fase(e), 'sincronizado'); assert.equal(await e.motor.consultarConflicto(), null)
  assert.equal(e.local.huella, eleccion === 'local' ? 'equipo' : 'nube')
  assert.equal(s.fila.snapshot.valor, eleccion === 'local' ? 'equipo' : 'nube')
  const [archivo] = await e.motor.listarCopias()
  assert.equal(archivo.local, snapshot('equipo').json); assert.equal(archivo.remoto, snapshot('nube').json); assert.equal(archivo.resuelto, true)
})
for (const lugar of ['local', 'remoto']) test(`si cambia ${lugar} durante un conflicto, la elección antigua no destruye esa edición`, async () => {
  const s = servidor('nube'); const e = equipo(s, 'equipo')
  await e.motor.sincronizar(); const c = await e.motor.consultarConflicto()
  if (lugar === 'local') e.local = snapshot('nuevo'); else s.cambiar('nuevo')
  await e.motor.resolverConflicto(c.id, 'remoto')
  assert.equal(fase(e), 'conflicto'); assert.notEqual((await e.motor.consultarConflicto()).id, c.id)
  assert.equal(e.aplicaciones, 0); assert.equal(e.copias.length, 2)
})
test('no acepta cache ni respuesta de otra cuenta', async () => {
  const s = servidor('base'); const e = equipo(s, 'local', { base: 'base' })
  e.meta.usuarioId = 'otra'; await e.motor.sincronizar()
  assert.equal(fase(e), 'error'); assert.equal(s.metadata, 0); assert.equal(e.estados.at(-1).codigo, 'cache_otra_cuenta')
  e.meta.usuarioId = USUARIO; s.fila.user_id = 'otra'; await e.motor.sincronizar()
  assert.equal(fase(e), 'error'); assert.equal(s.envios.length, 0); assert.equal(e.aplicaciones, 0); assert.equal(e.estados.at(-1).codigo, 'respuesta_invalida')
})
test('detener mientras llega una descarga impide aplicar o notificar la sesión anterior', async () => {
  const s = servidor('base'); const e = equipo(s, 'base', { base: 'base' }); s.cambiar('nuevo')
  s.alLeerCompleto = () => { e.activo = false }
  await e.motor.sincronizar()
  assert.equal(e.aplicaciones, 0); assert.equal(e.local.huella, 'base'); assert.equal(e.estados.length, 0)
})
test('fila remota desaparecida no borra local ni se recrea sin decisión', async () => {
  const s = servidor(); const e = equipo(s, 'base', { base: 'base' })
  await e.motor.sincronizar(); const c = await e.motor.consultarConflicto()
  assert.equal(fase(e), 'conflicto'); assert.equal(c.remoto, null); assert.equal(s.envios.length, 0)
  await e.motor.resolverConflicto(c.id, 'remoto')
  assert.equal(e.local.huella, 'base'); assert.equal(e.aplicaciones, 0)
})

const { SkywardDB, exportar } = cargar('src/datos/db.ts')
const { TABLAS_RESPALDO } = cargar('src/datos/respaldo.ts')
const { prepararSnapshot, crearAlmacenLocal, MemoriaSincronizacion } = cargar('src/nube/sincronizacionPersistencia.ts')
function respaldo(monto = 100) {
  return JSON.stringify({ version: 3, exportado: '2026-09-20T12:00:00.000Z', ...Object.fromEntries(TABLAS_RESPALDO.map(t => [t, []])),
    ajustes: [{ id: 1, sueldoMensual: 0, horasPorMes: 160, cotizaciones: { USD: 7600 }, monedas: ['USD'], monedaSecundaria: 'USD', ultimoRegistro: '', racha: 0 }],
    cuentas: [{ id: 1, nombre: 'Cuenta efímera', moneda: 'PYG', saldoInicial: monto, tipo: 'efectivo', icono: 'pouch', orden: 0, enTotal: true, archivada: false }] })
}
test('SHA ignora exportado/orden de claves, pero detecta cambio real de importe', async () => {
  const a = await prepararSnapshot(respaldo())
  const d = JSON.parse(respaldo()); d.exportado = '2026-09-21T12:00:00.000Z'
  const b = await prepararSnapshot(JSON.stringify(Object.fromEntries(Object.entries(d).reverse())))
  assert.equal(a.huella, b.huella); assert.notEqual(a.huella, (await prepararSnapshot(respaldo(101))).huella)
})
test('restauración condicional Dexie preserva un cambio local ocurrido antes del bloqueo', async () => {
  const base = new SkywardDB(`sync-test-${crypto.randomUUID()}`)
  try {
    await base.open(); await base.ajustes.put(JSON.parse(respaldo()).ajustes[0])
    const almacen = crearAlmacenLocal(base, () => true)
    const vacio = await almacen.leer(); const uno = await prepararSnapshot(respaldo(100))
    assert.equal(await almacen.aplicar(vacio, uno), true)
    const antes = await almacen.leer(); await base.cuentas.update(1, { saldoInicial: 200 })
    assert.equal(await almacen.aplicar(antes, await prepararSnapshot(respaldo(300))), false)
    assert.equal((await base.cuentas.get(1)).saldoInicial, 200)
    const actual = await almacen.leer()
    assert.equal(await almacen.aplicar(actual, await prepararSnapshot(respaldo(400))), true)
    assert.equal(JSON.parse(await exportar(base)).cuentas[0].saldoInicial, 400)
  } finally { await base.delete() }
})
test('archivos de conflicto y envío pendiente sobreviven al cierre; propietario inválido se rechaza', async () => {
  const nombre = `sync-archivos-${crypto.randomUUID()}`
  const memoria = new MemoriaSincronizacion(nombre, USUARIO)
  const copia = { id: 'copia', usuarioId: USUARIO, creado: '2026-09-20', local: respaldo(), remoto: respaldo(200), revisionRemota: 2, huellaLocal: 'a', huellaRemota: 'b' }
  try {
    await memoria.guardarCopia(copia)
    await memoria.guardar({ usuarioId: USUARIO, revision: 1, huella: 'a', envio: { id: 'uuid', revision: 1, snapshot: snapshot('pendiente') } })
    memoria.close(); await memoria.open()
    assert.deepEqual(await memoria.copia('copia'), copia); assert.equal((await memoria.leer()).envio.id, 'uuid')
    await assert.rejects(() => memoria.guardar({ usuarioId: 'otro', revision: 1, huella: 'a' }), /otra cuenta/)
  } finally { await memoria.delete() }
})
test('snapshot malformado y >10MiB fallan antes de una restauración', async () => {
  await assert.rejects(() => prepararSnapshot('{"version":3,"movimientos":[]}'), e => e.codigo === 'copia_invalida')
  const d = JSON.parse(respaldo()); d.extra = 'a'.repeat(10 * 1024 * 1024)
  await assert.rejects(() => prepararSnapshot(JSON.stringify(d)), e => e.codigo === 'copia_grande' && /10 MiB/.test(e.message))
  await assert.rejects(() => prepararSnapshot('{"version":99}'), e => e.codigo === 'version_incompatible')
})

const { createClient } = require('@supabase/supabase-js')
const { iniciarSincronizacion, urlProyectoSincronizacion } = cargar('src/nube/sincronizacion.ts')
const { nombreBaseUsuario } = cargar('src/datos/identidadBase.ts')
const Dexie = require('dexie').default
async function integracion(accion) {
  const usuarioId = crypto.randomUUID()
  const base = new SkywardDB(nombreBaseUsuario(usuarioId, 'https://ejemplo-sync.supabase.co'))
  const estados = [], peticiones = []
  const contexto = { base, usuarioId, estados, peticiones, fila: null, usuarioSesion: usuarioId, antesFetch: null, control: null }
  const cliente = createClient('https://ejemplo-sync.supabase.co', 'publishable-simulada', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (url, opciones) => {
      // Nunca llama al fetch global: todas las respuestas se producen en memoria.
      peticiones.push({ url: String(url), authorization: new Headers(opciones.headers).get('Authorization'), cuerpo: opciones.body })
      await contexto.antesFetch?.(url, opciones)
      if (opciones.signal?.aborted) throw new DOMException('Cancelado', 'AbortError')
      if (contexto.falloHTTP) return new Response(JSON.stringify(contexto.falloHTTP.error), { status: contexto.falloHTTP.status, headers: { 'Content-Type': 'application/json' } })
      let resultado
      if (String(url).includes('/rpc/')) {
        const { p_revision, p_mutacion, p_snapshot } = JSON.parse(opciones.body)
        const aceptado = p_revision === (contexto.fila?.revision ?? 0)
        if (aceptado) contexto.fila = { user_id: usuarioId, revision: p_revision + 1, mutation_id: p_mutacion, updated_at: '2026-09-20', snapshot: p_snapshot }
        resultado = { ...contexto.fila, aceptado }
      } else {
        resultado = contexto.fila ? copiar(contexto.fila) : null
        if (resultado && !new URL(url).searchParams.get('select').includes(',snapshot')) delete resultado.snapshot
        resultado = resultado ? [resultado] : [] // maybeSingle GET transforma [] en null.
      }
      return new Response(JSON.stringify(resultado), { status: 200, headers: { 'Content-Type': 'application/json' } })
    } },
  })
  cliente.auth.getSession = async () => ({ data: { session: { access_token: `token-${contexto.usuarioSesion}`, user: { id: contexto.usuarioSesion } } }, error: null })
  contexto.cliente = cliente
  try {
    await base.open()
    const datos = JSON.parse(respaldo())
    await base.ajustes.put(datos.ajustes[0]); await base.cuentas.put(datos.cuentas[0])
    await accion(contexto)
  } finally {
    contexto.control?.detener()
    await contexto.control?.sincronizar()
    await base.delete()
    await Dexie.delete(`${base.name}-sync-ejemplo-sync.supabase.co`)
    cliente.auth.stopAutoRefresh()
  }
}
test('cliente Supabase real fija token, usa CAS y no descarga cuerpos en sondeos iguales', async () => integracion(async c => {
  c.control = await iniciarSincronizacion({ cliente: c.cliente, usuarioId: c.usuarioId, base: c.base, onEstado: e => c.estados.push(e) })
  assert.equal(c.fila.revision, 1)
  assert.equal(c.peticiones.filter(p => p.url.includes('/rpc/')).length, 1)
  assert.ok(c.peticiones.every(p => p.authorization === `Bearer token-${c.usuarioId}`))
  await c.control.sincronizar()
  assert.ok(c.peticiones.filter(p => !p.url.includes('/rpc/')).every(p => !new URL(p.url).searchParams.get('select').includes(',snapshot')))
  assert.equal(c.estados.at(-1).fase, 'sincronizado')
}))
test('cliente rechaza DB ajena o sesión cambiada sin enviar su snapshot', async () => integracion(async c => {
  await assert.rejects(() => iniciarSincronizacion({ cliente: c.cliente, usuarioId: crypto.randomUUID(), base: c.base, onEstado: () => {} }), /base local/)
  c.usuarioSesion = crypto.randomUUID()
  c.control = await iniciarSincronizacion({ cliente: c.cliente, usuarioId: c.usuarioId, base: c.base, onEstado: e => c.estados.push(e) })
  assert.equal(c.peticiones.length, 0); assert.equal(c.estados.at(-1).fase, 'error')
  assert.equal(c.estados.at(-1).codigo, 'sesion_cambiada')
}))
test('el error HTTP real produce código accionable y no muestra texto arbitrario del servidor', async () => integracion(async c => {
  c.falloHTTP = { status: 403, error: { code: '42501', message: 'texto privado del servidor', details: 'dato privado' } }
  c.control = await iniciarSincronizacion({ cliente: c.cliente, usuarioId: c.usuarioId, base: c.base, onEstado: e => c.estados.push(e) })
  assert.equal(c.estados.at(-1).codigo, 'sin_permiso')
  assert.equal(c.estados.at(-1).fase, 'error')
  assert.doesNotMatch(JSON.stringify(presentarEstadoSync(c.estados.at(-1), 'en')), /privado/)
  assert.equal(c.peticiones.filter(p => p.url.includes('/rpc/')).length, 0)
}))
test('namespace de proyecto conserva prefijo/puerto al convertir el endpoint realtime', () => {
  assert.equal(urlProyectoSincronizacion('wss://example.test/prefijo/realtime/v1?apikey=no-mostrar'), 'https://example.test/prefijo')
  assert.equal(urlProyectoSincronizacion('ws://localhost:54321/realtime/v1'), 'http://localhost:54321/')
  assert.equal(urlProyectoSincronizacion('wss://example.test/prefijo/realtime/v1/websocket'), 'https://example.test/prefijo')
  assert.notEqual(nombreBaseUsuario(USUARIO, 'https://example.test/uno'), nombreBaseUsuario(USUARIO, 'https://example.test/dos'))
  assert.throws(() => urlProyectoSincronizacion('wss://example.test/sin-endpoint'), /proyecto/)
})
test('AbortSignal durante fetch inicial no sube ni aplica datos', async () => integracion(async c => {
  const abortar = new AbortController()
  c.antesFetch = () => abortar.abort()
  c.control = await iniciarSincronizacion({ cliente: c.cliente, usuarioId: c.usuarioId, base: c.base, signal: abortar.signal, onEstado: e => c.estados.push(e) })
  assert.equal(c.fila, null); assert.equal(c.peticiones.filter(p => p.url.includes('/rpc/')).length, 0)
  assert.equal((await c.base.cuentas.get(1)).saldoInicial, 100)
}))
test('importación condicional incluye bytes de adjuntos dentro del mismo bloqueo', async () => {
  const base = new SkywardDB(`sync-adjunto-${crypto.randomUUID()}`)
  try {
    await base.open(); await base.ajustes.put(JSON.parse(respaldo()).ajustes[0])
    await base.cuentas.put(JSON.parse(respaldo()).cuentas[0])
    await base.categorias.put({ id: 1, nombre: 'Prueba', mote: 'Prueba', tipo: 'gasto', limite: 0, orden: 0, icono: 'pouch' })
    await base.movimientos.put({ id: 1, tipo: 'gasto', monto: 10, moneda: 'PYG', cotizacion: 1, cuentaId: 1, categoriaId: 1, fecha: '2026-09-20', nota: '', creado: 1, tieneAdjunto: true })
    await base.adjuntos.put({ id: 1, movimientoId: 1, tipo: 'application/pdf', datos: new Blob(['%PDF-1.4\noriginal'], { type: 'application/pdf' }) })
    const local = crearAlmacenLocal(base, () => true)
    const antes = await local.leer()
    await base.adjuntos.update(1, { datos: new Blob(['%PDF-1.4\ndistinto'], { type: 'application/pdf' }) })
    assert.equal(await local.aplicar(antes, antes), false, 'Incluso mismo tamaño/MIME tiene contenido distinto')
    const actual = await local.leer()
    assert.equal(await local.aplicar(actual, antes), true)
    assert.equal(await (await base.adjuntos.get(1)).datos.text(), '%PDF-1.4\noriginal')
  } finally { await base.delete() }
})

test('todos los códigos tienen mensajes y pasos completos en cuatro idiomas', () => {
  for (const codigo of CODIGOS_SYNC) {
    const original = presentarEstadoSync({ fase: 'error', codigo }, 'es')
    for (const idioma of ['es', 'pt', 'en', 'ja']) {
      const vista = presentarEstadoSync({ fase: 'error', codigo }, idioma)
      assert.equal(vista.codigo, codigo)
      for (const campo of ['titulo', 'mensaje', 'paso']) assert.ok(vista[campo].trim().length > 0, `${codigo}/${idioma}/${campo}`)
      if (vista.accion !== 'ninguna') assert.ok(vista.etiquetaAccion.trim())
      if (idioma !== 'es') assert.notEqual(vista.mensaje, original.mensaje, `${codigo}/${idioma} no puede usar fallback español`)
    }
  }
})
test('cambiar idioma sobre el mismo estado actualiza textos y conserva acción/código', () => {
  const estado = { fase: 'error', codigo: 'copia_grande', mensaje: 'texto anterior en español' }
  const es = presentarEstadoSync(estado, 'es'), ja = presentarEstadoSync(estado, 'ja')
  assert.notEqual(es.titulo, ja.titulo); assert.equal(es.accion, ja.accion); assert.equal(es.codigo, ja.codigo)
  assert.equal(es.accion, 'reducir_adjuntos'); assert.match(es.paso, /Exportá/)
})
test('estados legacy y códigos desconocidos usan fallback seguro sin texto de servidor', () => {
  assert.equal(presentarEstadoSync({ fase: 'conflicto' }, 'pt').accion, 'revisar_versiones')
  const mensaje = 'Cuenta personal 123456 y contenido privado'
  const vista = presentarEstadoSync({ fase: 'error', codigo: 'constructor', mensaje }, 'en')
  assert.equal(vista.codigo, 'error_desconocido'); assert.doesNotMatch(JSON.stringify(vista), /123456|privado/)
})
test('errores locales mantienen causa específica aunque se esté sin conexión', () => {
  assert.equal(clasificarErrorSync({ name: 'QuotaExceededError' }, false), 'espacio_insuficiente')
  assert.equal(clasificarErrorSync({ name: 'DexieError', inner: { name: 'QuotaExceededError' } }), 'espacio_insuficiente')
  assert.equal(clasificarErrorSync({ name: 'OpenFailedError' }), 'almacenamiento_no_disponible')
  assert.equal(clasificarErrorSync(new Error('falla'), false), 'sin_conexion')
  assert.equal(clasificarErrorSync(new ErrorSync('falla', false, false, 'cache_otra_cuenta')), 'cache_otra_cuenta')
})
test('HTTP/PostgREST distingue sesión, permiso, configuración, límite y fallo temporal', () => {
  for (const code of ['PGRST301', 'PGRST302', 'PGRST303']) assert.equal(clasificarErrorRemoto({ code }, 401), 'sesion_cambiada')
  assert.equal(clasificarErrorRemoto({ code: '42501' }, 403), 'sin_permiso')
  for (const code of ['PGRST202', 'PGRST205', 'PGRST300', '42P01', '42883']) assert.equal(clasificarErrorRemoto({ code }, 404), 'nube_sin_configurar')
  assert.equal(clasificarErrorRemoto({}, 413), 'copia_grande')
  assert.equal(clasificarErrorRemoto({}, 429), 'limite_temporal')
  assert.equal(clasificarErrorRemoto({ code: '22023' }, 400), 'copia_invalida')
  assert.equal(clasificarErrorRemoto({ code: 'PGRST003' }, 504), 'sin_conexion')
  assert.equal(clasificarErrorRemoto({ code: 'DESCONOCIDO' }, 502), 'sin_conexion')
})

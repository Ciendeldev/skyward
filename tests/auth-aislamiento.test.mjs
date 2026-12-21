import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import ts from 'typescript'

const raiz = process.cwd()
const require = createRequire(import.meta.url)
function cargar(archivo, mocks = {}) {
  const ruta = path.resolve(raiz, archivo), modulo = { exports: {} }
  const fuente = fs.readFileSync(ruta, 'utf8').replaceAll('import.meta.env', "({ VITE_SUPABASE_URL: 'https://prueba.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'publica-ficticia' })")
  const codigo = ts.transpileModule(fuente, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  new Function('require', 'module', 'exports', 'window', codigo)(nombre => {
    if (nombre in mocks) return mocks[nombre]
    return nombre.startsWith('.') ? cargar(path.resolve(path.dirname(ruta), `${nombre}.ts`), mocks) : require(nombre)
  }, modulo, modulo.exports, mocks.window)
  return modulo.exports
}
const { nombreBaseUsuario } = cargar('src/datos/identidadBase.ts')
const { crearEpocaSesion, crearVigilanteIdentidad } = cargar('src/nube/controlSesion.ts')
const { crearAlmacenSesion } = cargar('src/nube/almacenSesion.ts')
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'
const URL_A = 'https://proyecto-a.supabase.co', URL_B = 'https://proyecto-b.supabase.co'
function storage() { const datos = new Map(); return { getItem: k => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v), removeItem: k => datos.delete(k) } }

test('el namespace distingue proyecto, prefijo, puerto y usuario; normaliza sólo equivalencias reales', () => {
  assert.equal(nombreBaseUsuario(A, URL_A), nombreBaseUsuario(A.toUpperCase(), URL_A + '/'))
  assert.notEqual(nombreBaseUsuario(A, URL_A), nombreBaseUsuario(A, URL_B))
  assert.notEqual(nombreBaseUsuario(A, URL_A), nombreBaseUsuario(B, URL_A))
  assert.notEqual(nombreBaseUsuario(A, 'http://localhost:54321'), nombreBaseUsuario(A, 'http://localhost:54322'))
  assert.notEqual(nombreBaseUsuario(A, URL_A + '/uno'), nombreBaseUsuario(A, URL_A + '/dos'))
  assert.throws(() => nombreBaseUsuario('../otra', URL_A))
  assert.throws(() => nombreBaseUsuario(A, 'https://usuario:clave@example.test'))
})

test('un evento invalida getSession tardío y desmontar invalida todas las respuestas', () => {
  const epoca = crearEpocaSesion(), inicial = epoca.tomar()
  assert.equal(epoca.vigente(inicial), true)
  epoca.evento(); assert.equal(epoca.vigente(inicial), false)
  const siguiente = epoca.tomar(); epoca.detener()
  assert.equal(epoca.vigente(siguiente), false)
})

test('A → cerrar sesión → B exige recargar; cerrar sesión no olvida la identidad anterior', () => {
  const recargar = crearVigilanteIdentidad()
  assert.equal(recargar(null), false)
  assert.equal(recargar(A), false)
  assert.equal(recargar(A), false)
  assert.equal(recargar(null), false)
  assert.equal(recargar(B), true)
})

test('cerrar retira credenciales y bloquea escrituras de otra pestaña antigua, conservando otros proyectos', () => {
  const local = storage(), uno = crearAlmacenSesion(local, URL_A, () => 'cierre-1'), otraPestana = crearAlmacenSesion(local, URL_A)
  const otroProyecto = crearAlmacenSesion(local, URL_B)
  uno.setItem(uno.clave, '{"access_token":"ficticio"}')
  otroProyecto.setItem(otroProyecto.clave, 'otro-proyecto')
  uno.cerrar()
  assert.equal(uno.vigente(), false)
  assert.equal(otraPestana.vigente(), false)
  assert.equal(local.getItem(uno.clave), null)
  otraPestana.setItem(uno.clave, 'refresh-obsoleto')
  assert.equal(local.getItem(uno.clave), null)
  uno.habilitar(); uno.setItem(uno.clave, 'sesion-nueva')
  assert.equal(uno.vigente(), true)
  assert.equal(otraPestana.vigente(), false)
  otraPestana.setItem(uno.clave, 'refresh-obsoleto-2')
  assert.equal(local.getItem(uno.clave), 'sesion-nueva')
  assert.equal(otroProyecto.getItem(otroProyecto.clave), 'otro-proyecto')
})

test('cierre offline usa APIs públicas, retira sesión antes de signOut y no espera revocación remota', async () => {
  const local = storage(), temporal = storage(), eventos = [], observadores = [], llamadas = []
  let opciones
  const cliente = { auth: {
    onAuthStateChange: cb => { observadores.push(cb); return { data: { subscription: { unsubscribe() {} } } } },
    stopAutoRefresh: async () => llamadas.push('detener'), startAutoRefresh: async () => llamadas.push('reanudar'),
    signOut: async ({ scope }) => {
      assert.equal(scope, 'local'); assert.equal(opciones.auth.storage.getItem(opciones.auth.storageKey), null)
      llamadas.push('cerrar'); observadores.forEach(cb => cb('SIGNED_OUT', null)); return { error: null }
    },
    admin: { signOut: async (token, scope) => { assert.equal(token, 'ficticio'); assert.equal(scope, 'local'); llamadas.push('revocar'); throw new Error('Offline simulado') } },
  } }
  const modulo = cargar('src/nube/cliente.ts', {
    window: { localStorage: local, sessionStorage: temporal, dispatchEvent: e => eventos.push(e.type) },
    '@supabase/supabase-js': { createClient: (_url, _clave, op) => { opciones = op; return cliente } },
  })
  opciones.auth.storage.setItem(opciones.auth.storageKey, '{"access_token":"ficticio"}')
  observadores.forEach(cb => cb('PASSWORD_RECOVERY', { user: { id: A } }))
  assert.equal(modulo.usuarioRecuperacion(), A)
  await modulo.cerrarSesionLocal()
  assert.equal(local.getItem(opciones.auth.storageKey), null)
  assert.equal(modulo.usuarioRecuperacion(), null)
  assert.deepEqual(eventos, [modulo.EVENTO_CIERRE_LOCAL])
  assert.deepEqual(llamadas, ['detener', 'cerrar', 'revocar'])
  await modulo.prepararNuevoAcceso()
  opciones.auth.storage.setItem(opciones.auth.storageKey, 'nueva')
  assert.equal(local.getItem(opciones.auth.storageKey), 'nueva')
})

/** Importa TS compilado como ESM real: conserva los live bindings de export let db. */
function contextoESM() {
  const temporal = fs.mkdtempSync(path.join(raiz, '.test-auth-esm-'))
  fs.writeFileSync(path.join(temporal, 'package.json'), '{"type":"module"}')
  const cache = new Map()
  function compilar(archivo) {
    let fuente = path.resolve(archivo)
    if (!path.extname(fuente)) fuente = fs.existsSync(fuente + '.ts') ? fuente + '.ts' : path.join(fuente, 'index.ts')
    if (cache.has(fuente)) return cache.get(fuente)
    const destino = path.join(temporal, path.relative(raiz, fuente).replace(/\.tsx?$/, '.js'))
    cache.set(fuente, destino)
    let codigo = ts.transpileModule(fs.readFileSync(fuente, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText
    codigo = codigo.replace(/(from\s*|import\(\s*)(['"])(\.[^'"]+)\2/g, (_m, antes, comilla, nombre) => {
      const dependencia = compilar(path.resolve(path.dirname(fuente), nombre))
      let relativa = path.relative(path.dirname(destino), dependencia).split(path.sep).join('/')
      if (!relativa.startsWith('.')) relativa = './' + relativa
      return antes + comilla + relativa + comilla
    })
    fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.writeFileSync(destino, codigo)
    return destino
  }
  return {
    importar: archivo => import(pathToFileURL(compilar(path.join(raiz, archivo))).href),
    limpiar() {
      const resuelta = path.resolve(temporal)
      assert.ok(resuelta.startsWith(raiz + path.sep) && path.basename(resuelta).startsWith('.test-auth-esm-'))
      fs.rmSync(resuelta, { recursive: true, force: true })
    },
  }
}

test('ESM real: no importa datos anónimos, no cambia a B y cancela JSON tras cerrar A', async () => {
  const contexto = contextoESM(), abiertas = []
  try {
    const datos = await contexto.importar('src/datos/db.ts')
    const anonima = datos.db; abiertas.push(anonima)
    assert.equal(anonima.isOpen(), false)
    await datos.preparar(anonima)
    await anonima.cuentas.update(1, { nombre: 'Anónima intocable', saldoInicial: 789 })
    const respaldoAnonimo = JSON.parse(await datos.exportar(anonima))
    const baseA = datos.configurarBaseUsuario(A, URL_A); abiertas.push(baseA)
    assert.equal(datos.db, baseA, 'Import ESM mantiene binding vivo')
    await datos.preparar(baseA)
    assert.equal((await baseA.cuentas.get(1)).saldoInicial, 0)
    assert.notEqual((await baseA.cuentas.get(1)).nombre, 'Anónima intocable')
    assert.throws(() => datos.configurarBaseUsuario(B, URL_A), /Recargá/)
    assert.throws(() => datos.configurarBaseUsuario(A, URL_B), /Recargá/)
    assert.equal(datos.db, baseA)
    const baseB = new datos.SkywardDB(nombreBaseUsuario(B, URL_A)); abiertas.push(baseB)
    await datos.preparar(baseB); await baseB.cuentas.update(1, { saldoInicial: 456 })
    let resolver
    const pendiente = datos.importarArchivoEnBase({ text: () => new Promise(r => { resolver = r }) }, baseA)
    datos.cerrarBaseUsuario()
    resolver(JSON.stringify(respaldoAnonimo))
    await assert.rejects(pendiente, /cuenta cambió/)
    assert.equal((await baseB.cuentas.get(1)).saldoInicial, 456)
    await anonima.open()
    const despues = JSON.parse(await datos.exportar(anonima)); delete despues.exportado; delete respaldoAnonimo.exportado
    assert.deepEqual(despues, respaldoAnonimo)
  } finally {
    for (const base of abiertas) await base.delete()
    contexto.limpiar()
  }
})

function montarAuth() {
  const estados = [], efectos = [], eventosVentana = new Map()
  let cursor = 0, cambiado = false, arbol, eventoAuth, resolverInicial, recovery = null, habilitada = true, recargas = 0
  const hooks = {
    useState(inicial) {
      const i = cursor++; if (!(i in estados)) estados[i] = typeof inicial === 'function' ? inicial() : inicial
      return [estados[i], valor => { const nuevo = typeof valor === 'function' ? valor(estados[i]) : valor; if (!Object.is(nuevo, estados[i])) { estados[i] = nuevo; cambiado = true } }]
    },
    useRef(inicial) { const i = cursor++; return estados[i] ??= { current: inicial } },
    useEffect(fn, deps) { const i = cursor++, previo = estados[i]; if (!previo || deps.some((v, j) => !Object.is(v, previo.deps[j]))) efectos.push(() => { previo?.limpiar?.(); estados[i] = { deps, limpiar: fn() } }) },
  }
  const PantallaAcceso = () => null
  const cliente = { auth: {
    onAuthStateChange: cb => { eventoAuth = cb; return { data: { subscription: { unsubscribe() {} } } } },
    getSession: () => new Promise(r => { resolverInicial = r }),
  } }
  const { Autenticacion } = cargar('src/nube/Autenticacion.tsx', {
    react: hooks, '../App': { default: () => null }, '../propuestas/AmbienteDemo': { AmbienteDemo: () => null },
    '../acceso/PantallaAcceso': { PantallaAcceso },
    '../datos/db': { cerrarBaseUsuario() {}, configurarBaseUsuario() { throw new Error('La cuenta hija no se monta en esta prueba') } },
    './cliente': { clienteNube: cliente, EVENTO_CIERRE_LOCAL: 'cierre', prepararNuevoAcceso: async () => {},
      terminarRecuperacion: () => { recovery = null }, usuarioRecuperacion: () => recovery, sesionLocalHabilitada: () => habilitada },
    './servicioAcceso': { enviarAcceso: async () => ({}) }, './SesionNube': { SesionNube: {} }, './sincronizacion': {},
    window: { location: { href: 'https://app.example.test/?recuperar=1', reload: () => recargas++ }, history: { replaceState() {} },
      addEventListener: (nombre, fn) => eventosVentana.set(nombre, fn), removeEventListener: nombre => eventosVentana.delete(nombre) },
  })
  function render() {
    for (let n = 0; n < 10; n++) { cursor = 0; cambiado = false; arbol = Autenticacion(); while (efectos.length) efectos.shift()(); if (!cambiado) return }
    throw new Error('Render infinito')
  }
  render()
  return {
    render, arbol: () => arbol, login: () => arbol.type === PantallaAcceso, recargas: () => recargas,
    async inicial(sesion, error = null) { resolverInicial({ data: { session: sesion }, error }); await Promise.resolve(); await Promise.resolve(); render() },
    evento(tipo, id) { if (tipo === 'PASSWORD_RECOVERY') recovery = id; eventoAuth(tipo, id ? { user: { id } } : null); render() },
    cerrar() { habilitada = false; eventosVentana.get('cierre')(); render() },
    recovery: () => recovery,
  }
}

test('Auth real ignora getSession tardío después de recibir una cuenta nueva', async () => {
  const vista = montarAuth()
  vista.evento('SIGNED_IN', B)
  await vista.inicial({ user: { id: A } })
  assert.equal(vista.arbol().props.sesion.user.id, B)
  assert.equal(vista.recargas(), 0)
})

test('Auth se recupera del error inicial y exige recargar después de A → logout → B', async () => {
  const vista = montarAuth()
  await vista.inicial(null, new Error('Fallo inicial'))
  assert.equal(vista.arbol().type, 'main')
  vista.evento('SIGNED_IN', A)
  assert.equal(vista.arbol().props.sesion.user.id, A)
  vista.evento('SIGNED_OUT', null); assert.equal(vista.login(), true)
  vista.evento('SIGNED_IN', B)
  assert.equal(vista.recargas(), 1)
  assert.equal(vista.arbol().props.role, 'status')
})

test('query recuperar no fuerza actualización; sólo evento verificado, y terminar limpia el estado', async () => {
  const vista = montarAuth()
  await vista.inicial({ user: { id: A } })
  assert.equal(vista.login(), false, 'Un parámetro de URL no acredita recuperación')
  vista.evento('PASSWORD_RECOVERY', A)
  assert.equal(vista.arbol().props.recuperando, true)
  await vista.arbol().props.onSubmit({ modo: 'actualizar', identidad: '', usuario: '', clave: 'larga-y-ficticia', idioma: 'es' })
  vista.render()
  assert.equal(vista.recovery(), null)
  assert.equal(vista.login(), false)
})

test('un refresh tardío no reabre una cuenta cuya generación local ya se cerró', () => {
  const vista = montarAuth()
  vista.evento('SIGNED_IN', A); vista.cerrar()
  vista.evento('TOKEN_REFRESHED', A)
  assert.equal(vista.login(), true)
  assert.equal(vista.recargas(), 0)
})

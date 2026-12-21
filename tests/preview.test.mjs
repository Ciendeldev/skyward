/** Toda IndexedDB de este archivo vive en memoria. No abre ni modifica perfiles de navegador. */
import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test, after } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const Dexie = require('dexie').default

function nuevoContexto() {
  const cache = new Map()
  function cargar(archivo) {
    let ruta = path.resolve(raiz, archivo)
    if (!path.extname(ruta)) ruta += fs.existsSync(`${ruta}.ts`) ? '.ts' : '.tsx'
    if (cache.has(ruta)) return cache.get(ruta).exports
    const modulo = { exports: {} }
    cache.set(ruta, modulo)
    const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText
    const resolver = (nombre) => nombre.startsWith('.')
      ? cargar(path.resolve(path.dirname(ruta), nombre === '../i18n' ? '../i18n/index' : nombre)) : require(nombre)
    new Function('require', 'module', 'exports', codigo)(resolver, modulo, modulo.exports)
    return modulo.exports
  }
  return cargar
}

const sinVentana = nuevoContexto()('src/preview/entorno.ts')
const nombreSinVentana = sinVentana.nombreBase()
test('el nombre de la base requiere una ruta explícita y nunca acepta nombres arbitrarios', () => {
  assert.equal(nombreSinVentana, 'skyward')
  assert.equal(sinVentana.nombreBase(''), 'skyward')
  assert.equal(sinVentana.nombreBase('?demo=skyward'), 'skyward')
  assert.equal(sinVentana.nombreBase('?demo=otro'), 'skyward')
  assert.equal(sinVentana.nombreBase('?vista=preview'), 'skyward-preview-v1')
  assert.equal(sinVentana.nombreBase('?demo=skyward-preview-v1&marco=1'), 'skyward-preview-v1')
  assert.deepEqual(sinVentana.opcionesPreview('?demo=skyward-preview-v1&marco=1'), { panel: false, demo: true, marco: true })
})

globalThis.window = { location: { search: '?demo=skyward-preview-v1' } }
const cargar = nuevoContexto()
const { db, exportar } = cargar('src/datos/db.ts')
const { prepararDemo, restablecerDemo } = cargar('src/preview/datosDemo.ts')
const { validarRespaldo } = cargar('src/datos/respaldo.ts')
const personal = new Dexie('skyward')
personal.version(1).stores({ datoPersonal: 'id' })
let segundaDB
after(async () => {
  segundaDB?.close()
  await db.delete()
  await personal.delete()
  delete globalThis.window
})

test('la demo se inicializa una sola vez, se comparte y se restablece sin tocar la base personal', async (suite) => {
  await personal.table('datoPersonal').put({ id: 1, texto: 'Nunca modificar', saldo: 12345 })
  const esperadoPersonal = await personal.table('datoPersonal').toArray()
  let conteos
  const contar = async () => Object.fromEntries(await Promise.all(db.tables.map(async (tabla) => [tabla.name, await tabla.count()])))

  await suite.test('abre sólo skyward-preview-v1 y soporta inicializadores concurrentes', async () => {
    const contextoDos = nuevoContexto()
    segundaDB = contextoDos('src/datos/db.ts').db
    const demoDos = contextoDos('src/preview/datosDemo.ts')
    await Promise.all([prepararDemo(), prepararDemo(), demoDos.prepararDemo()])
    assert.equal(db.name, 'skyward-preview-v1')
    assert.equal(segundaDB.name, db.name)
    conteos = await contar()
    assert.equal(conteos.movimientos, 43)
    assert.equal(conteos.ajustes, 1)
    assert.equal((await db.ajustes.get(1))._previewVersion, 1)
    assert.equal((await db.ajustes.get(1)).miNombre, 'Alex')
    assert.ok(conteos.cuentas >= 4)
    assert.ok(conteos.grupos > 0)
    assert.ok(conteos.metas > 0)
    validarRespaldo(await exportar())
  })

  await suite.test('volver a preparar conserva las ediciones del ejemplo sin duplicar movimientos', async () => {
    await db.metas.update((await db.metas.toArray())[0].id, { nombre: 'Mi prueba' })
    await prepararDemo()
    assert.deepEqual(await contar(), conteos)
    assert.equal((await db.metas.toArray())[0].nombre, 'Mi prueba')
    validarRespaldo(await exportar())
  })

  await suite.test('restablecer recrea ajustes id=1 y datos coherentes después de avanzar autoincrementales', async () => {
    const ultimoId = (await db.movimientos.orderBy('id').last()).id
    await db.movimientos.add({ ...(await db.movimientos.toArray())[0], id: undefined, nota: 'Movimiento de prueba' })
    await db.ajustes.update(1, { idioma: 'ja', tema: 'oscuro', animaciones: false })
    await restablecerDemo()
    assert.deepEqual(await contar(), conteos)
    const ajustes = await db.ajustes.get(1)
    assert.equal(ajustes.idioma, 'es')
    assert.equal(ajustes.tema, 'auto')
    assert.equal(ajustes.animaciones, true)
    assert.equal(ajustes._previewVersion, 1)
    assert.ok((await db.movimientos.orderBy('id').first()).id > ultimoId)
    assert.equal((await db.movimientos.toArray()).some((m) => m.nota === 'Movimiento de prueba'), false)
    validarRespaldo(await exportar())
  })

  await suite.test('skyward permanece idéntica y separada tras inicializar, editar y restablecer', async () => {
    assert.deepEqual(await personal.table('datoPersonal').toArray(), esperadoPersonal)
    assert.deepEqual(personal.tables.map((tabla) => tabla.name), ['datoPersonal'])
  })

  await suite.test('el inicializador rechaza la ruta personal antes de abrir o limpiar esa base', async () => {
    window.location.search = ''
    const contextoPersonal = nuevoContexto()
    const dbPersonal = contextoPersonal('src/datos/db.ts').db
    const demoPersonal = contextoPersonal('src/preview/datosDemo.ts')
    assert.equal(dbPersonal.name, 'skyward')
    await assert.rejects(demoPersonal.prepararDemo(), /base de ejemplo aislada/)
    await assert.rejects(demoPersonal.restablecerDemo(), /base de ejemplo aislada/)
    assert.equal(dbPersonal.isOpen(), false)
    assert.deepEqual(await personal.table('datoPersonal').toArray(), esperadoPersonal)
    dbPersonal.close()
    window.location.search = '?demo=skyward-preview-v1'
  })
})

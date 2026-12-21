/** IndexedDB is entirely in memory. This file never opens a browser or personal database. */
import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()
function cargar(archivo) {
  let ruta = path.resolve(root, archivo)
  if (!path.extname(ruta)) ruta += fs.existsSync(`${ruta}.ts`) ? '.ts' : '.tsx'
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }
  cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const resolver = nombre => nombre.startsWith('.')
    ? cargar(path.resolve(path.dirname(ruta), nombre === '../i18n' ? '../i18n/index' : nombre)) : require(nombre)
  new Function('require', 'module', 'exports', codigo)(resolver, modulo, modulo.exports)
  return modulo.exports
}
const Dexie = require('dexie').default
const { instalarCatalogoCategorias } = cargar('src/datos/catalogoCategorias.ts')
const { CATEGORIAS_PROPUESTAS } = cargar('src/catalogos/proveedores.ts')
const totalHijas = CATEGORIAS_PROPUESTAS.reduce((n, c) => n + c.subcategorias.length, 0)
const abiertas = []
function base(nombre) {
  const db = new Dexie(`qa-catalogo-${nombre}`)
  db.version(1).stores({ categorias: '++id,tipo,padreId,orden', movimientos: '++id,categoriaId', rituales: '++id,categoriaId' })
  abiertas.push(db)
  return db
}
const fabrica = (extra = {}) => ({ nombre: 'Comida y súper', mote: 'Provisiones', tipo: 'gasto', icono: 'coin', limite: 1200000, orden: 1, ...extra })
after(async () => { for (const db of abiertas) await db.delete() })

test('base nueva: exactamente 33 padres, todas las hijas, claves únicas y referencias correctas', async () => {
  const db = base('nueva')
  const resultado = await instalarCatalogoCategorias(db.table('categorias'))
  const filas = await db.table('categorias').toArray()
  assert.equal(resultado.padresAgregados, 33)
  assert.equal(resultado.subcategoriasAgregadas, totalHijas)
  assert.equal(resultado.vinculadas, 0)
  assert.equal(filas.filter(c => c.padreId === undefined).length, 33)
  assert.equal(new Set(filas.map(c => c.catalogoId)).size, 33 + totalHijas)
  for (const propuesta of CATEGORIAS_PROPUESTAS) {
    const padre = filas.find(c => c.catalogoId === propuesta.id)
    assert.equal(padre.nombre, propuesta.nombre)
    assert.equal(padre.tipo, propuesta.tipo)
    assert.equal(padre.icono, `catalogo:${propuesta.id}`)
    assert.equal(padre.limite, 0)
    for (const sub of propuesta.subcategorias) {
      const hija = filas.find(c => c.catalogoId === sub.id)
      assert.equal(hija.nombre, sub.nombre)
      assert.equal(hija.padreId, padre.id)
      assert.equal(hija.tipo, padre.tipo)
      assert.equal(hija.icono, padre.icono)
    }
  }
})

test('repetir conserva byte por byte filas, y una categoría renombrada se reconoce por su clave estable', async () => {
  const db = base('idempotente'), tabla = db.table('categorias')
  await instalarCatalogoCategorias(tabla)
  const madre = (await tabla.toArray()).find(c => c.catalogoId === 'salud')
  await tabla.update(madre.id, { nombre: 'Mi salud', mote: 'Personal', limite: 712345, icono: 'custom', orden: 999, archivada: true })
  const antes = await tabla.toArray()
  assert.deepEqual(await instalarCatalogoCategorias(tabla), { padresAgregados: 0, subcategoriasAgregadas: 0, vinculadas: 0 })
  assert.deepEqual(await tabla.toArray(), antes)
})

test('coincidencias exactas legadas conservan IDs, nombres, padres, iconos, presupuesto e histórico', async () => {
  const db = base('legado'), tabla = db.table('categorias')
  const antiguas = [
    fabrica({ id: 40, icono: 'mi-icono', limite: 987654, orden: 12 }),
    fabrica({ id: 41, nombre: 'Supermercado', mote: 'Súper', padreId: 40, limite: 0, orden: 3 }),
    fabrica({ id: 42, nombre: 'Delivery', mote: 'Delivery', padreId: 40, limite: 0, orden: 4 }),
    fabrica({ id: 50, nombre: 'Alquiler y servicios', mote: 'Refugio', limite: 543210, archivada: true }),
    fabrica({ id: 51, nombre: 'Alquiler', mote: 'Alquiler', padreId: 50, limite: 0 }),
    fabrica({ id: 70, nombre: 'Mi comida', mote: 'Provisiones', limite: 100 }),
    fabrica({ id: 80, tipo: 'ingreso' }),
  ]
  await tabla.bulkAdd(antiguas)
  const movimiento = { id: 201, categoriaId: 41, monto: 12345, nota: 'No modificar' }
  const ritual = { id: 301, categoriaId: 42, monto: 8000, proxima: '2026-10-01' }
  await db.table('movimientos').add(movimiento)
  await db.table('rituales').add(ritual)
  const resultado = await instalarCatalogoCategorias(tabla)
  assert.equal(resultado.vinculadas, 4)
  const claves = new Map([[40, 'alimentacion'], [41, 'alimentacion-1'], [50, 'vivienda'], [51, 'vivienda-1']])
  for (const anterior of antiguas) {
    assert.deepEqual(await tabla.get(anterior.id), claves.has(anterior.id) ? { ...anterior, catalogoId: claves.get(anterior.id) } : anterior)
  }
  assert.deepEqual(await db.table('movimientos').toArray(), [movimiento])
  assert.deepEqual(await db.table('rituales').toArray(), [ritual])
  const deliveryNuevo = (await tabla.toArray()).find(c => c.catalogoId === 'restaurantes-3')
  assert.notEqual(deliveryNuevo.id, 42)
  assert.notEqual(deliveryNuevo.padreId, 40)
})

test('no vincula por mote aislado, por parecido, por otro tipo ni por una hija de otro padre', async () => {
  const db = base('sin-adivinar'), tabla = db.table('categorias')
  const antiguas = [
    fabrica({ id: 1, nombre: 'Supermercado y alimentos', mote: 'Personal' }),
    fabrica({ id: 2, nombre: 'supermercado y alimentos', mote: 'Provisiones' }),
    fabrica({ id: 3, nombre: 'Supermercado y alimentos', tipo: 'ingreso' }),
    fabrica({ id: 4, nombre: 'Alquiler', mote: 'Alquiler', padreId: 1 }),
  ]
  await tabla.bulkAdd(antiguas)
  await instalarCatalogoCategorias(tabla)
  for (const anterior of antiguas) assert.deepEqual(await tabla.get(anterior.id), anterior)
  assert.notEqual((await tabla.toArray()).find(c => c.catalogoId === 'vivienda-1').id, 4)
})

test('dos candidatos idénticos no se fusionan ni eligen arbitrariamente', async () => {
  const db = base('ambiguas'), tabla = db.table('categorias')
  await tabla.bulkAdd([fabrica({ id: 10 }), fabrica({ id: 11 })])
  await instalarCatalogoCategorias(tabla)
  assert.equal((await tabla.get(10)).catalogoId, undefined)
  assert.equal((await tabla.get(11)).catalogoId, undefined)
  const asignada = (await tabla.toArray()).find(c => c.catalogoId === 'alimentacion')
  assert.ok(asignada.id > 11)
  const antes = await tabla.toArray()
  await instalarCatalogoCategorias(tabla)
  assert.deepEqual(await tabla.toArray(), antes)
})

test('dos pestañas concurrentes no duplican categorías ni subcategorías', async () => {
  const a = base('concurrentes'), b = base('concurrentes')
  await Promise.all([a.open(), b.open()])
  const resultados = await Promise.all([
    instalarCatalogoCategorias(a.table('categorias')),
    instalarCatalogoCategorias(b.table('categorias')),
    instalarCatalogoCategorias(a.table('categorias')),
  ])
  const filas = await a.table('categorias').toArray()
  assert.equal(filas.length, 33 + totalHijas)
  assert.equal(new Set(filas.map(c => c.catalogoId)).size, filas.length)
  assert.equal(resultados.reduce((n, r) => n + r.padresAgregados, 0), 33)
  b.close()
})

test('un fallo de escritura revierte también las vinculaciones y altas previas', async () => {
  const db = base('rollback'), tabla = db.table('categorias')
  await tabla.add(fabrica({ id: 101 }))
  const antes = await tabla.toArray()
  const fallar = (_id, c) => { if (c.catalogoId === 'software') throw new Error('QA escritura interrumpida') }
  tabla.hook('creating', fallar)
  try { await assert.rejects(instalarCatalogoCategorias(tabla), /QA escritura interrumpida/) }
  finally { tabla.hook('creating').unsubscribe(fallar) }
  assert.deepEqual(await tabla.toArray(), antes)
})

test('una clave preexistente incompatible aborta sin tocar filas', async () => {
  const db = base('clave-incompatible'), tabla = db.table('categorias')
  await tabla.add(fabrica({ id: 10, catalogoId: 'salud', tipo: 'ingreso' }))
  const antes = await tabla.toArray()
  await assert.rejects(instalarCatalogoCategorias(tabla), /vínculos incompatibles/)
  assert.deepEqual(await tabla.toArray(), antes)
})

test('preparar integra el catálogo y respaldos conservan/verifican las nuevas opciones', async () => {
  const { db, preparar, exportar, importar } = cargar('src/datos/db.ts')
  const { validarRespaldo } = cargar('src/datos/respaldo.ts')
  abiertas.push(db)
  await Promise.all([preparar(), preparar(), preparar()])
  assert.equal(await db.ajustes.count(), 1)
  assert.equal(await db.cuentas.count(), 3)
  assert.equal((await db.categorias.toArray()).filter(c => c.padreId === undefined).length, 33)
  const cuenta = await db.cuentas.toCollection().first()
  await db.cuentas.update(cuenta.id, { proveedorId: 'ueno', instrumento: 'debito' })
  const json = await exportar(), valido = validarRespaldo(json)
  assert.equal(valido.cuentas.find(c => c.id === cuenta.id).instrumento, 'debito')
  assert.equal(valido.cuentas.find(c => c.id === cuenta.id).proveedorId, 'ueno')
  assert.ok(valido.categorias.every(c => typeof c.catalogoId === 'string'))
  await importar(json)
  assert.equal((await db.cuentas.get(cuenta.id)).instrumento, 'debito')
  const antes = await db.categorias.toArray()
  await preparar()
  assert.deepEqual(await db.categorias.toArray(), antes)
  for (const [tabla, campo, valor] of [['cuentas', 'instrumento', 'prestamo'], ['cuentas', 'proveedorId', 17], ['categorias', 'catalogoId', null]]) {
    const mala = JSON.parse(json)
    mala[tabla][0][campo] = valor
    assert.throws(() => validarRespaldo(JSON.stringify(mala)), /copia no es válida/)
  }
  const anterior = JSON.parse(json)
  for (const c of anterior.cuentas) { delete c.proveedorId; delete c.instrumento }
  for (const c of anterior.categorias) delete c.catalogoId
  assert.doesNotThrow(() => validarRespaldo(JSON.stringify(anterior)))
})

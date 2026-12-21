/** CSV de producción, con una base exclusiva en fake-indexeddb. No carga db.ts. */
import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { after, beforeEach, test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const Dexie = require('dexie').default
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const base = new Dexie(`skyward-csv-metodos-test-${process.pid}`)
base.version(1).stores({ categorias: '++id', movimientos: '++id', ajustes: 'id' })
const cache = new Map()
let lecturasDbPersonal = 0

function cargar(archivo) {
  let ruta = path.resolve(raiz, archivo)
  if (!path.extname(ruta)) ruta = fs.existsSync(`${ruta}.ts`) ? `${ruta}.ts`
    : fs.existsSync(`${ruta}.tsx`) ? `${ruta}.tsx` : path.join(ruta, 'index.ts')
  if (ruta === path.join(raiz, 'src/datos/db.ts')) return { db: base }
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }
  cache.set(ruta, modulo)
  if (path.basename(ruta) === 'db.ts') lecturasDbPersonal++
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const resolver = (nombre) => nombre.startsWith('.')
    ? cargar(path.resolve(path.dirname(ruta), nombre)) : require(nombre)
  new Function('require', 'module', 'exports', codigo)(resolver, modulo, modulo.exports)
  return modulo.exports
}

const { movimientosACsv, leerCsv, adivinarColumnas, prepararImportacion, guardarImportacion } = cargar('src/datos/csv.ts')
const cuentas = [
  { id: 4, nombre: 'Cuenta de prueba PYG', moneda: 'PYG', saldoInicial: 900_000, icono: 'coin', orden: 1, tipo: 'banco', enTotal: true, archivada: false },
  { id: 9, nombre: 'Cuenta de prueba USD', moneda: 'USD', saldoInicial: 50_000, icono: 'coin', orden: 2, tipo: 'banco', enTotal: true, archivada: false },
]
const categorias = [
  { id: 3, nombre: 'Otros gastos', mote: 'Otros', icono: 'sparkle', tipo: 'gasto', limite: 0, orden: 1 },
  { id: 7, nombre: 'Ingresos', mote: 'Hallazgos', icono: 'sparkle', tipo: 'ingreso', limite: 0, orden: 2 },
]
const metodos = ['efectivo', 'qr', 'credito', 'debito', 'giro', 'otro']
const cabecera = ['fecha', 'tipo', 'monto', 'nota', 'categoria', 'metodo_pago', 'metodo_pago_detalle']
const fila = (metodo = '', detalle = '', tipo = 'gasto') => ['2026-09-19', tipo, '12.500', 'Prueba aislada', 'Otros gastos', metodo, detalle]
const importar = (filas, cuenta = cuentas[0], columnas = cabecera) => prepararImportacion(filas, adivinarColumnas(columnas), cuenta)

beforeEach(async () => {
  await base.transaction('rw', base.categorias, base.movimientos, base.ajustes, async () => {
    await base.categorias.clear()
    await base.movimientos.clear()
    await base.ajustes.clear()
    await base.categorias.bulkAdd(categorias)
    await base.ajustes.put({ id: 1, cotizaciones: { USD: 7600 } })
  })
})
after(async () => { await base.delete() })

test('CSV conserva los seis métodos, sus importes y la cuenta elegida en ida y vuelta PYG/USD', async () => {
  for (const cuenta of cuentas) {
    const originales = metodos.map((metodoPago, i) => ({
      tipo: 'gasto', monto: cuenta.moneda === 'PYG' ? 45_000 + i : 1_234 + i,
      moneda: cuenta.moneda, cotizacion: cuenta.moneda === 'PYG' ? 1 : 7600,
      cuentaId: cuenta.id, categoriaId: 3, fecha: '2026-09-19', creado: 1,
      nota: `Método ${metodoPago}; "comprobante"`, metodoPago,
      ...(metodoPago === 'otro' ? { metodoPagoDetalle: 'Cupón; "tienda"\n日本語' } : {}),
    }))
    const leidas = leerCsv(movimientosACsv(originales, cuentas, categorias))
    const mapeo = adivinarColumnas(leidas[0])
    assert.equal(leidas[0][mapeo.metodoPago], 'metodo_pago')
    assert.equal(leidas[0][mapeo.metodoPagoDetalle], 'metodo_pago_detalle')
    const preparado = await prepararImportacion(leidas.slice(1), mapeo, cuenta)
    assert.equal(preparado.descartadas, 0)
    assert.equal(preparado.descartadasMetodoPago, 0)
    assert.equal(preparado.movimientos.length, originales.length)
    for (const [i, movimiento] of preparado.movimientos.entries()) {
      for (const campo of ['tipo', 'monto', 'moneda', 'cotizacion', 'cuentaId', 'categoriaId', 'fecha', 'nota', 'metodoPago', 'metodoPagoDetalle']) {
        assert.equal(movimiento[campo], originales[i][campo], `${cuenta.moneda}/${metodos[i]}/${campo}`)
      }
    }
    const cantidadAntes = await base.movimientos.count()
    assert.equal(await guardarImportacion(preparado), originales.length)
    const guardados = (await base.movimientos.toArray()).slice(cantidadAntes)
    assert.deepEqual(guardados.map(({ id: _, ...m }) => m), preparado.movimientos)
  }
  assert.equal(lecturasDbPersonal, 0)
})

test('CSV anterior y celdas nuevas vacías siguen válidos sin inventar un método', async () => {
  const antiguo = await importar([['19/09/2026', 'gasto', '25.000', 'Sin datos nuevos']], cuentas[0], cabecera.slice(0, 4))
  const vacio = await importar([fila('', ''), fila('  ', '  '), fila('', '', 'ingreso')])
  for (const preparado of [antiguo, vacio]) {
    assert.equal(preparado.descartadas, 0)
    for (const movimiento of preparado.movimientos) {
      assert.equal(Object.hasOwn(movimiento, 'metodoPago'), false)
      assert.equal(Object.hasOwn(movimiento, 'metodoPagoDetalle'), false)
    }
  }
  assert.equal(antiguo.movimientos[0].monto, 25_000)
  assert.equal(vacio.movimientos[2].tipo, 'ingreso')
})

test('Otro recorta espacios y acepta los límites de 1 y 80 caracteres', async () => {
  const preparado = await importar([fila('otro', '  x  '), fila(' otro ', `  ${'á'.repeat(80)}  `)])
  assert.equal(preparado.descartadas, 0)
  assert.deepEqual(preparado.movimientos.map(m => m.metodoPagoDetalle), ['x', 'á'.repeat(80)])
  assert.ok(preparado.movimientos.every(m => m.metodoPago === 'otro'))
})

test('los métodos desconocidos y los detalles incoherentes descartan la fila completa', async () => {
  const invalidas = [
    fila('tarjeta'), fila('bitcoin'), fila('constructor'), fila('Crédito'),
    fila('otro'), fila('otro', '  '), fila('otro', 'x'.repeat(81)),
    fila('', 'Detalle sin método'), ...metodos.filter(m => m !== 'otro').map(m => fila(m, 'No corresponde')),
  ]
  const preparado = await importar([...invalidas, fila('qr')])
  assert.equal(preparado.descartadas, invalidas.length)
  assert.equal(preparado.descartadasMetodoPago, invalidas.length)
  assert.deepEqual(preparado.movimientos.map(m => m.metodoPago), ['qr'])
  assert.equal(await base.movimientos.count(), 0, 'la vista previa no escribe')
  assert.equal(await guardarImportacion(preparado), 1)
  assert.equal((await base.movimientos.toArray())[0].metodoPago, 'qr')
})

test('un método no puede convertir ingresos o transferencias en gastos', async () => {
  const preparado = await importar([
    fila('qr', '', 'ingreso'), fila('otro', 'Cupón', 'income'),
    fila('giro', '', 'transferencia'), fila('debito', '', 'transfer'),
    fila('efectivo', '', 'traspaso'), fila('credito'),
  ])
  assert.equal(preparado.descartadasMetodoPago, 5)
  assert.equal(preparado.movimientos.length, 1)
  assert.equal(preparado.movimientos[0].metodoPago, 'credito')
  assert.equal(preparado.movimientos[0].tipo, 'gasto')
  assert.equal(preparado.movimientos[0].monto, 12_500)
  assert.equal(preparado.movimientos[0].cuentaId, cuentas[0].id)
})

test('la validación también respeta el tipo inferido por signo o por columnas bancarias', async () => {
  const porSigno = await prepararImportacion([
    ['2026-09-19', '-100', 'qr'], ['2026-09-19', '200', 'efectivo'],
  ], adivinarColumnas(['fecha', 'monto', 'metodo_pago']), cuentas[0])
  assert.equal(porSigno.descartadasMetodoPago, 1)
  assert.equal(porSigno.movimientos[0].monto, 100)
  assert.equal(porSigno.movimientos[0].metodoPago, 'qr')

  const porColumnas = await prepararImportacion([
    ['2026-09-19', '150', '', 'debito'], ['2026-09-19', '', '300', 'credito'],
  ], adivinarColumnas(['fecha', 'debito', 'credito', 'metodo_pago']), cuentas[0])
  assert.equal(porColumnas.descartadasMetodoPago, 1)
  assert.equal(porColumnas.movimientos[0].monto, 150)
  assert.equal(porColumnas.movimientos[0].metodoPago, 'debito')
})

test('los espacios alrededor de un ingreso explícito no habilitan métodos de gasto', async () => {
  const preparado = await importar([
    fila('qr', '', ' ingreso '), fila('otro', 'Cupón', ' INCOME '),
    fila('giro', '', ' crédito '), fila('debito', '', ' transferencia '), fila('qr', '', ' gasto '),
  ])
  assert.equal(preparado.descartadas, 4)
  assert.equal(preparado.descartadasMetodoPago, 4)
  assert.equal(preparado.movimientos.length, 1)
  assert.equal(preparado.movimientos[0].tipo, 'gasto')
  assert.equal(preparado.movimientos[0].metodoPago, 'qr')
})

test('una fila descartada no propone categorías nuevas y el contador distingue fecha/monto', async () => {
  const invalida = fila('otro', '')
  invalida[4] = 'Esta categoría no debe crearse'
  const sinMonto = fila('qr')
  sinMonto[2] = ''
  const preparado = await importar([invalida, sinMonto, fila('efectivo')])
  assert.equal(preparado.descartadas, 2)
  assert.equal(preparado.descartadasMetodoPago, 1)
  assert.deepEqual(preparado.categoriasNuevas, [])
  assert.equal(preparado.movimientos.length, 1)
})

test('el mapeo manual permite encabezados propios sin confundir crédito bancario con método crédito', async () => {
  const preparado = await prepararImportacion([
    ['giro', '2026-09-19', '12,34'],
  ], { metodoPago: 0, fecha: 1, monto: 2 }, cuentas[1])
  assert.equal(preparado.movimientos[0].metodoPago, 'giro')
  assert.equal(preparado.movimientos[0].monto, 1234)
  assert.equal(preparado.movimientos[0].cuentaId, cuentas[1].id)
  const mapa = adivinarColumnas([' Crédito ', ' MÉTODO DE PAGO ', ' Detalle del método de pago '])
  assert.deepEqual(mapa, { credito: 0, metodoPago: 1, metodoPagoDetalle: 2 })
})

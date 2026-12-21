/** All IndexedDB writes are to disposable fake-indexeddb databases, never a browser profile. */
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
const { ajustarSaldoSeguro, borrarCuentaSegura, crearBasePagoTarjeta, cuentaTieneRegistros, guardarCuentaSegura,
  CuentaConRegistrosError, MonedaConRegistrosError, MonedaCuentaDesactualizadaError, SaldoInicialConRegistrosError } = cargar('src/datos/cuentasSeguras.ts')
const { calcularSaldos, resumir } = cargar('src/datos/consultas.ts')
const { validarRespaldo, TABLAS_RESPALDO } = cargar('src/datos/respaldo.ts')
const { deUnidad, interpretarMonto, aUnidad } = cargar('src/datos/moneda.ts')
const cuenta = (extra = {}) => ({ id: 1, nombre: 'Banco', moneda: 'PYG', saldoInicial: 1_000_000, icono: 'coin', orden: 1, tipo: 'banco', enTotal: true, archivada: false, ...extra })
const tarjeta = cuenta({ id: 2, nombre: 'Tarjeta USD', tipo: 'tarjeta', moneda: 'USD', saldoInicial: -10000 })
const vacio = { movs: [], deudas: [], abonos: [], grupos: [], gastosGrupo: [], pagosGrupo: [] }
const tasas = { PYG: 1, USD: 7600 }
const abiertas = []
function base(nombre) {
  const db = new Dexie(`qa-cuentas-seguras-${nombre}`)
  db.version(1).stores({ cuentas: '++id', movimientos: '++id,cuentaId,cuentaDestinoId', rituales: '++id', deudas: '++id', abonos: '++id', pagosGrupo: '++id', beneficios: '++id', grupos: '++id', gastosGrupo: '++id', ajustes: '++id' })
  const tablas = Object.fromEntries(['cuentas', 'movimientos', 'rituales', 'deudas', 'abonos', 'pagosGrupo', 'beneficios', 'grupos', 'gastosGrupo', 'ajustes'].map(n => [n, db.table(n)]))
  abiertas.push(db)
  return { db, tablas }
}
after(async () => { for (const db of abiertas) await db.delete() })

test('pagar USD100 desde guaraníes sale ₲760.000 y salda exactamente la tarjeta', () => {
  const origen = cuenta()
  const pago = crearBasePagoTarjeta(tarjeta, -10000, [origen, tarjeta], tasas)
  assert.equal(pago.monto, 760000)
  assert.equal(pago.moneda, 'PYG')
  assert.equal(pago.montoDestino, 10000)
  const saldos = calcularSaldos({ ...vacio, cuentas: [origen, tarjeta], movs: [{ ...pago, cotizacion: 1, fecha: '2026-09-19' }] }, tasas, '2026-09-19')
  assert.equal(saldos.porCuenta.get(1), 240000)
  assert.equal(saldos.porCuenta.get(2), 0)
})

test('pagar ₲100.001 desde USD preserva el destino exacto aunque la salida redondee a centavos', () => {
  const origen = cuenta({ moneda: 'USD', saldoInicial: 10000 })
  const destino = cuenta({ id: 2, tipo: 'tarjeta', saldoInicial: -100001 })
  const pago = crearBasePagoTarjeta(destino, -100001, [origen, destino], tasas)
  assert.equal(pago.monto, 1316)
  assert.equal(pago.montoDestino, 100001)
  const saldos = calcularSaldos({ ...vacio, cuentas: [origen, destino], movs: [{ ...pago, cotizacion: 7600, fecha: '2026-09-19' }] }, tasas, '2026-09-19')
  assert.equal(saldos.porCuenta.get(1), 8684)
  assert.equal(saldos.porCuenta.get(2), 0)
})

test('prefiere saldo de la misma moneda, aunque sea prepago, y excluye cuentas archivadas o de crédito', () => {
  const prepago = cuenta({ id: 3, tipo: 'billetera', instrumento: 'prepago', moneda: 'USD' })
  const archivada = cuenta({ id: 4, moneda: 'USD', archivada: true })
  const pago = crearBasePagoTarjeta(tarjeta, -10000, [cuenta(), archivada, tarjeta, prepago], {})
  assert.equal(pago.cuentaId, 3)
  assert.equal(pago.monto, 10000)
  assert.equal(pago.montoDestino, 10000)
  assert.equal(crearBasePagoTarjeta(tarjeta, -10000, [tarjeta, archivada], tasas), null)
})

test('sin cotización válida no inventa un monto de salida y conserva la deuda objetivo', () => {
  for (const cotizacion of [undefined, 0, -1, Infinity, NaN]) {
    const pago = crearBasePagoTarjeta(tarjeta, -10000, [cuenta()], { USD: cotizacion })
    assert.equal(pago.monto, undefined)
    assert.equal(pago.montoDestino, 10000)
  }
})

test('el efecto real del editor precarga montoDestino desde base o movimiento, incluso si las cuentas llegan después', () => {
  const fuente = fs.readFileSync(path.join(root, 'src/pantallas/EditorMovimiento.tsx'), 'utf8')
  const inicio = fuente.indexOf('  const montoDestinoInicial =')
  const fin = fuente.indexOf('\n\n  const entreMonedas', inicio)
  assert.ok(inicio >= 0 && fin > inicio)
  const codigo = ts.transpileModule(fuente.slice(inicio, fin), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  const efecto = new Function('inicial', 'cuentas', 'useEffect', 'setTextoDestino', 'deUnidad', codigo)
  for (const inicial of [{ cuentaDestinoId: 2, montoDestino: 10001 }, { id: 10, cuentaDestinoId: 2, montoDestino: 10001 }]) {
    let texto = ''
    const ejecutar = cuentas => efecto(inicial, cuentas, fn => fn(), valor => { texto = valor }, deUnidad)
    ejecutar([])
    assert.equal(texto, '')
    ejecutar([tarjeta])
    assert.equal(aUnidad(interpretarMonto(texto, 'es-PY'), 'USD'), 10001)
  }
})

test('cambiar la moneda sin registros está permitido y conserva los metadatos de proveedor', async () => {
  const { tablas } = base('sin-historial')
  const anterior = cuenta({ proveedorId: 'atlas-prepago-visa', instrumento: 'prepago' })
  await tablas.cuentas.add(anterior)
  assert.equal(await cuentaTieneRegistros(tablas, 1), false)
  await guardarCuentaSegura(tablas, { ...anterior, moneda: 'USD' }, 1)
  assert.deepEqual(await tablas.cuentas.get(1), { ...anterior, moneda: 'USD' })
})

test('transferencia recibida bloquea moneda y mantiene cuenta e historial byte por byte', async () => {
  const { tablas } = base('destino')
  const anterior = cuenta()
  const movimiento = { id: 7, tipo: 'transferencia', cuentaId: 9, cuentaDestinoId: 1, monto: 100000, montoDestino: 100000, moneda: 'PYG', fecha: '2026-09-19' }
  await tablas.cuentas.add(anterior)
  await tablas.movimientos.add(movimiento)
  assert.equal(await cuentaTieneRegistros(tablas, 1), true)
  await assert.rejects(guardarCuentaSegura(tablas, { ...anterior, moneda: 'USD', nombre: 'No debe guardarse' }, 1), MonedaConRegistrosError)
  assert.deepEqual(await tablas.cuentas.get(1), anterior)
  assert.deepEqual(await tablas.movimientos.toArray(), [movimiento])
  await guardarCuentaSegura(tablas, { ...anterior, nombre: 'Nombre nuevo' }, 1)
  assert.equal((await tablas.cuentas.get(1)).nombre, 'Nombre nuevo')
})

test('movimientos de origen, reintegros y registros vinculados futuros también fijan la moneda', async () => {
  const casos = [
    ['movimientos', { cuentaId: 1, fecha: '2027-01-01' }],
    ['movimientos', { cuentaId: 2, reintegro: { cuentaId: 1, estado: 'pendiente' } }],
    ['rituales', { cuentaId: 1 }], ['rituales', { cuentaId: 2, cuentaDestinoId: 1 }],
    ['deudas', { cuentaId: 1 }], ['abonos', { cuentaId: 1 }], ['pagosGrupo', { cuentaId: 1 }],
    ['beneficios', { cuentaId: 1, activo: false }],
  ]
  for (const [i, [tabla, registro]] of casos.entries()) {
    const { tablas } = base(`vinculos-${i}`)
    await tablas.cuentas.add(cuenta())
    await tablas[tabla].add(registro)
    assert.equal(await cuentaTieneRegistros(tablas, 1), true, tabla)
    await assert.rejects(guardarCuentaSegura(tablas, cuenta({ moneda: 'USD' }), 1), MonedaConRegistrosError)
    assert.equal((await tablas.cuentas.get(1)).moneda, 'PYG')
    assert.equal(await tablas[tabla].count(), 1)
  }
})

test('guardar vuelve a comprobar los registros creados después de abrir el editor', async () => {
  const { tablas } = base('vista-desactualizada')
  await tablas.cuentas.add(cuenta())
  assert.equal(await cuentaTieneRegistros(tablas, 1), false)
  await tablas.movimientos.add({ cuentaId: 1, monto: 10000, moneda: 'PYG' })
  await assert.rejects(guardarCuentaSegura(tablas, cuenta({ moneda: 'USD' }), 1), MonedaConRegistrosError)
  assert.equal((await tablas.cuentas.get(1)).moneda, 'PYG')
})

test('borrar se bloquea con cada tipo de vínculo, incluso si está inactivo, saldado o pendiente', async () => {
  const casos = [
    ['movimientos', { cuentaId: 1 }],
    ['movimientos', { cuentaId: 2, cuentaDestinoId: 1 }],
    ['movimientos', { cuentaId: 2, reintegro: { cuentaId: 1, estado: 'pendiente' } }],
    ['rituales', { cuentaId: 1, activo: false }],
    ['rituales', { cuentaId: 2, cuentaDestinoId: 1, activo: false }],
    ['deudas', { cuentaId: 1, saldada: true }],
    ['abonos', { cuentaId: 1 }],
    ['pagosGrupo', { cuentaId: 1 }],
    ['beneficios', { cuentaId: 1, activo: false }],
  ]
  for (const [i, [tabla, registro]] of casos.entries()) {
    const { tablas } = base(`borrado-vinculo-${i}`)
    const anterior = cuenta()
    await tablas.cuentas.add(anterior)
    const id = await tablas[tabla].add(registro)
    await assert.rejects(borrarCuentaSegura(tablas, 1), CuentaConRegistrosError)
    assert.deepEqual(await tablas.cuentas.get(1), anterior)
    assert.deepEqual(await tablas[tabla].get(id), { ...registro, id })
  }
})

test('borrar permite una cuenta libre y vuelve a comprobar los vínculos posteriores a abrir el editor', async () => {
  const { tablas, db } = base('borrado-transaccion')
  await tablas.cuentas.bulkAdd([cuenta(), cuenta({ id: 2 }), cuenta({ id: 3 })])
  assert.equal(await cuentaTieneRegistros(tablas, 1), false)
  const insertar = db.transaction('rw', tablas.cuentas, tablas.beneficios, async () => {
    await tablas.beneficios.add({ cuentaId: 1, activo: true })
  })
  await assert.rejects(borrarCuentaSegura(tablas, 1), CuentaConRegistrosError)
  await insertar
  await borrarCuentaSegura(tablas, 2)
  assert.deepEqual((await tablas.cuentas.toArray()).map(c => c.id), [1, 3])
  assert.equal(await tablas.beneficios.count(), 1)
})

test('un ajuste fechado preserva apertura, movimientos, categorías e historia anterior', async () => {
  const { tablas } = base('ajuste-historia')
  const apertura = cuenta()
  const gasto = { id: 1, tipo: 'gasto', cuentaId: 1, categoriaId: 1, monto: 200_000, moneda: 'PYG', cotizacion: 1, fecha: '2026-09-10', nota: '', creado: 1 }
  await tablas.cuentas.add(apertura)
  await tablas.movimientos.add(gasto)
  const anterior = calcularSaldos({ ...vacio, cuentas: [apertura], movs: [gasto] }, tasas, '2026-09-18')
  const resumen = resumir([gasto], [])
  const ajuste = await ajustarSaldoSeguro(tablas, 1, 'PYG', 850_000, '2026-09-19')
  assert.equal(ajuste.importe, 50_000)
  assert.equal(ajuste.fecha, '2026-09-19')
  assert.ok(ajuste.id.length > 0)
  const nueva = await tablas.cuentas.get(1)
  assert.equal(nueva.saldoInicial, apertura.saldoInicial)
  assert.deepEqual(await tablas.movimientos.toArray(), [gasto])
  const datos = { ...vacio, cuentas: [nueva], movs: [gasto] }
  assert.equal(calcularSaldos(datos, tasas, '2026-09-18').porCuenta.get(1), anterior.porCuenta.get(1))
  assert.equal(calcularSaldos(datos, tasas, '2026-09-19').porCuenta.get(1), 850_000)
  assert.equal(calcularSaldos(datos, tasas, '2026-09-20').porCuenta.get(1), 850_000)
  assert.deepEqual(resumir(await tablas.movimientos.toArray(), []), resumen)
})

test('ajustar usa saldo fresco con deudas, abonos y pagos compartidos; doble clic no duplica el delta', async () => {
  const { tablas } = base('ajuste-transaccion')
  await tablas.cuentas.add(cuenta())
  await tablas.movimientos.add({ tipo: 'gasto', cuentaId: 1, monto: 200_000, moneda: 'PYG', cotizacion: 1, fecha: '2026-09-10' })
  await tablas.deudas.add({ id: 1, cuentaId: 1, sentido: 'debo', monto: 100_000, moneda: 'PYG', fecha: '2026-09-11', saldada: false })
  await tablas.abonos.add({ deudaId: 1, cuentaId: 1, monto: 20_000, fecha: '2026-09-12' })
  await tablas.grupos.add({ id: 1, moneda: 'PYG' })
  await tablas.pagosGrupo.add({ grupoId: 1, deId: 0, aId: 2, cuentaId: 1, monto: 30_000, fecha: '2026-09-13' })
  const resultados = await Promise.all([
    ajustarSaldoSeguro(tablas, 1, 'PYG', 900_000, '2026-09-19'),
    ajustarSaldoSeguro(tablas, 1, 'PYG', 900_000, '2026-09-19'),
  ])
  assert.equal(resultados.filter(Boolean).length, 1)
  assert.equal(resultados.find(Boolean).importe, 50_000)
  assert.equal((await tablas.cuentas.get(1)).ajustesSaldo.length, 1)
})

test('ajustes en moneda extranjera usan unidades mínimas; corte de fecha separa actual y futuro', async () => {
  const { tablas } = base('ajuste-usd')
  await tablas.cuentas.add(cuenta({ moneda: 'USD', saldoInicial: 10_000 }))
  await ajustarSaldoSeguro(tablas, 1, 'USD', 9_975, '2026-09-19')
  await ajustarSaldoSeguro(tablas, 1, 'USD', 10_125, '2026-09-21')
  const datos = { ...vacio, cuentas: await tablas.cuentas.toArray() }
  assert.equal(datos.cuentas[0].saldoInicial, 10_000)
  assert.deepEqual(datos.cuentas[0].ajustesSaldo.map(a => a.importe), [-25, 150])
  assert.equal(calcularSaldos(datos, tasas, '2026-09-18').porCuenta.get(1), 10_000)
  assert.equal(calcularSaldos(datos, tasas, '2026-09-19').porCuenta.get(1), 9_975)
  assert.equal(calcularSaldos(datos, tasas, '2026-09-19').futuro.get(1), 150)
  assert.equal(calcularSaldos(datos, tasas, '2026-09-21').porCuenta.get(1), 10_125)
})

test('ajustes anteriores bloquean borrado/moneda/apertura y sobreviven una edición de cuenta desactualizada', async () => {
  const { tablas } = base('ajuste-bloqueos')
  const inicial = cuenta()
  await tablas.cuentas.add(inicial)
  const ajuste = await ajustarSaldoSeguro(tablas, 1, 'PYG', 999_900, '2026-09-19')
  assert.equal(await cuentaTieneRegistros(tablas, 1), true)
  await assert.rejects(borrarCuentaSegura(tablas, 1), CuentaConRegistrosError)
  await assert.rejects(guardarCuentaSegura(tablas, { ...inicial, moneda: 'USD' }, 1), MonedaConRegistrosError)
  await assert.rejects(guardarCuentaSegura(tablas, { ...inicial, saldoInicial: 900_000 }, 1), SaldoInicialConRegistrosError)
  await guardarCuentaSegura(tablas, { ...inicial, nombre: 'Nuevo nombre', ajustesSaldo: [] }, 1)
  assert.deepEqual((await tablas.cuentas.get(1)).ajustesSaldo, [ajuste])
  assert.equal((await tablas.cuentas.get(1)).nombre, 'Nuevo nombre')
})

test('ajuste rechaza importe/fecha inválidos, moneda cambiada y cuenta inexistente sin escrituras', async () => {
  const { tablas } = base('ajuste-invalido')
  const inicial = cuenta()
  await tablas.cuentas.add(inicial)
  for (const importe of [NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
    await assert.rejects(ajustarSaldoSeguro(tablas, 1, 'PYG', importe, '2026-09-19'))
  }
  for (const fecha of ['2026-02-30', '2026-13-01', '0000-01-01', 'ayer', '2026-1-01']) {
    await assert.rejects(ajustarSaldoSeguro(tablas, 1, 'PYG', 900_000, fecha))
  }
  await assert.rejects(ajustarSaldoSeguro(tablas, 1, 'USD', 900_000, '2026-09-19'), MonedaCuentaDesactualizadaError)
  await assert.rejects(ajustarSaldoSeguro(tablas, 99, 'PYG', 900_000, '2026-09-19'))
  assert.equal(await ajustarSaldoSeguro(tablas, 1, 'PYG', inicial.saldoInicial, '2026-09-19'), null)
  assert.deepEqual(await tablas.cuentas.get(1), inicial)
})

const respaldoDe = cuentas => ({ version: 3, ...Object.fromEntries(TABLAS_RESPALDO.map(t => [t, []])), cuentas,
  ajustes: [{ id: 1, sueldoMensual: 0, horasPorMes: 160, ultimoRegistro: '', racha: 0,
    cotizaciones: { USD: 7600 }, monedas: ['USD'] }],
})

test('restauración conserva ajustes fechados y acepta cuentas antiguas sin este campo', () => {
  const ajustesSaldo = [{ id: 'a1', fecha: '2026-09-19', importe: -100 }, { id: 'a2', fecha: '2026-09-20', importe: 25 }]
  const resultado = validarRespaldo(JSON.stringify(respaldoDe([cuenta({ ajustesSaldo })])))
  assert.deepEqual(resultado.cuentas[0].ajustesSaldo, ajustesSaldo)
  assert.equal(resultado.cuentas[0].saldoInicial, 1_000_000)
  assert.equal(validarRespaldo(JSON.stringify(respaldoDe([cuenta()]))).cuentas[0].ajustesSaldo, undefined)
})

test('restauración rechaza ajustes corruptos y IDs duplicados antes de escribir datos', () => {
  const valido = { id: 'a1', fecha: '2026-09-19', importe: 100 }
  const casos = [null, {}, [{ ...valido, id: '' }], [{ ...valido, importe: 0 }], [{ ...valido, importe: 0.5 }],
    [{ ...valido, importe: Number.MAX_SAFE_INTEGER + 1 }], [{ ...valido, fecha: '2026-02-30' }], [valido, valido]]
  for (const ajustesSaldo of casos) {
    assert.throws(() => validarRespaldo(JSON.stringify(respaldoDe([cuenta({ ajustesSaldo })]))), /ajustesSaldo/)
  }
})

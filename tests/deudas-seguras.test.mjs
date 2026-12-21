import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test, after } from 'node:test'
import Dexie from 'dexie'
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
const { guardarDeudaSegura, guardarAbonoSeguro, borrarAbonoSeguro } = cargar('src/datos/deudasSeguras.ts')
const { calcularSaldos } = cargar('src/datos/consultas.ts')
const tasas = { PYG: 1, USD: 7600, BRL: 1500 }
const abiertas = []
async function escenario(extra = {}) {
  const db = new Dexie(`qa-deudas-${abiertas.length}`)
  db.version(1).stores({ cuentas: '++id', deudas: '++id', abonos: '++id,deudaId' })
  abiertas.push(db)
  await db.cuentas.add({ id: 1, moneda: 'PYG' })
  const deuda = { persona: 'QA', sentido: 'meDeben', moneda: 'PYG', monto: 100000, fecha: '2026-09-01', cuentaId: 1, nota: '', saldada: false, cotizacion: 1, ...extra }
  deuda.id = await guardarDeudaSegura(db, deuda, undefined, tasas)
  return { db, deuda }
}
const pago = (deuda, monto, extra = {}) => ({ deudaId: deuda.id, monto, cuentaId: 1, fecha: '2026-09-19', cotizacion: 1, ...extra })
after(async () => { for (const db of abiertas) await db.delete() })

test('cobrar todo y borrar ese pago reabre la deuda y elimina su fecha de cierre', async () => {
  const { db, deuda } = await escenario()
  const resultado = await guardarAbonoSeguro(db, pago(deuda, 100000))
  assert.equal(resultado.saldada, true)
  assert.equal((await db.deudas.get(deuda.id)).fechaSaldada, '2026-09-19')
  await borrarAbonoSeguro(db, resultado.id)
  assert.equal(await db.abonos.count(), 0)
  assert.equal((await db.deudas.get(deuda.id)).saldada, false)
  assert.equal((await db.deudas.get(deuda.id)).fechaSaldada, undefined)
})

test('dos formularios de pago no pueden superar juntos el saldo pendiente', async () => {
  const { db, deuda } = await escenario()
  const resultados = await Promise.allSettled([guardarAbonoSeguro(db, pago(deuda, 60000)), guardarAbonoSeguro(db, pago(deuda, 60000))])
  assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal((await db.abonos.toArray()).reduce((s, a) => s + a.monto, 0), 60000)
  assert.equal((await db.deudas.get(deuda.id)).saldada, false)
})

test('un fallo al cerrar la deuda revierte también el pago recién creado', async () => {
  const { db, deuda } = await escenario()
  const fallo = () => { throw new Error('fallo de escritura simulado') }
  db.deudas.hook('updating', fallo)
  await assert.rejects(guardarAbonoSeguro(db, pago(deuda, 100000)), /simulado/)
  db.deudas.hook('updating').unsubscribe(fallo)
  assert.equal(await db.abonos.count(), 0)
  assert.equal((await db.deudas.get(deuda.id)).saldada, false)
})

test('los pagos existentes no cambian de unidades ni de sentido al editar', async () => {
  const { db, deuda } = await escenario()
  await guardarAbonoSeguro(db, pago(deuda, 40000))
  for (const cambios of [{ moneda: 'USD' }, { sentido: 'debo' }, { monto: 39999 }]) {
    await assert.rejects(guardarDeudaSegura(db, { ...deuda, ...cambios }, deuda.id))
  }
  assert.equal((await db.deudas.get(deuda.id)).monto, 100000)
  assert.equal((await db.deudas.get(deuda.id)).moneda, 'PYG')
})

test('editar una nota conserva la cotización original y aumentar el capital reabre el faltante', async () => {
  const { db, deuda } = await escenario({ moneda: 'USD', monto: 10000, cotizacion: 7600 })
  await guardarAbonoSeguro(db, pago(deuda, 10000, { cotizacion: 7800 }), { ...tasas, USD: 7800 })
  await guardarDeudaSegura(db, { ...deuda, nota: 'corregida', cotizacion: 9000 }, deuda.id)
  assert.equal((await db.deudas.get(deuda.id)).cotizacion, 7600)
  assert.equal((await db.deudas.get(deuda.id)).saldada, true)
  await guardarDeudaSegura(db, { ...deuda, monto: 12000 }, deuda.id, tasas)
  assert.equal((await db.deudas.get(deuda.id)).saldada, false)
})

test('cero, sobrepago, fecha inválida y cuenta eliminada no crean abonos', async () => {
  const { db, deuda } = await escenario()
  for (const cambios of [{ monto: 0 }, { monto: 100001 }, { monto: Infinity }, { fecha: '2026-02-30' }, { fecha: '2026-08-30' }, { cuentaId: 999 }]) {
    await assert.rejects(guardarAbonoSeguro(db, { ...pago(deuda, 1000), ...cambios }))
  }
  assert.equal(await db.abonos.count(), 0)
})

test('borrar un abono parcial no deshace una condonación manual', async () => {
  const { db, deuda } = await escenario()
  const abono = await guardarAbonoSeguro(db, pago(deuda, 20000))
  await db.deudas.update(deuda.id, { saldada: true, fechaSaldada: '2026-09-19' })
  await borrarAbonoSeguro(db, abono.id)
  assert.equal((await db.deudas.get(deuda.id)).saldada, true)
})

test('un préstamo PYG y su cobro en USD conservan las unidades reales de la cuenta', async () => {
  const { db, deuda } = await escenario({ monto: 76000 })
  await db.cuentas.add({ id: 2, moneda: 'USD', saldoInicial: 10000 })
  await guardarDeudaSegura(db, { ...deuda, cuentaId: 2 }, deuda.id, tasas)
  const guardada = await db.deudas.get(deuda.id)
  assert.equal(guardada.montoCuenta, 1000)
  assert.equal(guardada.monedaCuenta, 'USD')
  await guardarAbonoSeguro(db, pago(deuda, 38000, { cuentaId: 2 }), tasas)
  const abonos = await db.abonos.toArray()
  assert.equal(abonos[0].montoCuenta, 500)
  const datos = { cuentas: [await db.cuentas.get(2)], deudas: [guardada], abonos, movs: [], grupos: [], gastosGrupo: [], pagosGrupo: [] }
  assert.equal(calcularSaldos(datos, { ...tasas, USD: 9000 }, '2026-09-19').porCuenta.get(2), 9500)
  await guardarDeudaSegura(db, { ...guardada, nota: 'corrección de texto' }, deuda.id, { ...tasas, USD: 9000 })
  assert.equal((await db.deudas.get(deuda.id)).montoCuenta, 1000)
})

test('USD a BRL congela ambos lados de la conversión y exige tasas válidas', async () => {
  const { db, deuda } = await escenario({ moneda: 'USD', monto: 10000 })
  await db.cuentas.add({ id: 2, moneda: 'BRL', saldoInicial: 100000 })
  await assert.rejects(guardarDeudaSegura(db, { ...deuda, cuentaId: 2 }, deuda.id, { USD: 7600 }), error => error.codigo === 'tasa')
  await guardarDeudaSegura(db, { ...deuda, cuentaId: 2 }, deuda.id, tasas)
  const guardada = await db.deudas.get(deuda.id)
  assert.equal(guardada.montoCuenta, 50667)
  const datos = { cuentas: [await db.cuentas.get(2)], deudas: [guardada], abonos: [], movs: [], grupos: [], gastosGrupo: [], pagosGrupo: [] }
  assert.equal(calcularSaldos(datos, { USD: 9000, BRL: 2000 }, '2026-09-19').porCuenta.get(2), 49333)
})


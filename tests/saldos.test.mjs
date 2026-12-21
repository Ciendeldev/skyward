/** Saldos históricos: el pasado no cambia al actualizar una cotización ni al saldar hoy una deuda vieja. */
import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()

// Mismo cargador que respaldo.test.mjs: ejecuta el TS de producción sin generar archivos.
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

const { calcularSaldos } = cargar('src/datos/consultas.ts')

const cuentaGs = { id: 1, nombre: 'Banco', moneda: 'PYG', saldoInicial: 1_000_000, icono: 'coin', orden: 1, tipo: 'banco', enTotal: true, archivada: false }
const vacio = { cuentas: [cuentaGs], movs: [], deudas: [], abonos: [], grupos: [], gastosGrupo: [], pagosGrupo: [] }

test('un préstamo en dólares desde una cuenta en guaraníes conserva la cotización de su día', () => {
  const deuda = { id: 1, persona: 'Mati', sentido: 'meDeben', monto: 10_000, moneda: 'USD', fecha: '2026-01-10', nota: '', cuentaId: 1, saldada: false, cotizacion: 7600 }
  const datos = { ...vacio, deudas: [deuda] }
  const antes = calcularSaldos(datos, { PYG: 1, USD: 7600 }, '2026-02-01')
  const despues = calcularSaldos(datos, { PYG: 1, USD: 8000 }, '2026-02-01')
  assert.equal(antes.porCuenta.get(1), 240_000)
  assert.equal(despues.porCuenta.get(1), 240_000)
  // lo que falta cobrar sí se valora al dólar de hoy
  assert.equal(despues.meDeben, 800_000)
})

test('un abono en dólares usa la cotización del día en que se cobró', () => {
  const deuda = { id: 1, persona: 'Mati', sentido: 'meDeben', monto: 10_000, moneda: 'USD', fecha: '2026-01-10', nota: '', cuentaId: 1, saldada: false, cotizacion: 7600 }
  const abono = { id: 1, deudaId: 1, fecha: '2026-01-20', monto: 5_000, cuentaId: 1, cotizacion: 7700 }
  const datos = { ...vacio, deudas: [deuda], abonos: [abono] }
  const saldo = calcularSaldos(datos, { PYG: 1, USD: 9000 }, '2026-02-01').porCuenta.get(1)
  assert.equal(saldo, 1_000_000 - 760_000 + 385_000)
})

test('saldar hoy una deuda de enero no cambia el patrimonio de enero', () => {
  const deuda = { id: 1, persona: 'Mamá', sentido: 'debo', monto: 1_000_000, moneda: 'PYG', fecha: '2026-01-10', nota: '', saldada: true, fechaSaldada: '2026-02-15' }
  const datos = { ...vacio, deudas: [deuda] }
  const tasas = { PYG: 1, USD: 7600 }
  assert.equal(calcularSaldos(datos, tasas, '2026-01-31').debo, 1_000_000)
  assert.equal(calcularSaldos(datos, tasas, '2026-02-28').debo, 0)
})

test('las deudas saldadas antes de guardar la fecha siguen contando como saldadas', () => {
  const deuda = { id: 1, persona: 'Mamá', sentido: 'debo', monto: 1_000_000, moneda: 'PYG', fecha: '2026-01-10', nota: '', saldada: true }
  assert.equal(calcularSaldos({ ...vacio, deudas: [deuda] }, { PYG: 1 }, '2026-01-31').debo, 0)
})

test('un pago de grupo en dólares entra a la cuenta con la cotización de su día', () => {
  const grupo = { id: 1, nombre: 'Viaje', icono: 'flower', miembros: [0, 1], moneda: 'USD', archivado: false, creado: 1 }
  const pago = { id: 1, grupoId: 1, deId: 1, aId: 0, monto: 2_000, fecha: '2026-01-20', cuentaId: 1, cotizacion: 7500 }
  const datos = { ...vacio, grupos: [grupo], pagosGrupo: [pago] }
  assert.equal(calcularSaldos(datos, { PYG: 1, USD: 8200 }, '2026-02-01').porCuenta.get(1), 1_150_000)
})

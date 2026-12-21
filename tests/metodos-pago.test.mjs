import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'

const codigo = ts.transpileModule(readFileSync(new URL('../src/datos/metodosPago.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const modulo = { exports: {} }
new Function('module', 'exports', codigo)(modulo, modulo.exports)
const { cuentasParaMetodo, datosMetodoPago, sugerirMetodoPago } = modulo.exports
const cuentas = [
  { id: 1, tipo: 'efectivo', moneda: 'PYG' },
  { id: 2, tipo: 'banco', moneda: 'USD' },
  { id: 3, tipo: 'tarjeta', moneda: 'PYG' },
  { id: 4, tipo: 'billetera', instrumento: 'prepago', moneda: 'PYG' },
]

test('efectivo, crédito y débito no descuentan del tipo de cuenta equivocado', () => {
  assert.deepEqual(cuentasParaMetodo(cuentas, 'efectivo').map(c => c.id), [1])
  assert.deepEqual(cuentasParaMetodo(cuentas, 'credito').map(c => c.id), [3])
  assert.deepEqual(cuentasParaMetodo(cuentas, 'debito').map(c => c.id), [2, 4])
})

test('QR admite banco, prepago y tarjeta; giro también puede salir de efectivo', () => {
  assert.deepEqual(cuentasParaMetodo(cuentas, 'qr').map(c => c.id), [2, 3, 4])
  assert.deepEqual(cuentasParaMetodo(cuentas, 'giro').map(c => c.id), [1, 2, 4])
})

test('editar sólo una nota conserva la cuenta original y su moneda aunque el método histórico no coincida', () => {
  const disponibles = cuentasParaMetodo(cuentas, 'credito', 2)
  assert.strictEqual(disponibles.find(c => c.id === 2), cuentas[1])
  assert.equal(disponibles.find(c => c.id === 2).moneda, 'USD')
  assert.deepEqual(cuentasParaMetodo(cuentas, 'credito').map(c => c.id), [3])
})

test('sin metadatos no se filtra ni se inventa un método para registros antiguos', () => {
  assert.deepEqual(cuentasParaMetodo(cuentas, ''), cuentas)
  assert.deepEqual(datosMetodoPago('', ''), { metodoPago: undefined, metodoPagoDetalle: undefined })
})

test('cambiar Otro por QR limpia la descripción; el texto libre se recorta sin traducirlo', () => {
  assert.deepEqual(datosMetodoPago('otro', '  Cheque personal  '), { metodoPago: 'otro', metodoPagoDetalle: 'Cheque personal' })
  assert.deepEqual(datosMetodoPago('qr', 'Cheque personal'), { metodoPago: 'qr', metodoPagoDetalle: undefined })
})

test('una cuenta de inversión no se sugiere como tarjeta de débito', () => {
  assert.equal(sugerirMetodoPago({ tipo: 'inversion' }), 'otro')
})

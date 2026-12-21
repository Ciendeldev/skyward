/** Metadata tests against production functions; IndexedDB exists only in process memory. */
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
  const resolver = nombre => nombre.startsWith('.')
    ? cargar(path.resolve(path.dirname(ruta), nombre === '../i18n' ? '../i18n/index' : nombre)) : require(nombre)
  new Function('require', 'module', 'exports', codigo)(resolver, modulo, modulo.exports)
  return modulo.exports
}

const { movimientoDe, procesarRituales } = cargar('src/datos/rituales.ts')
const { calcularSaldos, resumir } = cargar('src/datos/consultas.ts')
const { db, preparar } = cargar('src/datos/db.ts')
const { hoy, aUnidad } = cargar('src/datos/moneda.ts')
const { cuentaAdmiteMetodo } = cargar('src/datos/metodosPago.ts')
const metodos = ['efectivo', 'qr', 'credito', 'debito', 'giro', 'otro']
const tasas = { PYG: 1, USD: 7600 }
const ritual = { id: 1, nombre: 'Servicio mensual', tipo: 'gasto', monto: 75_000, moneda: 'PYG', cuentaId: 1, categoriaId: 1, frecuencia: 'mensual', cada: 1, proxima: '2026-09-19', modo: 'auto', suscripcion: true, activo: true }
const sinMetadataPago = ({ metodoPago, metodoPagoDetalle, creado, ...movimiento }) => movimiento
after(async () => { await db.delete() })

// Exercise the real save handler without rendering the editor or opening a browser.
const archivoEditor = ts.createSourceFile('Rituale.tsx', fs.readFileSync(path.join(raiz, 'src/pantallas/Rituale.tsx'), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
const editor = archivoEditor.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'EditorRitual')
const guardarEditor = editor.body.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'guardar')
assert.ok(guardarEditor, 'Probar el manejador real del editor recurrente')
const codigoGuardar = ts.transpileModule(`export ${guardarEditor.getText(archivoEditor)}`, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
async function guardarRitualEditado(origen, tipo, cuenta = { id: 1, moneda: 'PYG', tipo: 'banco' }) {
  let guardado
  const entorno = {
    ritual: origen, tipo, nombre: 'Nombre editado', monto: 75_000, cuenta,
    categoriaId: tipo === 'ingreso' ? 2 : 1, destino: { id: 3 }, frecuencia: 'mensual', cada: 1,
    proxima: '2026-09-19', hastaFinal: '', nVeces: 0, modo: 'auto', suscripcion: true, listo: true,
    aUnidad, cuentaAdmiteMetodo, avisar() {}, tr: texto => texto, alCerrar() {},
    db: { rituales: { put: async fila => { guardado = fila }, add: async fila => { guardado = fila } } },
  }
  const modulo = { exports: {} }
  new Function(...Object.keys(entorno), 'module', 'exports', codigoGuardar)(...Object.values(entorno), modulo, modulo.exports)
  await modulo.exports.guardar()
  return guardado
}

test('cada método pasa del ritual al gasto sin alterar cuenta, importe, fecha, moneda ni cálculo', () => {
  for (const moneda of ['PYG', 'USD']) for (const metodoPago of metodos) {
    const base = { ...ritual, moneda, monto: moneda === 'USD' ? 1399 : 75_000 }
    const detalle = metodoPago === 'otro' ? { metodoPagoDetalle: 'Vale de consumo' } : {}
    const original = movimientoDe(base, base.proxima, tasas)
    const mov = movimientoDe({ ...base, metodoPago, ...detalle }, base.proxima, tasas)
    assert.equal(mov.metodoPago, metodoPago)
    assert.equal(mov.metodoPagoDetalle, detalle.metodoPagoDetalle)
    assert.deepEqual(sinMetadataPago(mov), sinMetadataPago(original))
    const cuenta = { id: 1, nombre: 'Cuenta de prueba', moneda, saldoInicial: 1_000_000, orden: 1, tipo: 'banco', enTotal: true, archivada: false }
    const datos = { cuentas: [cuenta], deudas: [], abonos: [], grupos: [], gastosGrupo: [], pagosGrupo: [] }
    assert.deepEqual(calcularSaldos({ ...datos, movs: [mov] }, tasas, base.proxima), calcularSaldos({ ...datos, movs: [original] }, tasas, base.proxima))
    assert.deepEqual(resumir([mov]), resumir([original]))
  }
})

test('un ritual antiguo sigue sin método y los tipos distintos a gasto limpian ambos campos', () => {
  const anterior = movimientoDe(ritual, ritual.proxima, tasas)
  assert.equal(anterior.metodoPago, undefined)
  assert.equal(anterior.metodoPagoDetalle, undefined)
  for (const tipo of ['ingreso', 'transferencia']) {
    const mov = movimientoDe({ ...ritual, tipo, cuentaDestinoId: tipo === 'transferencia' ? 2 : undefined, metodoPago: 'otro', metodoPagoDetalle: 'Vale' }, ritual.proxima, tasas, 'USD')
    assert.equal(mov.metodoPago, undefined)
    assert.equal(mov.metodoPagoDetalle, undefined)
    assert.equal(mov.cuentaId, ritual.cuentaId)
    assert.equal(mov.monto, ritual.monto)
  }
})

test('un método diferente a otro no arrastra un detalle residual al gasto', () => {
  const mov = movimientoDe({ ...ritual, metodoPago: 'qr', metodoPagoDetalle: 'Residual' }, ritual.proxima, tasas)
  assert.equal(mov.metodoPago, 'qr')
  assert.equal(mov.metodoPagoDetalle, undefined)
})

test('guardar una edición del ritual conserva método y detalle, y cambiar su tipo limpia los campos', async () => {
  for (const metodoPago of metodos) {
    const origen = { ...ritual, metodoPago, ...(metodoPago === 'otro' ? { metodoPagoDetalle: 'Vale de consumo' } : {}) }
    const editado = await guardarRitualEditado(origen, 'gasto')
    assert.equal(editado.nombre, 'Nombre editado')
    assert.equal(editado.id, ritual.id)
    assert.equal(editado.cuentaId, ritual.cuentaId)
    assert.equal(editado.monto, ritual.monto)
    assert.equal(editado.metodoPago, metodoPago)
    assert.equal(editado.metodoPagoDetalle, origen.metodoPagoDetalle)
    for (const tipo of ['ingreso', 'transferencia']) {
      const cambiado = await guardarRitualEditado(origen, tipo)
      assert.equal(cambiado.tipo, tipo)
      assert.equal(cambiado.metodoPago, undefined)
      assert.equal(cambiado.metodoPagoDetalle, undefined)
    }
  }
  const antiguo = await guardarRitualEditado(ritual, 'gasto')
  assert.equal(antiguo.metodoPago, undefined)
  assert.equal(antiguo.metodoPagoDetalle, undefined)
})

test('cambiar cuenta limpia sólo métodos incompatibles; mantener cuenta conserva el histórico literal', async () => {
  const original = { ...ritual, metodoPago: 'efectivo' }
  const mismoBanco = await guardarRitualEditado(original, 'gasto', { id: ritual.cuentaId, moneda: 'PYG', tipo: 'banco' })
  assert.equal(mismoBanco.metodoPago, 'efectivo', 'Sin cambio de cuenta, no reinterpretar datos históricos')
  const otroBanco = await guardarRitualEditado(original, 'gasto', { id: 2, moneda: 'PYG', tipo: 'banco' })
  assert.equal(otroBanco.cuentaId, 2)
  assert.equal(otroBanco.metodoPago, undefined)
  assert.equal(otroBanco.metodoPagoDetalle, undefined)
  assert.equal(otroBanco.monto, ritual.monto)
  const otraCaja = await guardarRitualEditado(original, 'gasto', { id: 2, moneda: 'PYG', tipo: 'efectivo' })
  assert.equal(otraCaja.metodoPago, 'efectivo')
  const otro = await guardarRitualEditado({ ...ritual, metodoPago: 'otro', metodoPagoDetalle: 'Vale' }, 'gasto', { id: 2, moneda: 'PYG', tipo: 'banco' })
  assert.equal(otro.metodoPago, 'otro')
  assert.equal(otro.metodoPagoDetalle, 'Vale')
  const giroATarjeta = await guardarRitualEditado({ ...ritual, metodoPago: 'giro' }, 'gasto', { id: 2, moneda: 'PYG', tipo: 'tarjeta' })
  assert.equal(giroATarjeta.metodoPago, undefined)
  assert.equal(giroATarjeta.metodoPagoDetalle, undefined)
})

test('el procesamiento automático guarda el método una vez y no cambia la cuenta elegida', async () => {
  await preparar()
  const cuenta = await db.cuentas.filter(c => c.moneda === 'PYG').first()
  const categoria = await db.categorias.filter(c => c.tipo === 'gasto').first()
  const r = { ...ritual, id: undefined, cuentaId: cuenta.id, categoriaId: categoria.id, proxima: hoy(), hasta: hoy(), metodoPago: 'otro', metodoPagoDetalle: 'Vale de consumo' }
  const ritualId = await db.rituales.add(r)
  assert.equal(await procesarRituales(), 1)
  assert.equal(await procesarRituales(), 0, 'Volver a procesar no duplica el gasto del día')
  const movimientos = await db.movimientos.toArray()
  assert.equal(movimientos.length, 1)
  assert.equal(movimientos[0].ritualId, ritualId)
  assert.equal(movimientos[0].metodoPago, 'otro')
  assert.equal(movimientos[0].metodoPagoDetalle, 'Vale de consumo')
  assert.equal(movimientos[0].cuentaId, cuenta.id)
  assert.equal(movimientos[0].monto, ritual.monto)
  assert.equal(movimientos[0].moneda, 'PYG')
})

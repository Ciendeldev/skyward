/** Production financial functions; all IndexedDB records are synthetic and in memory. */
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
  const modulo = { exports: {} }; cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(nombre => nombre.startsWith('.')
    ? cargar(path.resolve(path.dirname(ruta), nombre === '../i18n' ? '../i18n/index' : nombre)) : require(nombre), modulo, modulo.exports)
  return modulo.exports
}
const { db, exportar, importar } = cargar('src/datos/db.ts')
const { guardarGastoGrupo, guardarPagoGrupo, guardarGrupoSeguro, borrarGrupo } = cargar('src/datos/grupos.ts')
const { cargarDatosSaldo, calcularSaldos, resumir, costoReal } = cargar('src/datos/consultas.ts')
const { movimientoDe, guardarConfirmacionRitual, saltarRitual, siguiente } = cargar('src/datos/rituales.ts')
const { aportarMeta, guardarMeta } = cargar('src/datos/metas.ts')
const { importeEnUnidades, fechaFinancieraValida } = cargar('src/datos/validacionesFinancieras.ts')
const { imputarReintegrosCuotas } = cargar('src/datos/cuotas.ts')
const { validarRespaldo } = cargar('src/datos/respaldo.ts')
const tasas = { PYG: 1, USD: 7600, BRL: 1520 }
const grupo = { id: 1, nombre: 'Grupo ficticio', icono: 'flower', miembros: [0, 1], moneda: 'PYG', archivado: false, creado: 1 }
const gasto = { grupoId: 1, descripcion: 'Compra ficticia', monto: 760000, pagoId: 0, modo: 'iguales', partes: [{ personaId: 0, monto: 380000 }, { personaId: 1, monto: 380000 }], categoriaId: 1, fecha: '2026-09-19' }
const ritual = { id: 1, nombre: 'Transferencia ficticia', tipo: 'transferencia', monto: 760000, moneda: 'PYG', cuentaId: 1, cuentaDestinoId: 2, categoriaId: 0, frecuencia: 'mensual', cada: 1, dia: 31, proxima: '2026-02-28', modo: 'aviso', suscripcion: false, activo: true }
async function iniciar() {
  await db.open()
  await db.transaction('rw', db.tables, async () => { for (const tabla of db.tables) await tabla.clear() })
  await db.cuentas.bulkAdd(['PYG', 'USD', 'BRL'].map((moneda, i) => ({ id: i + 1, nombre: `Cuenta ficticia ${moneda}`, moneda, saldoInicial: i === 0 ? 2000000 : 10000, tipo: 'banco', icono: 'coin', orden: i, enTotal: true, archivada: false })))
  await db.categorias.add({ id: 1, nombre: 'Prueba', mote: 'Prueba', tipo: 'gasto', icono: 'coin', limite: 0, orden: 0 })
  await db.personas.add({ id: 1, nombre: 'Persona ficticia' })
  await db.grupos.add(grupo)
  await db.ajustes.add({ id: 1, sueldoMensual: 0, horasPorMes: 160, cotizacionUSD: 7600, cotizaciones: tasas, monedas: ['USD', 'BRL'], racha: 0, ultimoRegistro: '' })
}
async function saldo(cuentaId, cotizaciones = tasas, fecha = '2027-12-31') {
  return calcularSaldos(await cargarDatosSaldo(), cotizaciones, fecha).porCuenta.get(cuentaId)
}
after(async () => { await db.delete() })

test('C1 pago PYG desde USD congela USD10 y no cambia con la cotización posterior', async () => {
  await iniciar()
  await guardarPagoGrupo({ grupoId: 1, deId: 0, aId: 1, monto: 76000, fecha: '2026-09-19', cuentaId: 2 }, tasas)
  assert.equal(await saldo(2), 9000)
  assert.equal(await saldo(2, { ...tasas, USD: 9000 }), 9000)
  const pago = (await db.pagosGrupo.toArray())[0]
  assert.equal(pago.montoCuenta, 1000); assert.equal(pago.monedaCuenta, 'USD')
  assert.equal(resumir((await cargarDatosSaldo()).movs).gastos, 0)
  assert.equal(await saldo(2, tasas, '2026-09-18'), 10000)
  assert.equal(calcularSaldos(await cargarDatosSaldo(), tasas, '2026-09-18').futuro.get(2), -1000)
})

test('C1 conversión inversa y entre dos extranjeras conservan importe real', async () => {
  await iniciar(); await db.grupos.update(1, { moneda: 'USD' })
  await guardarPagoGrupo({ grupoId: 1, deId: 0, aId: 1, monto: 1000, fecha: '2026-09-19', cuentaId: 1 }, tasas)
  await guardarPagoGrupo({ grupoId: 1, deId: 1, aId: 0, monto: 1000, fecha: '2026-09-19', cuentaId: 3 }, tasas)
  assert.equal(await saldo(1), 1924000); assert.equal(await saldo(3), 15000)
  assert.equal(await saldo(3, { PYG: 1, USD: 9000, BRL: 1800 }), 15000)
})

test('C1 copia nueva conserva snapshot; copia anterior sigue válida y no usa PYG1 como cotización USD', async () => {
  await iniciar()
  await guardarPagoGrupo({ grupoId: 1, deId: 0, aId: 1, monto: 76000, fecha: '2026-09-19', cuentaId: 2 }, tasas)
  const json = await exportar(); await importar(json)
  assert.equal(await saldo(2, { ...tasas, USD: 9000 }), 9000)
  const incompleta = JSON.parse(json); delete incompleta.pagosGrupo[0].monedaCuenta
  assert.throws(() => validarRespaldo(JSON.stringify(incompleta)))
  const incompatible = JSON.parse(json); incompatible.pagosGrupo[0].monedaCuenta = 'BRL'
  assert.throws(() => validarRespaldo(JSON.stringify(incompatible)))
  const vieja = JSON.parse(json); delete vieja.pagosGrupo[0].montoCuenta; delete vieja.pagosGrupo[0].monedaCuenta
  await importar(JSON.stringify(vieja)); assert.equal(await saldo(2), 9000)
})

test('C1 pago inválido no escribe filas ni mueve saldos', async () => {
  await iniciar()
  const pago = { grupoId: 1, deId: 0, aId: 1, monto: 76000, fecha: '2026-09-19', cuentaId: 2 }
  for (const cambios of [{ monto: 0 }, { aId: 0 }, { aId: 25 }, { cuentaId: 99 }, { fecha: '2026-02-30' }]) {
    await assert.rejects(guardarPagoGrupo({ ...pago, ...cambios }, tasas))
  }
  await assert.rejects(guardarPagoGrupo(pago, { PYG: 1, USD: 0 }))
  assert.equal(await db.pagosGrupo.count(), 0); assert.equal(await saldo(2), 10000)
})

test('C3 editar nota conserva monto, parte personal y cotización originales del grupo', async () => {
  await iniciar()
  const res = await guardarGastoGrupo(gasto, { cuentaId: 2, tasas })
  const original = await db.movimientos.get(res.movimientoId)
  await guardarGastoGrupo({ ...await db.gastosGrupo.get(res.id), descripcion: 'Nota corregida' }, { cuentaId: 2, tasas: { ...tasas, USD: 8000 } })
  const editado = await db.movimientos.get(res.movimientoId)
  assert.equal(editado.monto, 10000); assert.equal(editado.miParte, 5000); assert.equal(editado.cotizacion, 7600)
  assert.equal(editado.creado, original.creado); assert.equal(editado.nota, 'Nota corregida')
  assert.equal(await saldo(2), 0)
  const nuevo = { ...await db.gastosGrupo.get(res.id), monto: 1520000, partes: [{ personaId: 0, monto: 760000 }, { personaId: 1, monto: 760000 }] }
  await guardarGastoGrupo(nuevo, { cuentaId: 2, tasas: { ...tasas, USD: 8000 } })
  assert.equal((await db.movimientos.get(res.movimientoId)).monto, 20000)
})

test('C3 histórico funciona también cuando moneda del grupo es USD y cuenta es PYG', async () => {
  await iniciar(); await db.grupos.update(1, { moneda: 'USD' })
  const g = { ...gasto, monto: 10000, partes: [{ personaId: 0, monto: 5000 }, { personaId: 1, monto: 5000 }] }
  const res = await guardarGastoGrupo(g, { cuentaId: 1, tasas })
  await guardarGastoGrupo({ ...await db.gastosGrupo.get(res.id), descripcion: 'Otra nota' }, { cuentaId: 1, tasas: { ...tasas, USD: 8000 } })
  const m = await db.movimientos.get(res.movimientoId)
  assert.equal(m.monto, 760000); assert.equal(m.miParte, 380000)
})

test('C4 cambiar cuenta de grupo convierte descuento y reintegro, sin multiplicar su valor', async () => {
  await iniciar()
  const res = await guardarGastoGrupo(gasto, { cuentaId: 1, tasas, extra: {
    descuento: 7600, reintegro: { monto: 15200, estado: 'recibido', esperado: '2026-09-19', fechaRecibido: '2026-09-19', cuentaId: 1 },
  } })
  await guardarGastoGrupo(await db.gastosGrupo.get(res.id), { cuentaId: 2, tasas })
  const m = await db.movimientos.get(res.movimientoId)
  assert.equal(m.moneda, 'USD'); assert.equal(m.descuento, 100); assert.equal(m.reintegro.monto, 200)
  assert.equal(m.reintegro.cuentaId, 1); assert.equal(m.reintegro.fechaRecibido, '2026-09-19')
  assert.equal(await saldo(1), 2015200); assert.equal(await saldo(2), 0)
})

test('grupo con historia no permite cambiar moneda ni borrar participantes usados sólo en pagos', async () => {
  await iniciar()
  await guardarPagoGrupo({ grupoId: 1, deId: 0, aId: 1, monto: 100, fecha: '2026-09-19' }, tasas)
  await assert.rejects(guardarGrupoSeguro({ ...grupo, moneda: 'USD' }))
  await db.personas.add({ id: 2, nombre: 'Otra persona ficticia' })
  await assert.rejects(guardarGrupoSeguro({ ...grupo, miembros: [0, 2] }))
  assert.deepEqual(await db.grupos.get(1), grupo)
})

test('C6 borrar grupo limpia adjuntos y la copia exportada se puede restaurar', async () => {
  await iniciar(); const res = await guardarGastoGrupo(gasto, { cuentaId: 1, tasas })
  const pdf = new Blob(['%PDF-1.4 prueba'], { type: 'application/pdf' })
  await db.adjuntos.add({ movimientoId: res.movimientoId, datos: pdf, tipo: pdf.type })
  await borrarGrupo(1)
  assert.equal(await db.adjuntos.count(), 0); assert.equal(await db.movimientos.count(), 0)
  await importar(await exportar()); assert.equal(await db.grupos.count(), 0)
})

test('C6 si deja de existir mi parte, movimiento y adjuntos desaparecen juntos', async () => {
  await iniciar(); const res = await guardarGastoGrupo(gasto, { cuentaId: 1, tasas })
  const pdf = new Blob(['%PDF-1.4 prueba'], { type: 'application/pdf' })
  await db.adjuntos.add({ movimientoId: res.movimientoId, datos: pdf, tipo: pdf.type })
  await guardarGastoGrupo({ ...await db.gastosGrupo.get(res.id), pagoId: 1, partes: [{ personaId: 1, monto: 760000 }] }, { tasas })
  assert.equal(await db.movimientos.count(), 0); assert.equal(await db.adjuntos.count(), 0)
  await importar(await exportar())
})

function cuotas(estado = 'recibido') {
  return Array.from({ length: 12 }, (_, i) => ({ id: i + 1, tipo: 'gasto', monto: 100000, moneda: 'PYG', cotizacion: 1, cuentaId: 1, categoriaId: 1,
    fecha: `2026-${String(i + 1).padStart(2, '0')}-19`, nota: 'Compra sintética en cuotas', creado: 1, grupo: 'cuotas-prueba', cuota: { n: i + 1, de: 12 },
    ...(i === 0 ? { reintegro: { monto: 240000, estado, cuentaId: 1, esperado: '2026-01-20', ...(estado === 'recibido' ? { fechaRecibido: '2026-01-20' } : {}) } } : {}),
  }))
}
test('C5 reintegro de compra en 12 cuotas reduce costo total a 960000 y sólo ingresa una vez a la cuenta', async () => {
  await iniciar(); const originales = cuotas(); const copia = structuredClone(originales)
  assert.equal(resumir(originales).gastos, 960000)
  assert.deepEqual(originales, copia, 'La consulta no reescribe los registros')
  await db.movimientos.bulkAdd(originales)
  assert.equal(await saldo(1), 1040000)
  assert.equal(await saldo(1, tasas, '2026-01-19'), 1900000)
  assert.equal(await saldo(1, tasas, '2026-01-20'), 2140000)
  const normalizadas = (await cargarDatosSaldo()).movs
  for (const m of normalizadas) assert.equal(costoReal(m), 80000)
  assert.equal(resumir(normalizadas.filter(m => m.fecha.startsWith('2026-06'))).gastos, 80000)
  assert.equal(normalizadas.filter(m => m.reintegro).length, 1)
  assert.equal((await db.movimientos.toArray()).some(m => 'reintegroImputado' in m), false)
})

test('C5 pendiente/perdido no reducen gasto; centavos sobrantes se conservan exactamente', () => {
  assert.equal(resumir(cuotas('pendiente')).gastos, 1200000)
  assert.equal(resumir(cuotas('perdido')).gastos, 1200000)
  const lista = cuotas().slice(0, 3).map(m => ({ ...m, moneda: 'USD', monto: 101, cuota: { ...m.cuota, de: 3 } }))
  lista[0].reintegro.monto = 200
  const normalizadas = imputarReintegrosCuotas(lista)
  assert.equal(normalizadas.reduce((s, m) => s + costoReal(m), 0), 103)
  assert.equal(normalizadas.reduce((s, m) => s + m.reintegroImputado, 0), 200)
})

test('C2 transferencia recurrente PYG760000 precarga USD100; destino desconocido no inventa USD7600', () => {
  assert.equal(movimientoDe(ritual, ritual.proxima, tasas, 'USD').montoDestino, 10000)
  assert.equal(movimientoDe(ritual, ritual.proxima, tasas).montoDestino, undefined)
})

test('confirmar simultáneamente el mismo recurrente sólo registra una ocurrencia y un avance', async () => {
  await iniciar(); await db.rituales.add(ritual)
  const mov = movimientoDe(ritual, ritual.proxima, tasas, 'USD')
  const resultados = await Promise.allSettled([guardarConfirmacionRitual(1, ritual.proxima, mov), guardarConfirmacionRitual(1, ritual.proxima, mov)])
  assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal(await db.movimientos.count(), 1); assert.equal((await db.rituales.get(1)).proxima, '2026-03-31')
  assert.equal(await saldo(1), 1240000); assert.equal(await saldo(2), 20000)
})

test('fallo al avanzar recurrente revierte también su movimiento', async () => {
  await iniciar(); await db.rituales.add(ritual)
  const fallo = () => { throw new Error('Fallo simulado al avanzar') }
  db.rituales.hook('updating', fallo)
  try { await assert.rejects(guardarConfirmacionRitual(1, ritual.proxima, movimientoDe(ritual, ritual.proxima, tasas, 'USD'))) }
  finally { db.rituales.hook('updating').unsubscribe(fallo) }
  assert.equal(await db.movimientos.count(), 0); assert.equal((await db.rituales.get(1)).proxima, ritual.proxima)
})

test('saltar y confirmar compiten por la misma fecha sin saltar dos meses', async () => {
  await iniciar(); await db.rituales.add(ritual)
  const resultados = await Promise.allSettled([saltarRitual(ritual), guardarConfirmacionRitual(1, ritual.proxima, movimientoDe(ritual, ritual.proxima, tasas, 'USD'))])
  assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal((await db.rituales.get(1)).proxima, '2026-03-31')
})

test('C7 importes inválidos, no representables o fechas imposibles no se convierten silenciosamente a cero', () => {
  for (const texto of ['100.00.00', '', '-10', 'NaN', '1e999']) assert.equal(importeEnUnidades(texto, 'PYG', true), null)
  assert.equal(importeEnUnidades('0,10', 'PYG'), null)
  assert.equal(importeEnUnidades('0', 'PYG', true), 0)
  assert.equal(importeEnUnidades('0,01', 'USD'), 1)
  assert.equal(fechaFinancieraValida('2026-02-30'), false); assert.equal(fechaFinancieraValida('2028-02-29'), true)
})

test('C7 meta inválida no sobrescribe ahorros; aportes simultáneos suman y no mueven cuentas', async () => {
  await iniciar(); const meta = { id: 1, nombre: 'Meta ficticia', moneda: 'PYG', objetivo: 100000, acumulado: 10000, icono: 'flower' }
  await guardarMeta({ ...meta, id: undefined })
  for (const cambios of [{ objetivo: 0 }, { acumulado: -1 }, { acumulado: NaN }, { fechaObjetivo: '2026-02-30' }]) await assert.rejects(guardarMeta({ ...meta, ...cambios }))
  assert.deepEqual(await db.metas.get(1), meta)
  await Promise.all([aportarMeta(1, 5000, 1), aportarMeta(1, 7500, 1)])
  assert.equal((await db.metas.get(1)).acumulado, 22500); assert.equal(await saldo(1), 2000000)
  await assert.rejects(aportarMeta(1, 0, 1)); await assert.rejects(aportarMeta(1, 22501, -1))
  await aportarMeta(1, 22500, -1); assert.equal((await db.metas.get(1)).acumulado, 0)
})

test('C8 manejador real del editor conserva día31 al cambiar una nota en febrero, y permite reanclar fecha explícita', async () => {
  const archivo = ts.createSourceFile('Rituale.tsx', fs.readFileSync(path.join(raiz, 'src/pantallas/Rituale.tsx'), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const editor = archivo.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'EditorRitual')
  const guardar = editor.body.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'guardar')
  const codigo = ts.transpileModule(`export ${guardar.getText(archivo)}`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  for (const [proxima, diaEsperado] of [['2026-02-28', 31], ['2026-02-21', 21]]) {
    let guardado
    const entorno = { ritual, tipo: 'transferencia', nombre: 'Nota corregida', monto: 760000, cuenta: { id: 1, moneda: 'PYG' }, categoriaId: 0, destino: { id: 2 }, frecuencia: 'mensual', cada: 1,
      proxima, hastaFinal: '', nVeces: 0, modo: 'aviso', suscripcion: false, listo: true, aUnidad: cargar('src/datos/moneda.ts').aUnidad,
      cuentaAdmiteMetodo: () => true, avisar() {}, tr: x => x, alCerrar() {}, db: { rituales: { put: async r => { guardado = r } } } }
    const modulo = { exports: {} }
    new Function(...Object.keys(entorno), 'module', 'exports', codigo)(...Object.values(entorno), modulo, modulo.exports)
    await modulo.exports.guardar()
    assert.equal(guardado.dia, diaEsperado); assert.equal(siguiente(guardado.proxima, 'mensual', 1, guardado.dia), `2026-03-${diaEsperado}`)
  }
})

function editorMovimiento(opciones = {}) {
  const archivo = ts.createSourceFile('EditorMovimiento.tsx', fs.readFileSync(path.join(raiz, 'src/pantallas/EditorMovimiento.tsx'), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const editor = archivo.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'EditorMovimiento')
  const guardar = editor.body.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'guardar')
  const codigo = ts.transpileModule(`export ${guardar.getText(archivo)}`, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const avisos = []; let cerrado = 0
  const entorno = {
    listo: true, cuenta: { id: 1, moneda: 'PYG' }, guardandoRef: { current: false }, setGuardando() {}, tipo: 'gasto', reintegroMonto: 0,
    movimiento: undefined, esperado: '2026-09-20', montoUnidad: 75000, moneda: 'PYG', cotizacion: 1, categoriaId: 1,
    destino: undefined, llega: 0, fecha: '2026-09-19', nota: 'Movimiento sintético', lugar: '', etiquetas: [], adjunto: undefined,
    descuento: 0, beneficioId: undefined, datosMetodoPago: cargar('src/datos/metodosPago.ts').datosMetodoPago, metodoActual: '', detallePago: '',
    db, editando: false, grupo: undefined, cuotas: 1, base: undefined, repetir: 'no', archivo: undefined, quitarAdjunto: false,
    marcarRacha: cargar('src/datos/db.ts').marcarRacha, reaccionMovimiento: () => undefined, movsTodos: [], enGuaranies: 75000,
    ajustes: { sueldoMensual: 0 }, avisar: x => avisos.push(x), t: x => x, tr: x => x, alCerrar: () => { cerrado++ },
    siguiente, elegida: undefined, nombreCategoria: () => 'Prueba', suscripcion: false, cuotaConInteres: 0,
    sumarMeses: cargar('src/datos/moneda.ts').sumarMeses, guardarConfirmacionRitual, guardarGastoGrupo, tasas,
    montoGrupo: gasto.monto, partes: gasto.partes, YO: 0, ...opciones,
  }
  const modulo = { exports: {} }
  new Function(...Object.keys(entorno), 'module', 'exports', codigo)(...Object.values(entorno), modulo, modulo.exports)
  return { guardar: modulo.exports.guardar, avisos, cerrado: () => cerrado }
}

test('editor real: fallo del adjunto revierte movimiento, regla recurrente y avance; deja formulario abierto', async () => {
  await iniciar()
  const pdf = new Blob(['%PDF-1.4 prueba'], { type: 'application/pdf' })
  const editor = editorMovimiento({ archivo: pdf, adjunto: 'preview.pdf', repetir: 'mensual' })
  const fallo = () => { throw new Error('Fallo sintético al guardar comprobante') }
  db.adjuntos.hook('creating', fallo)
  try { await editor.guardar() } finally { db.adjuntos.hook('creating').unsubscribe(fallo) }
  assert.equal(await db.movimientos.count(), 0); assert.equal(await db.rituales.count(), 0)
  assert.equal(await db.adjuntos.count(), 0); assert.equal(editor.cerrado(), 0)
  assert.match(editor.avisos.at(-1), /Fallo sintético/)
  assert.equal((await db.ajustes.get(1)).racha, 0)
})

test('editor real: doble clic crea una compra en cuotas con un solo reintegro y un solo comprobante', async () => {
  await iniciar()
  const pdf = new Blob(['%PDF-1.4 prueba'], { type: 'application/pdf' })
  const editor = editorMovimiento({ cuotas: 12, montoUnidad: 1200000, reintegroMonto: 240000, archivo: pdf, adjunto: 'preview.pdf' })
  await Promise.all([editor.guardar(), editor.guardar()])
  const lista = await db.movimientos.toArray()
  assert.equal(lista.length, 12); assert.equal(lista.reduce((s, m) => s + m.monto, 0), 1200000)
  assert.equal(lista.filter(m => m.reintegro).length, 1); assert.equal(await db.adjuntos.count(), 1)
  assert.equal(editor.cerrado(), 1); assert.equal(new Set(lista.map(m => m.grupo)).size, 1)
  validarRespaldo(await exportar())
})

test('editor real: grupo y confirmación recurrente admiten sus transacciones anidadas', async () => {
  await iniciar()
  const compartido = editorMovimiento({ grupo, montoUnidad: 760000 })
  await compartido.guardar()
  assert.equal(compartido.cerrado(), 1); assert.equal(await db.gastosGrupo.count(), 1)
  validarRespaldo(await exportar())
  await db.rituales.add(ritual)
  const recurrente = editorMovimiento({ base: { ritualId: 1, fecha: ritual.proxima }, tipo: 'transferencia', montoUnidad: 760000, destino: { id: 2 }, llega: 10000 })
  await recurrente.guardar()
  assert.equal(recurrente.cerrado(), 1); assert.equal((await db.rituales.get(1)).proxima, '2026-03-31')
  assert.equal((await db.movimientos.filter(m => m.ritualId === 1).first()).montoDestino, 10000)
  validarRespaldo(await exportar())
})

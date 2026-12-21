/** Pruebas con IndexedDB exclusivamente en memoria; nunca abre un navegador. */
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

// Ejecuta exactamente las funciones TS de producción sin generar archivos ni exigir un runner extra.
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

const { db, preparar, cargarEjemplo, exportar, importar } = cargar('src/datos/db.ts')
const { validarRespaldo, TABLAS_RESPALDO } = cargar('src/datos/respaldo.ts')
const { calcularSaldos } = cargar('src/datos/consultas.ts')
const { prepararSnapshot } = cargar('src/nube/sincronizacionPersistencia.ts')
const { FONDOS_IDS } = cargar('src/datos/tipos.ts')
const Dexie = require('dexie').default
const sinMetadata = (texto) => { const { exportado: _, version: __, ...datos } = JSON.parse(texto); return datos }
const copia = (datos) => JSON.parse(JSON.stringify(datos))

async function inicializar() {
  await preparar()
  await cargarEjemplo()
  await db.ajustes.update(1, { idioma: 'ja', animaciones: false, companeros: false })
  const movimiento = await db.movimientos.orderBy('id').first()
  const pdf = new Blob(['%PDF-1.4\nprueba de restauración\n%%EOF'], { type: 'application/pdf' })
  await db.adjuntos.add({ movimientoId: movimiento.id, datos: pdf, tipo: pdf.type })
  await db.movimientos.update(movimiento.id, { tieneAdjunto: true })
  return JSON.parse(await exportar())
}

after(async () => { await db.delete() })

test('copias de seguridad sobre base efímera', async (suite) => {
  const respaldo = await inicializar()

  await suite.test('ida y vuelta v3 conserva todas las tablas, preferencias, IDs y bytes del adjunto', async () => {
    const esperado = sinMetadata(JSON.stringify(respaldo))
    await db.metas.clear()
    await db.ajustes.update(1, { idioma: 'en', animaciones: true, companeros: true })
    assert.equal(await importar(JSON.stringify(respaldo)), respaldo.movimientos.length)
    assert.deepEqual(sinMetadata(await exportar()), esperado)
    const ajustes = await db.ajustes.get(1)
    assert.equal(ajustes.idioma, 'ja')
    assert.equal(ajustes.animaciones, false)
    assert.equal(ajustes.companeros, false)
    assert.equal(await (await db.adjuntos.toArray())[0].datos.text(), '%PDF-1.4\nprueba de restauración\n%%EOF')
  })

  const metodosPago = ['efectivo', 'qr', 'credito', 'debito', 'giro', 'otro']
  const saldosDe = (d) => calcularSaldos({
    cuentas: d.cuentas, movs: d.movimientos, deudas: d.deudas, abonos: d.abonos,
    grupos: d.grupos, gastosGrupo: d.gastosGrupo, pagosGrupo: d.pagosGrupo,
  }, { PYG: 1, ...d.ajustes[0].cotizaciones })

  for (const metodoPago of metodosPago) await suite.test(`JSON conserva ${metodoPago} en gasto y ritual sin cambiar saldos`, async () => {
    const d = copia(respaldo)
    const pago = { metodoPago, ...(metodoPago === 'otro' ? { metodoPagoDetalle: 'Vale de compra' } : {}) }
    Object.assign(d.movimientos.find(m => m.tipo === 'gasto'), pago)
    Object.assign(d.rituales.find(r => r.tipo === 'gasto'), pago)
    assert.deepEqual(saldosDe(d), saldosDe(respaldo), 'El método es metadato, no un segundo débito ni cambio de cuenta')
    await importar(JSON.stringify(d))
    const guardado = JSON.parse(await exportar())
    assert.deepEqual(sinMetadata(JSON.stringify(guardado)), sinMetadata(JSON.stringify(d)))
    assert.deepEqual(saldosDe(guardado), saldosDe(respaldo))
  })
  await importar(JSON.stringify(respaldo))

  await suite.test('mascota elegida viaja en la copia para las seis opciones y azar, sin alterar finanzas', async () => {
    for (const mascota of ['azar', 'frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']) {
      const d = copia(respaldo)
      d.ajustes[0].mascota = mascota
      await importar(JSON.stringify(d))
      assert.equal((await db.ajustes.get(1)).mascota, mascota)
      const guardado = JSON.parse(await exportar())
      assert.equal(guardado.ajustes[0].mascota, mascota)
      assert.deepEqual(sinMetadata(JSON.stringify(guardado)), sinMetadata(JSON.stringify(d)))
      assert.deepEqual(saldosDe(guardado), saldosDe(respaldo))
    }
  })
  await suite.test('copias anteriores sin mascota no inventan ni persisten una preferencia', async () => {
    const d = copia(respaldo)
    delete d.ajustes[0].mascota
    delete d.ajustes[0].mascotaOculta
    await importar(JSON.stringify(d))
    assert.equal((await db.ajustes.get(1)).mascota, undefined)
    assert.equal((await db.ajustes.get(1)).mascotaOculta, undefined)
    assert.equal('mascota' in JSON.parse(await exportar()).ajustes[0], false)
    assert.equal('mascotaOculta' in JSON.parse(await exportar()).ajustes[0], false)
  })
  await suite.test('ocultar sólo mascota se conserva en backup independientemente de los demás compañeros', async () => {
    for (const mascotaOculta of [false, true]) for (const companeros of [false, true]) {
      const d = copia(respaldo)
      Object.assign(d.ajustes[0], { mascotaOculta, companeros, mascota: 'fern' })
      await importar(JSON.stringify(d))
      const guardado = JSON.parse(await exportar())
      assert.equal((await db.ajustes.get(1)).mascotaOculta, mascotaOculta)
      assert.equal(guardado.ajustes[0].companeros, companeros)
      assert.equal(guardado.ajustes[0].mascota, 'fern')
      assert.deepEqual(sinMetadata(JSON.stringify(guardado)), sinMetadata(JSON.stringify(d)))
      assert.deepEqual(saldosDe(guardado), saldosDe(respaldo))
    }
  })
  await importar(JSON.stringify(respaldo))

  await suite.test('los diez fondos y tres modos sobreviven ida y vuelta sin alterar movimientos ni saldos', async () => {
    assert.equal(FONDOS_IDS.length, 10)
    assert.equal(new Set(FONDOS_IDS).size, 10)
    for (const fondoId of FONDOS_IDS) for (const modoFondo of ['hora', 'rotacion', 'fijo']) {
      const d = copia(respaldo)
      Object.assign(d.ajustes[0], { modoFondo, fondoId, fondoAnimado: false, animaciones: true })
      await importar(JSON.stringify(d))
      const guardado = JSON.parse(await exportar())
      assert.equal(guardado.ajustes[0].fondoId, fondoId)
      assert.equal(guardado.ajustes[0].modoFondo, modoFondo)
      assert.deepEqual(sinMetadata(JSON.stringify(guardado)), sinMetadata(JSON.stringify(d)))
      assert.deepEqual(saldosDe(guardado), saldosDe(respaldo))
    }
  })
  await suite.test('pausar el fondo es independiente de animaciones y compañeros', async () => {
    for (const fondoAnimado of [false, true]) for (const animaciones of [false, true]) for (const companeros of [false, true]) {
      const d = copia(respaldo)
      Object.assign(d.ajustes[0], { fondoAnimado, animaciones, companeros })
      await importar(JSON.stringify(d))
      assert.deepEqual(sinMetadata(await exportar()), sinMetadata(JSON.stringify(d)))
    }
  })
  await suite.test('una copia anterior no inventa preferencias de fondo ni exige id en modo fijo', async () => {
    const d = copia(respaldo)
    await importar(JSON.stringify(d))
    for (const campo of ['modoFondo', 'fondoId', 'fondoAnimado']) {
      assert.equal(Object.hasOwn((await db.ajustes.get(1)), campo), false)
      assert.equal(Object.hasOwn(JSON.parse(await exportar()).ajustes[0], campo), false)
    }
    d.ajustes[0].modoFondo = 'fijo'
    assert.doesNotThrow(() => validarRespaldo(JSON.stringify(d)))
  })
  await suite.test('snapshot de nube conserva preferencias y detecta cada cambio; rechaza valores inválidos antes de aplicarlos', async () => {
    const antes = await prepararSnapshot(JSON.stringify(respaldo))
    for (const campo of [{ modoFondo: 'rotacion' }, { fondoId: 'lago-estrellas' }, { fondoAnimado: false }]) {
      const d = copia(respaldo)
      Object.assign(d.ajustes[0], campo)
      const despues = await prepararSnapshot(JSON.stringify(d))
      assert.notEqual(despues.huella, antes.huella)
      assert.deepEqual(JSON.parse(despues.json).ajustes, d.ajustes)
    }
    for (const campo of [{ modoFondo: 'aleatorio' }, { fondoId: 'https://example.test/fondo.png' }, { fondoAnimado: 'false' }]) {
      const d = copia(respaldo)
      Object.assign(d.ajustes[0], campo)
      await assert.rejects(prepararSnapshot(JSON.stringify(d)), e => e.codigo === 'copia_invalida')
    }
  })
  await importar(JSON.stringify(respaldo))

  await suite.test('otro recorta bordes, acepta 80 caracteres y conserva las copias antiguas sin inventar método', () => {
    const d = copia(respaldo)
    for (const tabla of ['movimientos', 'rituales']) Object.assign(d[tabla].find(m => m.tipo === 'gasto'), {
      metodoPago: 'otro', metodoPagoDetalle: `  ${'á'.repeat(80)}  `,
    })
    const validado = validarRespaldo(JSON.stringify(d))
    for (const tabla of ['movimientos', 'rituales']) assert.equal(validado[tabla].find(m => m.metodoPago === 'otro').metodoPagoDetalle, 'á'.repeat(80))
    const anterior = validarRespaldo(JSON.stringify(respaldo))
    for (const tabla of ['movimientos', 'rituales']) for (const fila of anterior[tabla]) {
      assert.equal(Object.hasOwn(fila, 'metodoPago'), false)
      assert.equal(Object.hasOwn(fila, 'metodoPagoDetalle'), false)
    }
  })

  const invalidas = [
    ['archivo incompleto', () => ({ movimientos: [] })],
    ['tabla v3 ausente', (d) => { delete d.grupos; return d }],
    ['ajustes ausentes', (d) => { d.ajustes = []; return d }],
    ['ID de ajustes diferente a 1', (d) => { d.ajustes[0].id = 2; return d }],
    ['versión futura', (d) => { d.version = 4; return d }],
    ['versión mal tipada', (d) => { d.version = '3'; return d }],
    ['fila nula', (d) => { d.cuentas.push(null); return d }],
    ['ID duplicado', (d) => { d.cuentas.push(d.cuentas[0]); return d }],
    ['ID cero', (d) => { d.cuentas[0].id = 0; return d }],
    ['tipo de cuenta inexistente', (d) => { d.cuentas[0].tipo = 'desconocido'; return d }],
    ['monto negativo', (d) => { d.movimientos[0].monto = -1; return d }],
    ['monto fraccionario', (d) => { d.movimientos[0].monto = 1.1; return d }],
    ['entero inseguro', (d) => { d.movimientos[0].monto = Number.MAX_SAFE_INTEGER + 1; return d }],
    ['monto infinito serializado a null', (d) => { d.movimientos[0].monto = Infinity; return d }],
    ['fecha inexistente', (d) => { d.movimientos[0].fecha = '2026-02-31'; return d }],
    ['fecha mal formada', (d) => { d.movimientos[0].fecha = '19/09/2026'; return d }],
    ['moneda inválida', (d) => { d.cuentas[0].moneda = 'dólar'; return d }],
    ['tasa cero', (d) => { d.ajustes[0].cotizaciones.USD = 0; return d }],
    ['cuenta inexistente', (d) => { d.movimientos[0].cuentaId = 99999; return d }],
    ['categoría incompatible', (d) => { d.movimientos[0].categoriaId = d.categorias.find((c) => c.tipo === 'gasto').id; return d }],
    ['categoría con ciclo', (d) => { d.categorias[0].padreId = d.categorias[0].id; return d }],
    ['abono sin deuda', (d) => { d.abonos[0].deudaId = 99999; return d }],
    ['reintegro sin cuenta', (d) => { d.movimientos.find((m) => m.reintegro).reintegro.cuentaId = 99999; return d }],
    ['transferencia sin destino', (d) => { delete d.movimientos.find((m) => m.tipo === 'transferencia').cuentaDestinoId; return d }],
    ['transferencia misma moneda con importes diferentes', (d) => { d.movimientos.find((m) => m.tipo === 'transferencia' && m.moneda === 'PYG').montoDestino++; return d }],
    ['grupo sin persona', (d) => { d.grupos[0].miembros.push(99999); return d }],
    ['división que no suma', (d) => { d.gastosGrupo[0].partes[0].monto++; return d }],
    ['vínculo grupal roto', (d) => { d.gastosGrupo[0].movimientoId = 99999; return d }],
    ['grupo cuyo importe difiere del movimiento vinculado', (d) => { d.movimientos.find((m) => m.id === d.gastosGrupo[0].movimientoId).monto++; return d }],
    ['copia legada tras borrar movimientos dejando grupos', (d) => { d.movimientos = []; d.adjuntos = []; return d }],
    ['adjunto huérfano', (d) => { d.adjuntos[0].movimientoId = 99999; return d }],
    ['indicador sin adjunto', (d) => { d.adjuntos = []; return d }],
    ['adjunto remoto', (d) => { d.adjuntos[0].datos = 'https://example.com/comprobante.pdf'; return d }],
    ['MIME incompatible', (d) => { d.adjuntos[0].tipo = 'image/png'; return d }],
    ['MIME activo no admitido', (d) => { d.adjuntos[0].tipo = 'text/html'; d.adjuntos[0].datos = 'data:text/html;base64,PHNjcmlwdD4='; return d }],
    ['MIME de imagen inexistente', (d) => { d.adjuntos[0].tipo = 'image/no-existe'; d.adjuntos[0].datos = 'data:image/no-existe;base64,YQ=='; return d }],
    ['base64 inválido', (d) => { d.adjuntos[0].datos = 'data:application/pdf;base64,%%%'; return d }],
    ['preferencia visual inválida', (d) => { d.ajustes[0].animaciones = 'false'; return d }],
    ...['desconocida', '', null, 123].map(mascota => [`mascota inválida ${JSON.stringify(mascota)}`, d => { d.ajustes[0].mascota = mascota; return d }]),
    ...['true', 1, null, {}].map(valor => [`visibilidad de mascota inválida ${JSON.stringify(valor)}`, d => { d.ajustes[0].mascotaOculta = valor; return d }]),
    ...['aleatorio', '', null, 123, {}].map(valor => [`modo de fondo inválido ${JSON.stringify(valor)}`, d => { d.ajustes[0].modoFondo = valor; return d }]),
    ...['desconocido', 'https://example.test/fondo.png', '', null, 123, {}].map(valor => [`paisaje inválido ${JSON.stringify(valor)}`, d => { d.ajustes[0].fondoId = valor; return d }]),
    ...['false', 0, null, {}].map(valor => [`animación de fondo inválida ${JSON.stringify(valor)}`, d => { d.ajustes[0].fondoAnimado = valor; return d }]),
    ...['movimientos', 'rituales'].flatMap(tabla => [
      ['método desconocido', { metodoPago: 'transferencia' }],
      ['método vacío', { metodoPago: '' }],
      ['método de tipo incorrecto', { metodoPago: 1 }],
      ['método null', { metodoPago: null }],
      ['otro sin detalle', { metodoPago: 'otro' }],
      ['otro con detalle vacío', { metodoPago: 'otro', metodoPagoDetalle: '' }],
      ['otro con detalle en blanco', { metodoPago: 'otro', metodoPagoDetalle: ' \t ' }],
      ['otro con detalle demasiado largo', { metodoPago: 'otro', metodoPagoDetalle: 'x'.repeat(81) }],
      ['otro con detalle no textual', { metodoPago: 'otro', metodoPagoDetalle: 42 }],
      ['detalle sin método', { metodoPagoDetalle: 'Vale' }],
      ['detalle con QR', { metodoPago: 'qr', metodoPagoDetalle: 'Vale' }],
      ['detalle vacío con efectivo', { metodoPago: 'efectivo', metodoPagoDetalle: '' }],
    ].map(([caso, campos]) => [`${tabla}: ${caso}`, d => { Object.assign(d[tabla].find(m => m.tipo === 'gasto'), campos); return d }])),
    ...['movimientos', 'rituales'].map(tabla => [`${tabla}: método en ingreso`, d => {
      d[tabla].find(m => m.tipo === 'ingreso').metodoPago = 'efectivo'
      return d
    }]),
    ['método de pago en transferencia', d => { d.movimientos.find(m => m.tipo === 'transferencia').metodoPago = 'giro'; return d }],
    ['método de pago en ritual de transferencia', d => {
      const r = d.rituales.find(m => m.tipo === 'gasto')
      Object.assign(r, { tipo: 'transferencia', categoriaId: 0, cuentaDestinoId: d.cuentas.find(c => c.id !== r.cuentaId).id, metodoPago: 'giro' })
      return d
    }],
  ]

  const fetchOriginal = globalThis.fetch
  let solicitudes = 0
  globalThis.fetch = async () => { solicitudes++; throw new Error('La restauración no debe usar la red') }
  try {
    for (const [nombre, cambiar] of invalidas) await suite.test(`rechaza ${nombre} sin modificar ninguna tabla`, async () => {
      const antes = sinMetadata(await exportar())
      await assert.rejects(importar(JSON.stringify(cambiar(copia(respaldo)))))
      assert.deepEqual(sinMetadata(await exportar()), antes)
    })
    await suite.test('JSON corrupto y adjuntos remotos no provocan solicitudes', async () => {
      await assert.rejects(importar('{'))
      assert.equal(solicitudes, 0)
    })
  } finally { globalThis.fetch = fetchOriginal }

  await suite.test('acepta vínculos históricos con promociones o rituales eliminados', () => {
    const d = copia(respaldo)
    d.rituales = []
    d.beneficios = []
    d.movimientos[0].ritualId = 12345
    assert.equal(validarRespaldo(JSON.stringify(d)).movimientos[0].ritualId, 12345)
  })

  function legado(version) {
    const d = { version, exportado: respaldo.exportado, cuentas: copia(respaldo.cuentas), categorias: copia(respaldo.categorias).map(({ padreId: _, ...c }) => c), movimientos: [copia(respaldo.movimientos[0])], metas: copia(respaldo.metas), ajustes: copia(respaldo.ajustes) }
    delete d.movimientos[0].tieneAdjunto
    delete d.ajustes[0].cotizaciones
    delete d.ajustes[0].monedas
    delete d.ajustes[0].monedaSecundaria
    delete d.ajustes[0].idioma
    delete d.ajustes[0].animaciones
    delete d.ajustes[0].companeros
    d.ajustes[0].cotizacionUSD = 7600
    if (version === 1) for (const c of d.cuentas) { delete c.tipo; delete c.enTotal; delete c.archivada }
    else Object.assign(d, { rituales: copia(respaldo.rituales), deudas: copia(respaldo.deudas), abonos: copia(respaldo.abonos), adjuntos: copia(respaldo.adjuntos) })
    return d
  }

  for (const version of [1, 2]) await suite.test(`restaura copia v${version} con tablas históricas y defaults explícitos`, async () => {
    const d = legado(version)
    assert.equal(await importar(JSON.stringify(d)), 1)
    const a = await db.ajustes.get(1)
    assert.deepEqual(a.cotizaciones, { USD: 7600 })
    assert.equal(a.idioma, 'es')
    assert.equal(a.animaciones, true)
    assert.equal(a.companeros, true)
    assert.equal(await db.grupos.count(), 0)
    assert.equal(await db.movimientos.count(), 1)
    assert.equal((await db.cuentas.toArray()).every((c) => c.tipo && typeof c.enTotal === 'boolean'), true)
    assert.equal((await db.movimientos.toArray()).every(m => m.metodoPago === undefined && m.metodoPagoDetalle === undefined), true)
    await importar(JSON.stringify(respaldo))
  })

  await suite.test('si una escritura falla tras limpiar, la transacción recupera todas las tablas originales', async () => {
    const antes = sinMetadata(await exportar())
    const d = copia(respaldo)
    d.movimientos[0].nota = 'FALLAR PRUEBA'
    const fallar = (_id, fila) => { if (fila.nota === 'FALLAR PRUEBA') throw new Error('Fallo de escritura simulado') }
    db.movimientos.hook('creating', fallar)
    try { await assert.rejects(importar(JSON.stringify(d)), /Fallo de escritura simulado/) }
    finally { db.movimientos.hook('creating').unsubscribe(fallar) }
    assert.deepEqual(sinMetadata(await exportar()), antes)
  })

  await suite.test('exporta las 14 tablas dentro de una misma transacción de lectura', async () => {
    let observada
    const observar = (fila) => { observada = Dexie.currentTransaction; return fila }
    db.cuentas.hook('reading', observar)
    try { await exportar() } finally { db.cuentas.hook('reading').unsubscribe(observar) }
    assert.ok(observada)
    assert.equal(observada.mode, 'readonly')
    assert.deepEqual([...observada.storeNames].sort(), [...TABLAS_RESPALDO].sort())
  })
})

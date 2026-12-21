import Dexie, { type Table } from 'dexie'
import { YO } from './tipos'
import type {
  Abono, Adjunto, Ajustes, Beneficio, Categoria, Cuenta, Deuda, GastoGrupo, Grupo, Meta, Movimiento,
  PagoGrupo, Persona, Ritual, TipoCuenta,
} from './tipos'
import { hoy, sumarDias, sumarMeses } from './moneda'
import { TABLAS_RESPALDO, validarRespaldo } from './respaldo'
import { nombreBase } from '../preview/entorno'
import { instalarCatalogoCategorias } from './catalogoCategorias'
import { nombreBaseUsuario } from './identidadBase'

export class SkywardDB extends Dexie {
  cuentas!: Table<Cuenta, number>
  categorias!: Table<Categoria, number>
  movimientos!: Table<Movimiento, number>
  metas!: Table<Meta, number>
  ajustes!: Table<Ajustes, number>
  rituales!: Table<Ritual, number>
  deudas!: Table<Deuda, number>
  abonos!: Table<Abono, number>
  adjuntos!: Table<Adjunto, number>
  beneficios!: Table<Beneficio, number>
  personas!: Table<Persona, number>
  grupos!: Table<Grupo, number>
  gastosGrupo!: Table<GastoGrupo, number>
  pagosGrupo!: Table<PagoGrupo, number>

  constructor(nombre = nombreBase()) {
    super(nombre)
    this.version(1).stores({
      cuentas: '++id, orden',
      categorias: '++id, tipo, orden',
      movimientos: '++id, fecha, tipo, categoriaId, cuentaId',
      metas: '++id',
      ajustes: '++id',
    })
    // v2: transferencias, recurrentes, deudas, cuotas, etiquetas y comprobantes.
    this.version(2).stores({
      cuentas: '++id, orden',
      categorias: '++id, tipo, orden, padreId',
      movimientos: '++id, fecha, tipo, categoriaId, cuentaId, cuentaDestinoId, ritualId, grupo, *etiquetas',
      metas: '++id',
      ajustes: '++id',
      rituales: '++id, proxima',
      deudas: '++id, persona',
      abonos: '++id, deudaId',
      adjuntos: '++id, movimientoId',
    }).upgrade(async (tx) => {
      await tx.table('cuentas').toCollection().modify((c: Cuenta) => {
        c.tipo = c.tipo ?? tipoPorNombre(c.nombre, c.moneda)
        c.enTotal = c.enTotal ?? true
        c.archivada = c.archivada ?? false
      })
      // categorías nuevas de fábrica, sin tocar las que ya existen
      const cats = tx.table('categorias')
      const actuales: Categoria[] = await cats.toArray()
      if (actuales.length === 0) return
      const faltan = CATEGORIAS.filter((c) => !actuales.some((a) => a.mote === c.mote && a.tipo === c.tipo))
      await cats.bulkAdd(faltan.map((c) => ({ ...c, orden: c.orden + 100 })))
      await agregarSubcategorias(cats as Table<Categoria, number>)
    })
    // v3: varias monedas, beneficios de tarjeta y gastos compartidos.
    this.version(3).stores({
      beneficios: '++id, cuentaId',
      personas: '++id, nombre',
      grupos: '++id',
      gastosGrupo: '++id, grupoId, movimientoId',
      pagosGrupo: '++id, grupoId',
    }).upgrade(async (tx) => {
      await tx.table('ajustes').toCollection().modify(completarAjustes)
      const cats = tx.table('categorias')
      const hay = await cats.filter((c: Categoria) => c.mote === 'Reintegros').count()
      if (!hay && (await cats.count()) > 0) {
        await cats.add({ nombre: 'Reintegros y reembolsos', mote: 'Reintegros', icono: 'sparkle', tipo: 'ingreso', limite: 0, orden: 50 })
      }
    })
  }
}

/** Las versiones viejas guardaban solo la cotización del dólar. */
function completarAjustes(a: Ajustes) {
  a.cotizaciones = a.cotizaciones ?? { USD: a.cotizacionUSD ?? 7600 }
  a.monedas = a.monedas ?? ['USD']
  a.monedaSecundaria = a.monedaSecundaria ?? 'USD'
}

function tipoPorNombre(nombre: string, moneda: string): TipoCuenta {
  const n = nombre.toLowerCase()
  if (n.includes('efectivo')) return 'efectivo'
  if (n.includes('tarjeta')) return 'tarjeta'
  if (moneda === 'USD') return 'ahorro'
  return 'banco'
}

export let db = new SkywardDB()
let identidadConfigurada: string | undefined

/** Sólo se llama antes de montar la app, con el id verificado de la sesión. */
export function configurarBaseUsuario(usuarioId: string, projectURL: string) {
  const nombre = nombreBaseUsuario(usuarioId, projectURL)
  if (identidadConfigurada && identidadConfigurada !== nombre) throw new Error('Recargá la página para abrir otra cuenta.')
  identidadConfigurada = nombre
  if (db.name !== nombre) { db.close(); db = new SkywardDB(nombre) }
  return db
}

/** No elimina datos: impide que callbacks de una sesión cerrada reabran su base. */
export function cerrarBaseUsuario() { if (identidadConfigurada) db.close() }

/** Captura la instancia antes de leer un archivo; nunca hereda un cambio de cuenta. */
export async function importarArchivoEnBase(archivo: Pick<File, 'text'>, base = db): Promise<number> {
  const json = await archivo.text()
  if (base !== db || !base.isOpen()) throw new Error('La cuenta cambió. Volvé a abrir el archivo desde tu cuenta.')
  return importar(json, base)
}

/** Categorías del mundo de Frieren. El mote es el nombre que se muestra grande. */
const CATEGORIAS: Omit<Categoria, 'id'>[] = [
  { nombre: 'Comida y súper', mote: 'Provisiones', icono: 'coin', tipo: 'gasto', limite: 1_200_000, orden: 1 },
  { nombre: 'Alquiler y servicios', mote: 'Refugio', icono: 'grimoire', tipo: 'gasto', limite: 1_450_000, orden: 2 },
  { nombre: 'Nafta y transporte', mote: 'Viaje', icono: 'hourglass', tipo: 'gasto', limite: 500_000, orden: 3 },
  { nombre: 'Salud y farmacia', mote: 'Pociones', icono: 'potion', tipo: 'gasto', limite: 300_000, orden: 4 },
  { nombre: 'Ocio y caprichos', mote: 'Magia inútil', icono: 'sparkle', tipo: 'gasto', limite: 450_000, orden: 5 },
  { nombre: 'Suscripciones', mote: 'Pactos', icono: 'staff', tipo: 'gasto', limite: 250_000, orden: 6 },
  { nombre: 'Ropa', mote: 'Manto', icono: 'flower', tipo: 'gasto', limite: 0, orden: 7 },
  { nombre: 'Regalos', mote: 'Ofrendas', icono: 'scale', tipo: 'gasto', limite: 0, orden: 8 },
  { nombre: 'Educación', mote: 'Estudios', icono: 'grimoire', tipo: 'gasto', limite: 0, orden: 9 },
  { nombre: 'Intereses y comisiones', mote: 'Tributo', icono: 'scale', tipo: 'gasto', limite: 0, orden: 10 },
  { nombre: 'Sueldo', mote: 'El sueldo', icono: 'staff', tipo: 'ingreso', limite: 0, orden: 1 },
  { nombre: 'Freelance', mote: 'Encargos', icono: 'grimoire', tipo: 'ingreso', limite: 0, orden: 2 },
  { nombre: 'Aguinaldo', mote: 'Aguinaldo', icono: 'flower', tipo: 'ingreso', limite: 0, orden: 3 },
  { nombre: 'Reintegros y reembolsos', mote: 'Reintegros', icono: 'sparkle', tipo: 'ingreso', limite: 0, orden: 4 },
  { nombre: 'Otros ingresos', mote: 'Hallazgos', icono: 'sparkle', tipo: 'ingreso', limite: 0, orden: 5 },
]

/** Subcategorías que vienen de fábrica, colgadas de su categoría por el mote. */
const SUBCATEGORIAS: Record<string, [string, string][]> = {
  Provisiones: [['Supermercado', 'Súper'], ['Delivery', 'Delivery'], ['Restaurante', 'Taberna']],
  Refugio: [['Alquiler', 'Alquiler'], ['Luz (ANDE)', 'Luz'], ['Agua', 'Agua'], ['Internet y teléfono', 'Internet']],
  Viaje: [['Combustible', 'Nafta'], ['Bolt / Uber', 'Carruaje'], ['Colectivo', 'Colectivo']],
}

const CUENTAS: Omit<Cuenta, 'id'>[] = [
  { nombre: 'Efectivo', moneda: 'PYG', saldoInicial: 0, icono: 'coin', orden: 1, tipo: 'efectivo', enTotal: true, archivada: false },
  { nombre: 'Banco', moneda: 'PYG', saldoInicial: 0, icono: 'grimoire', orden: 2, tipo: 'banco', enTotal: true, archivada: false },
  { nombre: 'Dólares', moneda: 'USD', saldoInicial: 0, icono: 'potion', orden: 3, tipo: 'ahorro', enTotal: true, archivada: false },
]

/** Deja la base usable la primera vez que se abre la app. */
export async function preparar(base = db): Promise<void> {
  await base.open()
  // The full seed is serialized too: opening two fresh tabs must not duplicate
  // settings or initial accounts while they wait for the catalogue installation.
  await base.transaction('rw', base.ajustes, base.categorias, base.cuentas, async () => {
    if ((await base.ajustes.count()) === 0) {
      await base.ajustes.add({
        sueldoMensual: 4_800_000,
        horasPorMes: 160,
        cotizaciones: { USD: 7_600 },
        monedas: ['USD'],
        monedaSecundaria: 'USD',
        ultimoRegistro: '',
        racha: 0,
        tema: 'auto',
        idioma: 'es',
        animaciones: true,
        companeros: true,
      })
    }
    await instalarCatalogoCategorias(base.categorias)
    if ((await base.cuentas.count()) === 0) await base.cuentas.bulkAdd(CUENTAS as Cuenta[])
  })
}

async function agregarSubcategorias(tabla: Table<Categoria, number>) {
  const cats = await tabla.toArray()
  if (cats.some((c) => c.padreId)) return
  const nuevas: Categoria[] = []
  for (const [mote, hijas] of Object.entries(SUBCATEGORIAS)) {
    const padre = cats.find((c) => c.mote === mote && !c.padreId)
    if (!padre) continue
    hijas.forEach(([nombre, sub], i) => nuevas.push({
      nombre, mote: sub, icono: padre.icono, tipo: padre.tipo, limite: 0, orden: i + 1, padreId: padre.id,
    }))
  }
  await tabla.bulkAdd(nuevas)
}

/** Suma un día a la racha si es el primer movimiento del día. */
export async function marcarRacha(): Promise<void> {
  const a = await db.ajustes.get(1)
  if (!a) return
  const dia = hoy()
  if (a.ultimoRegistro === dia) return
  await db.ajustes.update(1, {
    ultimoRegistro: dia,
    racha: a.ultimoRegistro === sumarDias(dia, -1) ? a.racha + 1 : 1,
  })
}

/** Borra un movimiento con su comprobante. Devuelve lo borrado, para poder deshacer. */
export async function borrarMovimientos(ids: number[]): Promise<{ movs: Movimiento[]; adjuntos: Adjunto[] }> {
  return db.transaction('rw', db.movimientos, db.adjuntos, async () => {
    const movs = (await db.movimientos.bulkGet(ids)).filter(Boolean) as Movimiento[]
    const adjuntos = await db.adjuntos.where('movimientoId').anyOf(ids).toArray()
    await db.adjuntos.where('movimientoId').anyOf(ids).delete()
    await db.movimientos.bulkDelete(ids)
    return { movs, adjuntos }
  })
}

export async function restaurarMovimientos(b: { movs: Movimiento[]; adjuntos: Adjunto[] }) {
  await db.transaction('rw', db.movimientos, db.adjuntos, async () => {
    await db.movimientos.bulkPut(b.movs)
    await db.adjuntos.bulkPut(b.adjuntos)
  })
}

async function blobATexto(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binario = ''
  for (let i = 0; i < bytes.length; i += 32768) binario += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binario)}`
}

export async function exportar(base = db): Promise<string> {
  // Todas las tablas provienen de la misma instantánea. La conversión de blobs
  // ocurre después: esperar APIs ajenas a IndexedDB dentro cerraría la transacción.
  const datos = await base.transaction('r', TABLAS_RESPALDO.map((tabla) => base.table(tabla)), async () => {
    const filas = await Promise.all(TABLAS_RESPALDO.map(async (tabla) => [tabla, await base.table(tabla).toArray()] as const))
    return { version: 3, exportado: new Date().toISOString(), ...Object.fromEntries(filas) } as Record<string, unknown>
  })
  const adj = datos.adjuntos as Adjunto[]
  datos.adjuntos = await Promise.all(adj.map(async (a) => ({ ...a, datos: await blobATexto(a.datos) })))
  return JSON.stringify(datos, null, 2)
}

export async function importar(json: string, base = db): Promise<number> {
  const datos = validarRespaldo(json)
  await base.transaction('rw', TABLAS_RESPALDO.map((tabla) => base.table(tabla)), async () => {
    for (const tabla of TABLAS_RESPALDO) await base.table(tabla).clear()
    for (const tabla of TABLAS_RESPALDO) await base.table(tabla).bulkAdd(datos[tabla])
  })
  return datos.movimientos.length
}

/** Movimientos de ejemplo, para poder mirar la app antes de cargar nada propio. */
export async function cargarEjemplo(gruposPrecargados?: typeof import('./grupos')): Promise<void> {
  const cats = await db.categorias.toArray()
  const cuentas = await db.cuentas.toArray()
  const clavesEjemplo: Record<string, string> = {
    Provisiones: 'alimentacion', Viaje: 'vehiculo', 'Magia inútil': 'ocio', 'El sueldo': 'sueldos',
    Encargos: 'honorarios', Alquiler: 'vivienda-1', 'Súper': 'alimentacion-1', Delivery: 'restaurantes-3',
    Nafta: 'vehiculo-1', Carruaje: 'transporte-2', Pociones: 'salud', Luz: 'servicios-1',
    Taberna: 'restaurantes', Pactos: 'streaming',
  }
  const idDe = (mote: string) => {
    const categoria = cats.find(c => c.catalogoId === clavesEjemplo[mote]) ?? cats.find(c => c.mote === mote)
    if (!categoria?.id) throw new Error(`Falta la categoría de ejemplo: ${mote}`)
    return categoria.id
  }
  const efectivo = cuentas.find((c) => c.tipo === 'efectivo')?.id ?? 1
  const banco = cuentas.find((c) => c.tipo === 'banco')?.id ?? 2
  const dolares = cuentas.find((c) => c.moneda === 'USD')?.id ?? 3
  const dia = (n: number) => sumarDias(hoy(), -n)
  const base = { moneda: 'PYG' as const, cotizacion: 7600, nota: '', creado: Date.now() }

  let tarjeta = cuentas.find((c) => c.tipo === 'tarjeta')?.id
  if (!tarjeta) {
    tarjeta = await db.cuentas.add({
      nombre: 'Tarjeta de crédito', moneda: 'PYG', saldoInicial: 0, icono: 'scale', orden: 4,
      tipo: 'tarjeta', enTotal: true, archivada: false, limite: 8_000_000, diaCierre: 20, diaVencimiento: 5,
    })
  }

  // una promo de la tarjeta, el mismo día de la semana que la compra grande en el súper
  const diaCompra = new Date(dia(4) + 'T12:00').getDay()
  let beneficioId = (await db.beneficios.toArray())[0]?.id
  if (!beneficioId) {
    beneficioId = await db.beneficios.add({
      nombre: 'Súper con la tarjeta', cuentaId: tarjeta, tipo: 'reintegro', porcentaje: 20, tope: 150_000,
      dias: [diaCompra], categoriaIds: [idDe('Provisiones')], lugares: [], diasAcreditacion: 30, activo: true,
    })
    await db.beneficios.add({
      nombre: 'Nafta los lunes', tipo: 'descuento', porcentaje: 10, tope: 0, dias: [1],
      categoriaIds: [idDe('Viaje')], lugares: ['petropar', 'copetrol'], activo: true,
    })
  }

  // una compra en tres cuotas: una ya pasó, las otras dos vienen
  const grupo = 'ejemplo-' + Date.now()
  const cuotas: Movimiento[] = [0, 1, 2].map((i) => ({
    ...base, tipo: 'gasto', monto: 900_000, cuentaId: tarjeta!, categoriaId: idDe('Magia inútil'),
    fecha: sumarMeses(dia(10), i - 1), nota: 'Monitor nuevo', lugar: 'Nissei', grupo, cuota: { n: i + 1, de: 3 },
  }))

  await db.movimientos.bulkAdd([
    { ...base, tipo: 'ingreso', monto: 4_800_000, cuentaId: banco, categoriaId: idDe('El sueldo'), fecha: dia(9), nota: 'Sueldo del mes', lugar: 'La empresa' },
    { ...base, tipo: 'ingreso', monto: 950_000, cuentaId: banco, categoriaId: idDe('Encargos'), fecha: dia(1), nota: 'Landing page', etiquetas: ['trabajo'] },
    { ...base, tipo: 'gasto', monto: 1_450_000, cuentaId: banco, categoriaId: idDe('Alquiler'), fecha: dia(8), nota: 'Alquiler' },
    { ...base, tipo: 'gasto', monto: 385_000, cuentaId: efectivo, categoriaId: idDe('Súper'), fecha: dia(0), nota: '', lugar: 'Salemma' },
    {
      ...base, tipo: 'gasto', monto: 420_000, cuentaId: tarjeta, categoriaId: idDe('Súper'), fecha: dia(4), nota: 'Compra grande', lugar: 'Biggie',
      beneficioId, reintegro: { monto: 84_000, estado: 'pendiente', esperado: sumarDias(dia(4), 30), cuentaId: tarjeta },
    },
    { ...base, tipo: 'gasto', monto: 95_000, cuentaId: efectivo, categoriaId: idDe('Delivery'), fecha: dia(3), nota: 'Pizza', lugar: 'Monalisa' },
    { ...base, tipo: 'gasto', monto: 220_000, cuentaId: efectivo, categoriaId: idDe('Nafta'), fecha: dia(2), nota: '', lugar: 'Petropar' },
    { ...base, tipo: 'gasto', monto: 45_000, cuentaId: banco, categoriaId: idDe('Carruaje'), fecha: dia(6), nota: '' },
    { ...base, tipo: 'gasto', monto: 185_000, cuentaId: efectivo, categoriaId: idDe('Pociones'), fecha: dia(5), nota: 'Farmacia', lugar: 'Punto Farma' },
    { ...base, tipo: 'gasto', monto: 210_000, cuentaId: banco, categoriaId: idDe('Luz'), fecha: dia(7), nota: '' },
    { ...base, tipo: 'gasto', monto: 175_000, cuentaId: banco, categoriaId: idDe('Taberna'), fecha: dia(2), nota: 'Cumple de Mati', etiquetas: ['amigos'] },
    { ...base, tipo: 'transferencia', monto: 500_000, cuentaId: banco, categoriaId: 0, cuentaDestinoId: efectivo, montoDestino: 500_000, fecha: dia(8), nota: 'Cajero' },
    { ...base, tipo: 'transferencia', monto: 760_000, cuentaId: banco, categoriaId: 0, cuentaDestinoId: dolares, montoDestino: 10_000, fecha: dia(6), nota: 'Compra de dólares' },
    ...cuotas,
  ] as Movimiento[])

  if ((await db.rituales.count()) === 0) {
    const mes = (dia: number) => sumarMeses(hoy().slice(0, 7) + '-01', 1, dia)
    await db.rituales.bulkAdd([
      { nombre: 'Netflix', tipo: 'gasto', monto: 59_000, moneda: 'PYG', cuentaId: tarjeta!, categoriaId: idDe('Pactos'), frecuencia: 'mensual', cada: 1, proxima: sumarDias(hoy(), 3), modo: 'auto', suscripcion: true, activo: true },
      { nombre: 'Spotify', tipo: 'gasto', monto: 29_000, moneda: 'PYG', cuentaId: tarjeta!, categoriaId: idDe('Pactos'), frecuencia: 'mensual', cada: 1, proxima: sumarDias(hoy(), 12), modo: 'auto', suscripcion: true, activo: true },
      { nombre: 'Alquiler', tipo: 'gasto', monto: 1_450_000, moneda: 'PYG', cuentaId: banco, categoriaId: idDe('Alquiler'), frecuencia: 'mensual', cada: 1, proxima: mes(1), modo: 'aviso', suscripcion: false, activo: true },
      { nombre: 'Sueldo', tipo: 'ingreso', monto: 4_800_000, moneda: 'PYG', cuentaId: banco, categoriaId: idDe('El sueldo'), frecuencia: 'mensual', cada: 1, proxima: mes(1), modo: 'aviso', suscripcion: false, activo: true },
    ] as Ritual[])
  }

  if ((await db.deudas.count()) === 0) {
    const d1 = await db.deudas.add({ persona: 'Mati', sentido: 'meDeben', monto: 300_000, moneda: 'PYG', fecha: dia(12), vence: sumarDias(hoy(), 10), nota: 'Entradas del recital', cuentaId: banco, saldada: false })
    await db.abonos.add({ deudaId: d1, fecha: dia(3), monto: 100_000, cuentaId: efectivo })
    await db.deudas.add({ persona: 'Mamá', sentido: 'debo', monto: 1_000_000, moneda: 'PYG', fecha: dia(20), nota: 'Para el seguro del auto', saldada: false })
  }

  if ((await db.grupos.count()) === 0) {
    const { guardarGastoGrupo, personaPorNombre, repartir } = gruposPrecargados ?? await import('./grupos')
    const mati = await personaPorNombre('Mati')
    const ana = await personaPorNombre('Ana')
    const tasas = { PYG: 1, USD: 7600 }
    const grupoId = await db.grupos.add({
      nombre: 'Finde en San Ber', icono: 'flower', miembros: [YO, mati, ana], moneda: 'PYG', archivado: false, creado: Date.now(),
    })
    const entreTodos = (total: number) => repartir(total, 'iguales', [YO, mati, ana].map((personaId) => ({ personaId, valor: 1 })))
    await guardarGastoGrupo({
      grupoId, descripcion: 'Casa por el finde', fecha: dia(6), monto: 900_000, pagoId: YO, modo: 'iguales',
      partes: entreTodos(900_000), categoriaId: idDe('Magia inútil'),
    }, { cuentaId: banco, tasas })
    await guardarGastoGrupo({
      grupoId, descripcion: 'Súper y carne', fecha: dia(5), monto: 450_000, pagoId: mati, modo: 'iguales',
      partes: entreTodos(450_000), categoriaId: idDe('Provisiones'),
    }, { tasas })
    await guardarGastoGrupo({
      grupoId, descripcion: 'Nafta', fecha: dia(5), monto: 240_000, pagoId: ana, modo: 'iguales',
      partes: repartir(240_000, 'iguales', [mati, ana].map((personaId) => ({ personaId, valor: 1 }))),
    }, { tasas })
    await db.pagosGrupo.add({ grupoId, deId: ana, aId: YO, monto: 150_000, fecha: dia(2), cuentaId: efectivo })
  }

  if ((await db.metas.count()) === 0) {
    await db.metas.bulkAdd([
      { nombre: 'Viaje al norte', objetivo: 15_000_000, moneda: 'PYG', acumulado: 5_400_000, icono: 'flower', fechaObjetivo: sumarMeses(hoy(), 8) },
      { nombre: 'Fondo de emergencia', objetivo: 12_000_000, moneda: 'PYG', acumulado: 7_900_000, icono: 'potion' },
      { nombre: 'Notebook nueva', objetivo: 110_000, moneda: 'USD', acumulado: 34_000, icono: 'grimoire' },
    ] as Meta[])
  }
}

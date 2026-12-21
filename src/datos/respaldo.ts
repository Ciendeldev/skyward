import { t } from '../i18n'
import { METODOS_PAGO } from './metodosPago'
import { FONDOS_IDS } from './tipos'
import type { Abono, Adjunto, Ajustes, Beneficio, Categoria, Cuenta, Deuda, GastoGrupo, Grupo, Meta, Movimiento, PagoGrupo, Persona, Ritual } from './tipos'

export const TABLAS_RESPALDO = ['cuentas', 'categorias', 'movimientos', 'metas', 'ajustes', 'rituales', 'deudas', 'abonos', 'beneficios', 'personas', 'grupos', 'gastosGrupo', 'pagosGrupo', 'adjuntos'] as const
type Tabla = typeof TABLAS_RESPALDO[number]
type Fila = Record<string, unknown>
type Regla = (valor: unknown, ruta: string) => void

export interface RespaldoValidado {
  cuentas: Cuenta[]; categorias: Categoria[]; movimientos: Movimiento[]; metas: Meta[]; ajustes: Ajustes[]
  rituales: Ritual[]; deudas: Deuda[]; abonos: Abono[]; beneficios: Beneficio[]; personas: Persona[]
  grupos: Grupo[]; gastosGrupo: GastoGrupo[]; pagosGrupo: PagoGrupo[]; adjuntos: Adjunto[]
}

const VERSION_TABLA: Record<Tabla, number> = {
  cuentas: 1, categorias: 1, movimientos: 1, metas: 1, ajustes: 1,
  rituales: 2, deudas: 2, abonos: 2, adjuntos: 2,
  beneficios: 3, personas: 3, grupos: 3, gastosGrupo: 3, pagosGrupo: 3,
}

function error(ruta: string): never {
  throw new Error(t('La copia no es válida ({detalle}). No se modificó ningún dato.', { detalle: ruta }))
}

function objeto(v: unknown, ruta: string): Fila {
  if (!v || typeof v !== 'object' || Array.isArray(v)) error(ruta)
  return v as Fila
}

const texto: Regla = (v, ruta) => { if (typeof v !== 'string') error(ruta) }
const nombre: Regla = (v, ruta) => { texto(v, ruta); if (!(v as string).trim()) error(ruta) }
const bool: Regla = (v, ruta) => { if (typeof v !== 'boolean') error(ruta) }
const numero = (min: number, max = Number.MAX_SAFE_INTEGER): Regla => (v, ruta) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) error(ruta)
}
const entero = (min = 0, max = Number.MAX_SAFE_INTEGER): Regla => (v, ruta) => {
  numero(min, max)(v, ruta)
  if (!Number.isSafeInteger(v)) error(ruta)
}
const id = entero(1)
const monto = entero()
const unoDe = (...valores: unknown[]): Regla => (v, ruta) => { if (!valores.includes(v)) error(ruta) }
const opcional = (regla: Regla): Regla => (v, ruta) => { if (v !== undefined) regla(v, ruta) }
const moneda: Regla = (v, ruta) => { if (typeof v !== 'string' || !/^[A-Z]{3}$/.test(v)) error(ruta) }
const fecha: Regla = (v, ruta) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) error(ruta)
  const [a, m, d] = (v as string).split('-').map(Number)
  const real = new Date(0)
  real.setUTCFullYear(a, m - 1, d)
  if (a < 1 || real.getUTCFullYear() !== a || real.getUTCMonth() !== m - 1 || real.getUTCDate() !== d) error(ruta)
}
const lista = (regla: Regla, unica = false): Regla => (v, ruta) => {
  if (!Array.isArray(v)) error(ruta)
  const valores = v as unknown[]
  valores.forEach((x, i) => regla(x, `${ruta}[${i}]`))
  if (unica && new Set(valores).size !== valores.length) error(ruta)
}
function campos(fila: Fila, esquema: Record<string, Regla>, ruta: string) {
  for (const [campo, regla] of Object.entries(esquema)) regla(fila[campo], `${ruta}.${campo}`)
}

const tipoMovimiento = unoDe('gasto', 'ingreso', 'transferencia')
const categoriaMovimiento = entero()
const metodoPago = unoDe(...METODOS_PAGO)
const comunesMovimiento = {
  tipo: tipoMovimiento, monto, moneda, cuentaId: entero(), categoriaId: categoriaMovimiento,
  metodoPago: opcional(metodoPago), metodoPagoDetalle: opcional(texto),
}
const ajustesSaldo: Regla = (v, ruta) => {
  const vistos = new Set<string>()
  lista((valor, posicion) => {
    const ajuste = objeto(valor, posicion)
    campos(ajuste, { id: nombre, fecha, importe: entero(-Number.MAX_SAFE_INTEGER) }, posicion)
    if (ajuste.importe === 0 || vistos.has(ajuste.id as string)) error(posicion)
    vistos.add(ajuste.id as string)
  })(v, ruta)
}
const esquemas: Record<Tabla, Record<string, Regla>> = {
  cuentas: { nombre, moneda, saldoInicial: entero(-Number.MAX_SAFE_INTEGER), ajustesSaldo: opcional(ajustesSaldo), icono: nombre, orden: entero(), tipo: unoDe('efectivo', 'banco', 'tarjeta', 'billetera', 'ahorro', 'inversion'), proveedorId: opcional(nombre), instrumento: opcional(unoDe('prepago', 'debito', 'credito', 'billetera', 'cuenta', 'cooperativa')), enTotal: bool, archivada: bool, limite: opcional(monto), diaCierre: opcional(entero(1, 31)), diaVencimiento: opcional(entero(1, 31)), tasaAnual: opcional(numero(0)) },
  categorias: { nombre, mote: nombre, icono: nombre, catalogoId: opcional(nombre), tipo: unoDe('gasto', 'ingreso'), limite: monto, orden: entero(), padreId: opcional(id), archivada: opcional(bool) },
  movimientos: { ...comunesMovimiento, cotizacion: numero(Number.MIN_VALUE), fecha, nota: texto, creado: entero(), cuentaDestinoId: opcional(id), montoDestino: opcional(monto), lugar: opcional(texto), etiquetas: opcional(lista(texto)), ritualId: opcional(id), grupo: opcional(nombre), tieneAdjunto: opcional(bool), descuento: opcional(monto), beneficioId: opcional(id), miParte: opcional(monto), gastoGrupoId: opcional(id),
    cuota: opcional((v, ruta) => { const c = objeto(v, ruta); campos(c, { n: id, de: id }, ruta); if ((c.n as number) > (c.de as number)) error(ruta) }),
    reintegro: opcional((v, ruta) => { const r = objeto(v, ruta); campos(r, { monto, estado: unoDe('pendiente', 'recibido', 'perdido'), esperado: fecha, fechaRecibido: opcional(fecha), cuentaId: id }, ruta); if (r.estado === 'recibido') fecha(r.fechaRecibido, `${ruta}.fechaRecibido`) }),
  },
  metas: { nombre, objetivo: entero(1), moneda, acumulado: monto, icono: nombre, fechaObjetivo: opcional(fecha) },
  ajustes: { sueldoMensual: monto, horasPorMes: numero(Number.MIN_VALUE), ultimoRegistro: (v, ruta) => { if (v !== '') fecha(v, ruta) }, racha: entero(), tema: opcional(unoDe('auto', 'claro', 'oscuro')), idioma: opcional(unoDe('es', 'pt', 'en', 'ja')), animaciones: opcional(bool), companeros: opcional(bool), mascota: opcional(unoDe('azar', 'frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen')), mascotaOculta: opcional(bool),
    modoFondo: opcional(unoDe('hora', 'rotacion', 'fijo')), fondoId: opcional(unoDe(...FONDOS_IDS)), fondoAnimado: opcional(bool),
    cotizacionUSD: opcional(numero(Number.MIN_VALUE)), cotizaciones: (v, ruta) => { for (const [codigo, tasa] of Object.entries(objeto(v, ruta))) { moneda(codigo, `${ruta}.${codigo}`); numero(Number.MIN_VALUE)(tasa, `${ruta}.${codigo}`) } }, monedas: lista(moneda, true), monedaSecundaria: opcional((v, ruta) => { if (v !== '') moneda(v, ruta) }), miNombre: opcional(texto), pinHash: opcional((v, ruta) => { if (typeof v !== 'string' || !/^[a-f\d]{64}$/i.test(v)) error(ruta) }) },
  rituales: { ...comunesMovimiento, nombre, cuentaDestinoId: opcional(id), lugar: opcional(texto), etiquetas: opcional(lista(texto)), frecuencia: unoDe('semanal', 'mensual', 'anual'), cada: entero(1), proxima: fecha, dia: opcional(entero(1, 31)), veces: opcional(entero(1)), hasta: opcional(fecha), modo: unoDe('auto', 'aviso'), suscripcion: bool, activo: bool },
  deudas: { persona: nombre, sentido: unoDe('meDeben', 'debo'), monto: entero(1), moneda, fecha, vence: opcional(fecha), nota: texto, cuentaId: opcional(id), saldada: bool, fechaSaldada: opcional(fecha), cotizacion: opcional(numero(Number.MIN_VALUE)), montoCuenta: opcional(entero(1)), monedaCuenta: opcional(moneda) },
  abonos: { deudaId: id, fecha, monto: entero(1), cuentaId: opcional(id), cotizacion: opcional(numero(Number.MIN_VALUE)), montoCuenta: opcional(entero(1)), monedaCuenta: opcional(moneda) },
  beneficios: { nombre, cuentaId: opcional(id), tipo: unoDe('descuento', 'reintegro'), porcentaje: numero(0, 100), tope: monto, dias: lista(entero(0, 6), true), categoriaIds: lista(id, true), lugares: lista(texto), hasta: opcional(fecha), diasAcreditacion: opcional(entero()), activo: bool, nota: opcional(texto) },
  personas: { nombre },
  grupos: { nombre, icono: nombre, miembros: lista(entero(), true), moneda, archivado: bool, creado: entero() },
  gastosGrupo: { grupoId: id, descripcion: nombre, fecha, monto: entero(1), pagoId: entero(), modo: unoDe('iguales', 'montos', 'porcentajes', 'partes'), partes: lista((v, ruta) => campos(objeto(v, ruta), { personaId: entero(), monto, valor: opcional(numero(0)) }, ruta)), categoriaId: opcional(id), movimientoId: opcional(id) },
  pagosGrupo: { grupoId: id, deId: entero(), aId: entero(), monto: entero(1), fecha, cuentaId: opcional(id), cotizacion: opcional(numero(Number.MIN_VALUE)), montoCuenta: opcional(entero(1)), monedaCuenta: opcional(moneda) },
  adjuntos: { movimientoId: id, tipo: texto, datos: nombre },
}

/** Los exportadores v1/v2 omitían las tablas que todavía no existían. */
function migrarVersionAnterior(datos: Record<Tabla, Fila[]>, version: number) {
  if (version === 1) for (const c of datos.cuentas) {
    const n = typeof c.nombre === 'string' ? c.nombre.toLowerCase() : ''
    if (c.tipo === undefined) c.tipo = n.includes('efectivo') ? 'efectivo' : n.includes('tarjeta') ? 'tarjeta' : c.moneda === 'USD' ? 'ahorro' : 'banco'
    if (c.enTotal === undefined) c.enTotal = true
    if (c.archivada === undefined) c.archivada = false
  }
  for (const a of datos.ajustes) {
    // Estos campos son opcionales en el modelo anterior y también en copias v3 previas a las preferencias visuales.
    if (a.cotizaciones === undefined) a.cotizaciones = { USD: a.cotizacionUSD ?? 7600 }
    if (a.monedas === undefined) a.monedas = ['USD']
    if (a.monedaSecundaria === undefined) a.monedaSecundaria = 'USD'
    if (a.idioma === undefined) a.idioma = 'es'
    if (a.animaciones === undefined) a.animaciones = true
    if (a.companeros === undefined) a.companeros = true
  }
}

function validarReferencias(datos: Record<Tabla, Fila[]>) {
  const tablas = Object.fromEntries(TABLAS_RESPALDO.map((tabla) => [tabla, new Map(datos[tabla].map((fila) => [fila.id as number, fila]))])) as Record<Tabla, Map<number, Fila>>
  const ref = (tabla: Tabla, valor: unknown, ruta: string): Fila => {
    const fila = tablas[tabla].get(valor as number)
    if (!fila) error(`${ruta} → ${tabla} #${String(valor)}`)
    return fila!
  }
  const cuentaOpcional = (fila: Fila, ruta: string) => { if (fila.cuentaId !== undefined) ref('cuentas', fila.cuentaId, `${ruta}.cuentaId`) }
  for (const c of datos.categorias) if (c.padreId !== undefined) {
    const vistos = new Set([c.id])
    let actual = c
    while (actual.padreId !== undefined) {
      if (vistos.has(actual.padreId)) error(`categorias.${c.id}.padreId`)
      vistos.add(actual.padreId)
      actual = ref('categorias', actual.padreId, `categorias.${c.id}.padreId`)
      if (actual.tipo !== c.tipo) error(`categorias.${c.id}.tipo`)
    }
  }
  for (const tabla of ['movimientos', 'rituales'] as const) for (const m of datos[tabla]) {
    const ruta = `${tabla}.${m.id}`
    if (m.metodoPago !== undefined || m.metodoPagoDetalle !== undefined) {
      if (m.tipo !== 'gasto') error(`${ruta}.metodoPago`)
      if (m.metodoPago === 'otro') {
        nombre(m.metodoPagoDetalle, `${ruta}.metodoPagoDetalle`)
        const detalle = (m.metodoPagoDetalle as string).trim()
        if (detalle.length > 80) error(`${ruta}.metodoPagoDetalle`)
        m.metodoPagoDetalle = detalle
      } else if (m.metodoPagoDetalle !== undefined) error(`${ruta}.metodoPagoDetalle`)
    }
    if (m.cuentaId !== 0) ref('cuentas', m.cuentaId, `${ruta}.cuentaId`)
    else if (tabla !== 'movimientos' || m.tipo !== 'gasto' || m.gastoGrupoId === undefined) error(`${ruta}.cuentaId`)
    if (m.tipo === 'transferencia') {
      const destino = ref('cuentas', m.cuentaDestinoId, `${ruta}.cuentaDestinoId`)
      if (m.cuentaId === m.cuentaDestinoId || m.categoriaId !== 0) error(ruta)
      if (tabla === 'movimientos' && m.montoDestino === undefined) {
        if (m.moneda !== destino.moneda) error(`${ruta}.montoDestino`)
        m.montoDestino = m.monto
      }
      if (tabla === 'movimientos' && m.moneda === destino.moneda && m.montoDestino !== m.monto) error(`${ruta}.montoDestino`)
    } else {
      const cat = ref('categorias', m.categoriaId, `${ruta}.categoriaId`)
      if (cat.tipo !== m.tipo) error(`${ruta}.categoriaId`)
      if (m.cuentaDestinoId !== undefined || m.montoDestino !== undefined) error(`${ruta}.cuentaDestinoId`)
    }
    if (m.reintegro !== undefined) {
      if (m.tipo !== 'gasto') error(`${ruta}.reintegro`)
      ref('cuentas', (m.reintegro as Fila).cuentaId, `${ruta}.reintegro.cuentaId`)
    }
    if (m.miParte !== undefined && ((m.miParte as number) > (m.monto as number) || m.tipo !== 'gasto')) error(`${ruta}.miParte`)
    if (m.cuota !== undefined && m.grupo === undefined) error(`${ruta}.grupo`)
    if (m.gastoGrupoId !== undefined) {
      const g = ref('gastosGrupo', m.gastoGrupoId, `${ruta}.gastoGrupoId`)
      if (g.movimientoId !== m.id) error(`${ruta}.gastoGrupoId`)
    }
    // ritualId y beneficioId son vínculos históricos: la app permite borrar la regla conservando sus movimientos.
  }
  const snapshotCuenta = (fila: Fila, ruta: string) => {
    cuentaOpcional(fila, ruta)
    if (fila.montoCuenta !== undefined || fila.monedaCuenta !== undefined) {
      if (fila.montoCuenta === undefined || fila.monedaCuenta === undefined || fila.cuentaId === undefined) error(ruta)
      if (ref('cuentas', fila.cuentaId, `${ruta}.cuentaId`).moneda !== fila.monedaCuenta) error(`${ruta}.monedaCuenta`)
    }
  }
  for (const d of datos.deudas) snapshotCuenta(d, `deudas.${d.id}`)
  for (const a of datos.abonos) { ref('deudas', a.deudaId, `abonos.${a.id}.deudaId`); snapshotCuenta(a, `abonos.${a.id}`) }
  for (const b of datos.beneficios) {
    cuentaOpcional(b, `beneficios.${b.id}`)
    for (const cat of b.categoriaIds as number[]) ref('categorias', cat, `beneficios.${b.id}.categoriaIds`)
  }
  for (const g of datos.grupos) {
    const miembros = g.miembros as number[]
    if (!miembros.includes(0) || miembros.length < 2) error(`grupos.${g.id}.miembros`)
    for (const persona of miembros) if (persona !== 0) ref('personas', persona, `grupos.${g.id}.miembros`)
  }
  for (const g of datos.gastosGrupo) {
    const ruta = `gastosGrupo.${g.id}`
    const grupo = ref('grupos', g.grupoId, `${ruta}.grupoId`)
    const miembros = grupo.miembros as number[]
    const partes = g.partes as Fila[]
    if (!miembros.includes(g.pagoId as number) || partes.length === 0 || new Set(partes.map((p) => p.personaId)).size !== partes.length) error(ruta)
    let suma = 0
    for (const parte of partes) { if (!miembros.includes(parte.personaId as number)) error(`${ruta}.partes`); suma += parte.monto as number }
    if (!Number.isSafeInteger(suma) || suma !== g.monto) error(`${ruta}.partes`)
    if (g.categoriaId !== undefined && ref('categorias', g.categoriaId, `${ruta}.categoriaId`).tipo !== 'gasto') error(`${ruta}.categoriaId`)
    const miParte = partes.find((p) => p.personaId === 0)?.monto ?? 0
    if (g.pagoId === 0 || (miParte as number) > 0) {
      const m = ref('movimientos', g.movimientoId, `${ruta}.movimientoId`)
      if (m.gastoGrupoId !== g.id || m.tipo !== 'gasto' || m.fecha !== g.fecha) error(`${ruta}.movimientoId`)
      if ((g.pagoId === 0) !== (m.cuentaId !== 0)) error(`${ruta}.movimientoId`)
      if (grupo.moneda === m.moneda && (m.miParte !== miParte || m.monto !== (g.pagoId === 0 ? g.monto : miParte))) error(`${ruta}.movimientoId`)
    } else if (g.movimientoId !== undefined) error(`${ruta}.movimientoId`)
  }
  for (const p of datos.pagosGrupo) {
    const ruta = `pagosGrupo.${p.id}`
    const miembros = ref('grupos', p.grupoId, `${ruta}.grupoId`).miembros as number[]
    if (p.deId === p.aId || !miembros.includes(p.deId as number) || !miembros.includes(p.aId as number)) error(ruta)
    snapshotCuenta(p, ruta)
    if (p.montoCuenta !== undefined || p.monedaCuenta !== undefined) {
      if (p.deId !== 0 && p.aId !== 0) error(`${ruta}.cuentaId`)
    }
  }
  const conAdjunto = new Set<number>()
  for (const a of datos.adjuntos) { ref('movimientos', a.movimientoId, `adjuntos.${a.id}.movimientoId`); conAdjunto.add(a.movimientoId as number) }
  for (const m of datos.movimientos) if (m.tieneAdjunto === true && !conAdjunto.has(m.id as number)) error(`movimientos.${m.id}.tieneAdjunto`)
  const tasas = datos.ajustes[0].cotizaciones as Fila
  for (const tabla of ['cuentas', 'movimientos', 'metas', 'rituales', 'deudas', 'grupos'] as const) for (const fila of datos[tabla]) {
    if (fila.moneda !== 'PYG' && tasas[fila.moneda as string] === undefined) error(`${tabla}.${fila.id}.moneda`)
  }
  for (const codigo of datos.ajustes[0].monedas as string[]) if (codigo !== 'PYG' && tasas[codigo] === undefined) error('ajustes.monedas')
}

/** Sólo datos embebidos por FileReader: nunca abre URLs ni hace solicitudes de red. */
function adjuntoDesdeDataUrl(a: Fila): Adjunto {
  const ruta = `adjuntos.${a.id}`
  const datos = a.datos as string
  const coma = datos.indexOf(',')
  const cabecera = datos.slice(0, coma)
  const mime = /^data:((?:image\/(?:png|apng|jpeg|jpg|gif|webp|avif|bmp|tiff|svg\+xml|x-icon|vnd\.microsoft\.icon|heic|heif))|application\/(?:pdf|octet-stream));base64$/i.exec(cabecera)?.[1].toLowerCase()
  const declarado = (a.tipo as string).toLowerCase()
  if (coma < 0 || !mime || mime !== (declarado || 'application/octet-stream')) error(`${ruta}.tipo`)
  const payload = datos.slice(coma + 1)
  if (payload.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(payload)) error(`${ruta}.datos`)
  let binario: string
  try { binario = atob(payload) } catch { return error(`${ruta}.datos`) }
  const bytes = Uint8Array.from(binario, (ch) => ch.charCodeAt(0))
  return { ...a, datos: new Blob([bytes], { type: declarado }) } as unknown as Adjunto
}

/** Valida todo fuera de IndexedDB. Cualquier error ocurre antes de comenzar el reemplazo. */
export function validarRespaldo(json: string): RespaldoValidado {
  let contenido: unknown
  try { contenido = JSON.parse(json) } catch { return error('JSON') }
  const copia = objeto(contenido, 'Skyward')
  const version = copia.version
  if (version !== 1 && version !== 2 && version !== 3) {
    throw new Error(t('Esta versión de la copia no es compatible. No se modificó ningún dato.'))
  }
  if (copia.exportado !== undefined && (typeof copia.exportado !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(copia.exportado) || !Number.isFinite(Date.parse(copia.exportado)))) error('exportado')
  const datos = {} as Record<Tabla, Fila[]>
  for (const tabla of TABLAS_RESPALDO) {
    if (copia[tabla] === undefined && VERSION_TABLA[tabla] > version) datos[tabla] = []
    else {
      if (!Array.isArray(copia[tabla])) error(tabla)
      datos[tabla] = (copia[tabla] as unknown[]).map((fila, i) => objeto(fila, `${tabla}[${i}]`))
    }
  }
  if (datos.ajustes.length !== 1 || datos.ajustes[0].id !== 1) error('ajustes')
  migrarVersionAnterior(datos, version)
  for (const tabla of TABLAS_RESPALDO) {
    const ids = new Set<number>()
    for (const [i, fila] of datos[tabla].entries()) {
      const ruta = `${tabla}[${i}]`
      id(fila.id, `${ruta}.id`)
      if (ids.has(fila.id as number)) error(`${ruta}.id`)
      ids.add(fila.id as number)
      campos(fila, esquemas[tabla], ruta)
    }
  }
  validarReferencias(datos)
  const adjuntos = datos.adjuntos.map(adjuntoDesdeDataUrl)
  return { ...datos, adjuntos } as unknown as RespaldoValidado
}

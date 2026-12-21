import { db } from './db'
import { aGuaranies, aUnidad, deUnidad, interpretarMonto } from './moneda'
import { costoReal, tasasDe } from './consultas'
import { METODOS_PAGO } from './metodosPago'
import type { Categoria, Cuenta, MetodoPago, Movimiento } from './tipos'

/** Punto y coma: es lo que espera el Excel configurado en español. */
const SEP = ';'
const BOM = String.fromCharCode(0xfeff)

function celda(v: string | number): string {
  const s = String(v)
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function movimientosACsv(movs: Movimiento[], cuentas: Cuenta[], categorias: Categoria[]): string {
  const nombreCuenta = (id?: number) => cuentas.find((c) => c.id === id)?.nombre ?? ''
  const cat = (id: number) => categorias.find((c) => c.id === id)
  const filas = [[
    'fecha', 'tipo', 'monto', 'moneda', 'monto_gs', 'cuenta', 'cuenta_destino',
    'categoria', 'subcategoria', 'lugar', 'nota', 'etiquetas', 'cuota',
    'mi_parte', 'descuento', 'reintegro', 'estado_reintegro',
    'metodo_pago', 'metodo_pago_detalle',
  ]]
  for (const m of movs) {
    const c = cat(m.categoriaId)
    const madre = c?.padreId ? cat(c.padreId) : undefined
    const monto = deUnidad(m.monto, m.moneda)
    filas.push([
      m.fecha, m.tipo, monto, m.moneda, String(aGuaranies(m.monto, m.moneda, m.cotizacion)),
      nombreCuenta(m.cuentaId), nombreCuenta(m.cuentaDestinoId),
      madre?.nombre ?? c?.nombre ?? '', madre ? c?.nombre ?? '' : '',
      m.lugar ?? '', m.nota, (m.etiquetas ?? []).join(', '),
      m.cuota ? `${m.cuota.n}/${m.cuota.de}` : '',
      m.miParte !== undefined ? deUnidad(costoReal({ ...m, reintegro: undefined }), m.moneda) : '',
      m.descuento ? deUnidad(m.descuento, m.moneda) : '',
      m.reintegro ? deUnidad(m.reintegro.monto, m.moneda) : '',
      m.reintegro?.estado ?? '',
      m.metodoPago ?? '', m.metodoPagoDetalle ?? '',
    ])
  }
  // el BOM hace que Excel lea bien los acentos
  return BOM + filas.map((f) => f.map(celda).join(SEP)).join('\r\n')
}

/** Separa un CSV respetando comillas. Detecta si usa coma, punto y coma o tab. */
export function leerCsv(texto: string): string[][] {
  const limpio = texto.startsWith(BOM) ? texto.slice(1) : texto
  const primera = limpio.split(/\r?\n/, 1)[0] ?? ''
  const sep = [';', ',', '\t'].sort((a, b) => primera.split(b).length - primera.split(a).length)[0]
  const filas: string[][] = []
  let fila: string[] = []
  let actual = ''
  let comillas = false
  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i]
    if (comillas) {
      if (ch === '"' && limpio[i + 1] === '"') { actual += '"'; i++ }
      else if (ch === '"') comillas = false
      else actual += ch
    } else if (ch === '"') comillas = true
    else if (ch === sep) { fila.push(actual); actual = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && limpio[i + 1] === '\n') i++
      fila.push(actual); actual = ''
      if (fila.some((c) => c.trim())) filas.push(fila)
      fila = []
    } else actual += ch
  }
  fila.push(actual)
  if (fila.some((c) => c.trim())) filas.push(fila)
  return filas
}

/** Nombres de columna que usan otras apps y los bancos. */
const COLUMNAS: Record<string, string[]> = {
  fecha: ['fecha', 'date', 'dia', 'día', 'fecha operacion', 'fecha operación'],
  monto: ['monto', 'importe', 'amount', 'valor', 'total'],
  debito: ['debito', 'débito', 'debe', 'cargo', 'egreso'],
  credito: ['credito', 'crédito', 'haber', 'abono', 'ingreso'],
  tipo: ['tipo', 'type'],
  nota: ['nota', 'descripcion', 'descripción', 'concepto', 'detalle', 'note', 'description', 'memo'],
  categoria: ['categoria', 'categoría', 'category'],
  lugar: ['lugar', 'comercio', 'payee', 'beneficiario'],
  etiquetas: ['etiquetas', 'tags', 'labels'],
  metodoPago: ['metodo_pago', 'método de pago', 'metodo de pago', 'payment_method'],
  metodoPagoDetalle: ['metodo_pago_detalle', 'detalle del método de pago', 'detalle del metodo de pago', 'payment_method_detail'],
}

export interface Mapeo { [campo: string]: number }

export function adivinarColumnas(cabecera: string[]): Mapeo {
  const mapa: Mapeo = {}
  cabecera.forEach((h, i) => {
    const n = h.trim().toLowerCase()
    for (const [campo, nombres] of Object.entries(COLUMNAS)) {
      if (mapa[campo] === undefined && nombres.includes(n)) mapa[campo] = i
    }
  })
  return mapa
}

/** dd/mm/aaaa, aaaa-mm-dd o dd-mm-aa → aaaa-mm-dd */
export function normalizarFecha(texto: string): string | null {
  const t = texto.trim()
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/)
  if (m) {
    const a = m[3].length === 2 ? '20' + m[3] : m[3]
    return `${a}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  }
  return null
}

function numero(texto: string): number | null {
  const t = texto.trim().replace(/^-/, '').replace(/[^\d.,]/g, '')
  return t ? interpretarMonto(t, 'es-PY') : null
}

export interface Importable {
  movimientos: Movimiento[]
  categoriasNuevas: string[]
  descartadas: number
  /** Incluidas en descartadas, para distinguirlas de las filas sin fecha/monto. */
  descartadasMetodoPago: number
}

/** Convierte las filas en movimientos para una cuenta. Las categorías que no
 *  existen se crean con el mismo nombre. */
export async function prepararImportacion(filas: string[][], mapeo: Mapeo, cuenta: Cuenta): Promise<Importable> {
  const categorias = await db.categorias.toArray()
  const cotizacion = tasasDe(await db.ajustes.get(1))[cuenta.moneda] ?? 1
  const porNombre = (n: string, tipo: 'gasto' | 'ingreso') => categorias.find(
    (c) => c.tipo === tipo && (c.nombre.toLowerCase() === n.toLowerCase() || c.mote.toLowerCase() === n.toLowerCase()),
  )
  const otros = (tipo: 'gasto' | 'ingreso') =>
    categorias.find((c) => c.tipo === tipo && !c.padreId && /otros|hallazgos|magia/i.test(c.mote + c.nombre))
      ?? categorias.find((c) => c.tipo === tipo)!

  const movimientos: Movimiento[] = []
  const categoriasNuevas = new Set<string>()
  let descartadas = 0
  let descartadasMetodoPago = 0
  const col = (fila: string[], campo: string) => (mapeo[campo] !== undefined ? fila[mapeo[campo]] ?? '' : '')
  // Si el archivo trae montos negativos, esos son gastos y los positivos ingresos.
  // Si son todos positivos, es una lista de gastos.
  const conSigno = filas.some((f) => col(f, 'monto').trim().startsWith('-'))

  for (const fila of filas) {
    const fecha = normalizarFecha(col(fila, 'fecha')) ?? ''
    let tipo: 'gasto' | 'ingreso' = 'gasto'
    let valor: number | null = null
    if (mapeo.monto !== undefined) {
      const bruto = col(fila, 'monto')
      valor = numero(bruto)
      const tipoTexto = col(fila, 'tipo').toLowerCase()
      if (tipoTexto) tipo = /^(ingr|inc|cr[eé]d)/.test(tipoTexto) ? 'ingreso' : 'gasto'
      else if (conSigno) tipo = bruto.trim().startsWith('-') ? 'gasto' : 'ingreso'
    } else {
      const deb = numero(col(fila, 'debito'))
      const cre = numero(col(fila, 'credito'))
      if (cre) { valor = cre; tipo = 'ingreso' } else valor = deb
    }
    if (!fecha || fecha > '2100' || !valor) { descartadas++; continue }

    const metodoTexto = col(fila, 'metodoPago').trim()
    const detallePago = col(fila, 'metodoPagoDetalle').trim()
    const tipoOriginal = col(fila, 'tipo').trim().toLowerCase()
    // Las celdas vacías conservan la compatibilidad con archivos anteriores.
    // No se descarta solamente el campo: una fila con un método incoherente
    // queda fuera de la importación y se informa en la vista previa.
    if (metodoTexto || detallePago) {
      const esIngreso = /^(ingr|inc|cr[eé]d)/.test(tipoOriginal)
      const esTransferencia = /^(transfer|traspaso)/.test(tipoOriginal)
      const metodoValido = METODOS_PAGO.includes(metodoTexto as MetodoPago)
      const detalleValido = metodoTexto === 'otro'
        ? detallePago.length >= 1 && detallePago.length <= 80
        : detallePago.length === 0
      if (tipo !== 'gasto' || esIngreso || esTransferencia || !metodoValido || !detalleValido) {
        descartadas++
        descartadasMetodoPago++
        continue
      }
    }

    const nombreCat = col(fila, 'categoria').trim()
    let categoriaId = otros(tipo).id!
    if (nombreCat) {
      const c = porNombre(nombreCat, tipo)
      if (c) categoriaId = c.id!
      else { categoriasNuevas.add(`${tipo}:${nombreCat}`); categoriaId = -1 }
    }
    movimientos.push({
      tipo, monto: aUnidad(valor, cuenta.moneda), moneda: cuenta.moneda, cotizacion,
      cuentaId: cuenta.id!, categoriaId, fecha,
      nota: col(fila, 'nota').trim(),
      lugar: col(fila, 'lugar').trim() || undefined,
      etiquetas: col(fila, 'etiquetas').split(/[,|]/).map((e) => e.trim()).filter(Boolean),
      ...(metodoTexto ? { metodoPago: metodoTexto as MetodoPago } : {}),
      ...(metodoTexto === 'otro' ? { metodoPagoDetalle: detallePago } : {}),
      creado: Date.now(),
      // se resuelve al guardar, cuando la categoría nueva ya tiene id
      ...(categoriaId === -1 ? { nombreCategoria: `${tipo}:${nombreCat}` } : {}),
    } as Movimiento)
  }
  return { movimientos, categoriasNuevas: [...categoriasNuevas], descartadas, descartadasMetodoPago }
}

export async function guardarImportacion(imp: Importable): Promise<number> {
  return db.transaction('rw', db.categorias, db.movimientos, async () => {
    const ids = new Map<string, number>()
    for (const clave of imp.categoriasNuevas) {
      const [tipo, nombre] = clave.split(/:(.*)/s)
      const id = await db.categorias.add({
        nombre, mote: nombre, icono: 'sparkle', tipo: tipo as 'gasto' | 'ingreso', limite: 0, orden: 200,
      })
      ids.set(clave, id)
    }
    const listos = imp.movimientos.map((m) => {
      const { nombreCategoria, ...resto } = m as Movimiento & { nombreCategoria?: string }
      return nombreCategoria ? { ...resto, categoriaId: ids.get(nombreCategoria)! } : resto
    })
    await db.movimientos.bulkAdd(listos)
    return listos.length
  })
}

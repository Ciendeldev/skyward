import { db } from './db'
import { tasasDe } from './consultas'
import { convertir, hoy, sumarDias, sumarMeses, type Tasas } from './moneda'
import type { Frecuencia, Moneda, Movimiento, Ritual } from './tipos'
import { t } from '../i18n'
import { exigirDatos, fechaFinancieraValida } from './validacionesFinancieras'

/** La fecha que sigue a `fecha` según la frecuencia. `dia` ancla los mensuales:
 *  un pago del 31 cae el 28 en febrero y vuelve al 31 en marzo. */
export function siguiente(fecha: string, frecuencia: Frecuencia, cada: number, dia?: number): string {
  const n = Math.max(1, cada)
  if (frecuencia === 'semanal') return sumarDias(fecha, 7 * n)
  if (frecuencia === 'anual') return sumarMeses(fecha, 12 * n, dia)
  return sumarMeses(fecha, n, dia)
}

export function describirFrecuencia(r: Pick<Ritual, 'frecuencia' | 'cada'>): string {
  const n = Math.max(1, r.cada)
  if (r.frecuencia === 'semanal') return n === 1 ? 'cada semana' : `cada ${n} semanas`
  if (r.frecuencia === 'anual') return n === 1 ? 'cada año' : `cada ${n} años`
  return n === 1 ? 'cada mes' : `cada ${n} meses`
}

/** Cuánto cuesta por mes, para sumar suscripciones con frecuencias distintas. */
export function porMes(r: Pick<Ritual, 'frecuencia' | 'cada' | 'monto'>): number {
  const n = Math.max(1, r.cada)
  if (r.frecuencia === 'semanal') return (r.monto * 52) / 12 / n
  if (r.frecuencia === 'anual') return r.monto / 12 / n
  return r.monto / n
}

export function movimientoDe(r: Ritual, fecha: string, tasas: Tasas, monedaDestino?: Moneda): Movimiento {
  return {
    tipo: r.tipo,
    monto: r.monto,
    moneda: r.moneda,
    cotizacion: tasas[r.moneda] ?? 1,
    cuentaId: r.cuentaId,
    categoriaId: r.tipo === 'transferencia' ? 0 : r.categoriaId,
    cuentaDestinoId: r.cuentaDestinoId,
    montoDestino: r.tipo === 'transferencia' && monedaDestino
      ? convertir(r.monto, r.moneda, monedaDestino, tasas)
      : undefined,
    fecha,
    nota: r.nombre,
    lugar: r.lugar,
    etiquetas: r.etiquetas,
    metodoPago: r.tipo === 'gasto' ? r.metodoPago : undefined,
    metodoPagoDetalle: r.tipo === 'gasto' && r.metodoPago === 'otro' ? r.metodoPagoDetalle : undefined,
    ritualId: r.id,
    creado: Date.now(),
  }
}

/** Anota los rituales automáticos que ya vencieron (también los de los días
 *  en que la app estuvo cerrada) y corre su próxima fecha. */
export async function procesarRituales(): Promise<number> {
  const dia = hoy()
  const tasas = tasasDe(await db.ajustes.get(1))
  let anotados = 0
  const cuentas = await db.cuentas.toArray()
  const monedaDe = (id?: number) => cuentas.find((c) => c.id === id)?.moneda
  await db.transaction('rw', db.rituales, db.movimientos, async () => {
    const vencidos = await db.rituales.where('proxima').belowOrEqual(dia).toArray()
    for (const r of vencidos) {
      if (!r.activo || r.modo !== 'auto') continue
      let f = r.proxima
      const nuevos: Movimiento[] = []
      // tope de seguridad: nunca más de 60 de una vez
      while (f <= dia && (!r.hasta || f <= r.hasta) && nuevos.length < 60) {
        nuevos.push(movimientoDe(r, f, tasas, monedaDe(r.cuentaDestinoId)))
        f = siguiente(f, r.frecuencia, r.cada, r.dia)
      }
      await db.movimientos.bulkAdd(nuevos)
      const termino = !!r.hasta && f > r.hasta
      await db.rituales.update(r.id!, { proxima: f, activo: !termino })
      anotados += nuevos.length
    }
  })
  return anotados
}

/** Confirma un ritual en modo aviso: lo anota y pasa al siguiente. */
export async function confirmarRitual(r: Ritual, monto?: number): Promise<void> {
  const tasas = tasasDe(await db.ajustes.get(1))
  const destino = r.cuentaDestinoId ? await db.cuentas.get(r.cuentaDestinoId) : undefined
  const mov = movimientoDe({ ...r, monto: monto ?? r.monto }, r.proxima, tasas, destino?.moneda)
  await guardarConfirmacionRitual(r.id!, r.proxima, mov)
}

async function avanzar(r: Ritual): Promise<void> {
  const f = siguiente(r.proxima, r.frecuencia, r.cada, r.dia)
  const termino = !!r.hasta && f > r.hasta
  await db.rituales.update(r.id!, { proxima: f, activo: !termino })
}

async function ritualVigente(id: number, esperada: string): Promise<Ritual> {
  const r = await db.rituales.get(id)
  if (!r || !r.activo || r.proxima !== esperada) {
    throw new Error(t('Este pago recurrente ya cambió. Actualizá la lista.'))
  }
  return r
}

/** Record and advance exactly one occurrence; concurrent confirmations cannot duplicate it. */
export async function guardarConfirmacionRitual(id: number, esperada: string, movimiento: Movimiento): Promise<number> {
  return db.transaction('rw', [db.rituales, db.movimientos, db.cuentas], async () => {
    const r = await ritualVigente(id, esperada)
    exigirDatos(Number.isSafeInteger(movimiento.monto) && movimiento.monto > 0 && fechaFinancieraValida(movimiento.fecha))
    const cuenta = await db.cuentas.get(movimiento.cuentaId)
    exigirDatos(cuenta && cuenta.moneda === movimiento.moneda)
    if (movimiento.tipo === 'transferencia') {
      exigirDatos(movimiento.cuentaDestinoId && movimiento.cuentaDestinoId !== cuenta.id && await db.cuentas.get(movimiento.cuentaDestinoId))
      exigirDatos(Number.isSafeInteger(movimiento.montoDestino) && movimiento.montoDestino! > 0)
    }
    const nuevo = await db.movimientos.add({ ...movimiento, ritualId: id })
    await avanzar(r)
    return nuevo
  })
}

export async function saltarRitual(r: Ritual): Promise<void> {
  await db.transaction('rw', db.rituales, async () => avanzar(await ritualVigente(r.id!, r.proxima)))
}

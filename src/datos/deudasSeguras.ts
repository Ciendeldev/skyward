import type { Table } from 'dexie'
import type { Abono, Cuenta, Deuda } from './tipos'
import { convertir, type Tasas } from './moneda'

interface DatosDeudas {
  cuentas: Table<Cuenta, number>
  deudas: Table<Deuda, number>
  abonos: Table<Abono, number>
}

export class ErrorDeuda extends Error {
  constructor(public codigo: 'monto' | 'fecha' | 'cuenta' | 'moneda' | 'pagado' | 'exceso' | 'inexistente' | 'tasa') {
    super(codigo); this.name = 'ErrorDeuda'
  }
}

function fechaValida(fecha: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false
  const valor = new Date(`${fecha}T12:00:00Z`)
  return Number.isFinite(valor.getTime()) && valor.toISOString().slice(0, 10) === fecha
}

function validarImporte(monto: number) {
  if (!Number.isSafeInteger(monto) || monto <= 0) throw new ErrorDeuda('monto')
}

async function validarCuenta(datos: DatosDeudas, cuentaId?: number) {
  const cuenta = cuentaId === undefined ? undefined : await datos.cuentas.get(cuentaId)
  if (cuentaId !== undefined && !cuenta) throw new ErrorDeuda('cuenta')
  return cuenta
}

function congelarImporte(monto: number, moneda: string, cuenta: Cuenta | undefined, tasas: Tasas) {
  if (!cuenta) return { montoCuenta: undefined, monedaCuenta: undefined }
  if (moneda !== cuenta.moneda && [moneda, cuenta.moneda].some(m => m !== 'PYG' && (!Number.isFinite(tasas[m]) || tasas[m] <= 0))) throw new ErrorDeuda('tasa')
  const montoCuenta = convertir(monto, moneda, cuenta.moneda, tasas)
  validarImporte(montoCuenta)
  return { montoCuenta, monedaCuenta: cuenta.moneda }
}

/** El préstamo y sus abonos comparten moneda: editar texto nunca reinterpreta pagos. */
export async function guardarDeudaSegura(datos: DatosDeudas, deuda: Deuda, id?: number, tasas: Tasas = {}) {
  return datos.deudas.db.transaction('rw', [datos.cuentas, datos.deudas, datos.abonos], async () => {
    validarImporte(deuda.monto)
    if (!fechaValida(deuda.fecha) || (deuda.vence && (!fechaValida(deuda.vence) || deuda.vence < deuda.fecha))) throw new ErrorDeuda('fecha')
    const cuenta = await validarCuenta(datos, deuda.cuentaId)
    if (id === undefined) return datos.deudas.add({ ...deuda, ...congelarImporte(deuda.monto, deuda.moneda, cuenta, tasas) })
    const actual = await datos.deudas.get(id)
    if (!actual) throw new ErrorDeuda('inexistente')
    const abonos = await datos.abonos.where('deudaId').equals(id).toArray()
    if (abonos.length && (deuda.moneda !== actual.moneda || deuda.sentido !== actual.sentido)) throw new ErrorDeuda('moneda')
    if (abonos.some(a => a.fecha < deuda.fecha)) throw new ErrorDeuda('fecha')
    const pagado = abonos.reduce((total, abono) => total + abono.monto, 0)
    if (deuda.monto < pagado) throw new ErrorDeuda('pagado')
    const reabrir = actual.saldada && pagado >= actual.monto && deuda.monto > pagado
    const mismoImporte = deuda.monto === actual.monto && deuda.moneda === actual.moneda && deuda.cuentaId === actual.cuentaId
    await datos.deudas.update(id, {
      ...deuda,
      ...(mismoImporte ? { montoCuenta: actual.montoCuenta, monedaCuenta: actual.monedaCuenta } : congelarImporte(deuda.monto, deuda.moneda, cuenta, tasas)),
      cotizacion: actual.moneda === deuda.moneda ? actual.cotizacion ?? deuda.cotizacion : deuda.cotizacion,
      saldada: reabrir ? false : actual.saldada,
      fechaSaldada: reabrir ? undefined : actual.fechaSaldada,
    })
    return id
  })
}

/** Recalcula lo pendiente dentro de la transacción, incluso entre dos formularios. */
export async function guardarAbonoSeguro(datos: DatosDeudas, abono: Abono, tasas: Tasas = {}) {
  return datos.deudas.db.transaction('rw', [datos.cuentas, datos.deudas, datos.abonos], async () => {
    validarImporte(abono.monto)
    const deuda = await datos.deudas.get(abono.deudaId)
    if (!deuda) throw new ErrorDeuda('inexistente')
    if (!fechaValida(abono.fecha) || abono.fecha < deuda.fecha) throw new ErrorDeuda('fecha')
    const cuenta = await validarCuenta(datos, abono.cuentaId)
    const abonos = await datos.abonos.where('deudaId').equals(abono.deudaId).toArray()
    const pagado = abonos.reduce((total, pago) => total + pago.monto, 0)
    if (deuda.saldada || abono.monto > deuda.monto - pagado) throw new ErrorDeuda('exceso')
    const id = await datos.abonos.add({ ...abono, ...congelarImporte(abono.monto, deuda.moneda, cuenta, tasas) })
    const saldada = pagado + abono.monto === deuda.monto
    if (saldada) await datos.deudas.update(abono.deudaId, {
      saldada: true,
      fechaSaldada: abonos.reduce((ultima, pago) => pago.fecha > ultima ? pago.fecha : ultima, abono.fecha),
    })
    return { id, saldada }
  })
}

export async function borrarAbonoSeguro(datos: DatosDeudas, id: number) {
  return datos.deudas.db.transaction('rw', [datos.deudas, datos.abonos], async () => {
    const abono = await datos.abonos.get(id)
    if (!abono) return
    const deuda = await datos.deudas.get(abono.deudaId)
    const abonos = await datos.abonos.where('deudaId').equals(abono.deudaId).toArray()
    const pagado = abonos.reduce((total, pago) => total + pago.monto, 0)
    await datos.abonos.delete(id)
    // No deshace una condonación manual; sí el cierre causado por pagos completos.
    if (deuda?.saldada && pagado >= deuda.monto && pagado - abono.monto < deuda.monto) {
      await datos.deudas.update(abono.deudaId, { saldada: false, fechaSaldada: undefined })
    }
  })
}

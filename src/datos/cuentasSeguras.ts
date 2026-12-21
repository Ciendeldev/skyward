import type { Table } from 'dexie'
import { BASE, convertir, hoy, type Tasas } from './moneda'
import { calcularSaldos, tasasDe } from './consultas'
import type { Abono, AjusteSaldo, Ajustes, Beneficio, Cuenta, Deuda, GastoGrupo, Grupo, Movimiento, PagoGrupo, Ritual } from './tipos'

/** El importe de salida y el de llegada están expresados en monedas distintas. */
export function crearBasePagoTarjeta(tarjeta: Cuenta, saldo: number, cuentas: Cuenta[], tasas: Tasas): Partial<Movimiento> | null {
  const disponibles = cuentas.filter(c => !c.archivada && c.tipo !== 'tarjeta' && c.id !== undefined)
  const origen = disponibles.find(c => c.tipo === 'banco' && c.moneda === tarjeta.moneda)
    ?? disponibles.find(c => c.moneda === tarjeta.moneda)
    ?? disponibles[0]
  if (!origen || tarjeta.id === undefined) return null
  const deuda = Math.max(0, -saldo)
  const tasaValida = (moneda: string) => moneda === BASE || (Number.isFinite(tasas[moneda]) && tasas[moneda] > 0)
  const puedeConvertir = origen.moneda === tarjeta.moneda || (tasaValida(origen.moneda) && tasaValida(tarjeta.moneda))
  return {
    tipo: 'transferencia', cuentaId: origen.id, cuentaDestinoId: tarjeta.id,
    moneda: origen.moneda,
    // Sin cotización se deja la salida vacía para que el usuario indique el monto real.
    monto: puedeConvertir ? convertir(deuda, tarjeta.moneda, origen.moneda, tasas) : undefined,
    // Preservar el destino evita que el redondeo de ida y vuelta deje deuda o saldo a favor.
    montoDestino: deuda,
  }
}

export interface DatosCuentasSeguras {
  cuentas: Table<Cuenta, number>
  movimientos: Table<Movimiento, number>
  rituales: Table<Ritual, number>
  deudas: Table<Deuda, number>
  abonos: Table<Abono, number>
  pagosGrupo: Table<PagoGrupo, number>
  beneficios: Table<Beneficio, number>
}

const tablasConReferencias = (datos: DatosCuentasSeguras) => [datos.cuentas, datos.movimientos, datos.rituales,
  datos.deudas, datos.abonos, datos.pagosGrupo, datos.beneficios]

/** Todas las referencias directas a una cuenta, incluso inactivas o futuras.
 * Los adjuntos/gastos compartidos referencian movimientos, no cuentas. */
export async function cuentaTieneRegistros(datos: DatosCuentasSeguras, id: number): Promise<boolean> {
  if ((await datos.cuentas.get(id))?.ajustesSaldo?.length) return true
  if (await datos.movimientos.where('cuentaId').equals(id).first()) return true
  if (await datos.movimientos.where('cuentaDestinoId').equals(id).first()) return true
  if (await datos.movimientos.filter(m => m.reintegro?.cuentaId === id).first()) return true
  if (await datos.rituales.filter(r => r.cuentaId === id || r.cuentaDestinoId === id).first()) return true
  if (await datos.deudas.filter(d => d.cuentaId === id).first()) return true
  if (await datos.abonos.filter(a => a.cuentaId === id).first()) return true
  if (await datos.pagosGrupo.filter(p => p.cuentaId === id).first()) return true
  return !!await datos.beneficios.filter(b => b.cuentaId === id).first()
}

export class MonedaConRegistrosError extends Error {
  constructor() { super('MONEDA_CON_REGISTROS'); this.name = 'MonedaConRegistrosError' }
}

export class CuentaConRegistrosError extends Error {
  constructor() { super('CUENTA_CON_REGISTROS'); this.name = 'CuentaConRegistrosError' }
}

export class SaldoInicialConRegistrosError extends Error {
  constructor() { super('SALDO_INICIAL_CON_REGISTROS'); this.name = 'SaldoInicialConRegistrosError' }
}

export class MonedaCuentaDesactualizadaError extends Error {
  constructor() { super('MONEDA_CUENTA_DESACTUALIZADA'); this.name = 'MonedaCuentaDesactualizadaError' }
}

/** Comprobar y guardar en una transacción impide eludir el bloqueo con una vista desactualizada. */
export async function guardarCuentaSegura(datos: DatosCuentasSeguras, cuenta: Cuenta, id?: number): Promise<number> {
  return datos.cuentas.db.transaction('rw', tablasConReferencias(datos), async () => {
    if (id === undefined) return datos.cuentas.add(cuenta)
    const actual = await datos.cuentas.get(id)
    if (!actual) throw new Error('CUENTA_NO_ENCONTRADA')
    if (actual.moneda !== cuenta.moneda || actual.saldoInicial !== cuenta.saldoInicial) {
      if (await cuentaTieneRegistros(datos, id)) {
        if (actual.moneda !== cuenta.moneda) throw new MonedaConRegistrosError()
        throw new SaldoInicialConRegistrosError()
      }
    }
    // Editar nombre/límite desde una vista antigua no puede borrar ajustes nuevos.
    await datos.cuentas.update(id, { ...cuenta, id, ajustesSaldo: actual.ajustesSaldo })
    return id
  })
}

/** La comprobación y el borrado comparten los bloqueos de todas las tablas
 * referenciantes: un resultado previo del formulario nunca autoriza por sí solo. */
export async function borrarCuentaSegura(datos: DatosCuentasSeguras, id: number): Promise<void> {
  return datos.cuentas.db.transaction('rw', tablasConReferencias(datos), async () => {
    if (!await datos.cuentas.get(id)) throw new Error('CUENTA_NO_ENCONTRADA')
    if (await cuentaTieneRegistros(datos, id)) throw new CuentaConRegistrosError()
    await datos.cuentas.delete(id)
  })
}

interface DatosAjusteSaldo extends DatosCuentasSeguras {
  grupos: Table<Grupo, number>
  gastosGrupo: Table<GastoGrupo, number>
  ajustes: Table<Ajustes, number>
}

/** Fija el saldo real de una fecha mediante un delta. Lee el saldo y agrega el
 * ajuste en la misma transacción: repetir el mismo saldo no duplica el ajuste. */
export async function ajustarSaldoSeguro(datos: DatosAjusteSaldo, id: number, monedaEsperada: string,
  saldoReal: number, fecha = hoy()): Promise<AjusteSaldo | null> {
  const [a, m, d] = fecha.split('-').map(Number)
  const real = new Date(0)
  real.setUTCFullYear(a, m - 1, d)
  if (!Number.isSafeInteger(saldoReal) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || a < 1 ||
      real.getUTCFullYear() !== a || real.getUTCMonth() !== m - 1 || real.getUTCDate() !== d) throw new Error('AJUSTE_SALDO_INVALIDO')
  return datos.cuentas.db.transaction('rw', [datos.cuentas, datos.movimientos, datos.deudas, datos.abonos,
    datos.grupos, datos.gastosGrupo, datos.pagosGrupo, datos.ajustes], async () => {
    const [cuentas, movs, deudas, abonos, grupos, gastosGrupo, pagosGrupo, preferencias] = await Promise.all([
      datos.cuentas.toArray(), datos.movimientos.toArray(), datos.deudas.toArray(), datos.abonos.toArray(),
      datos.grupos.toArray(), datos.gastosGrupo.toArray(), datos.pagosGrupo.toArray(), datos.ajustes.get(1),
    ])
    const cuenta = cuentas.find(c => c.id === id)
    if (!cuenta) throw new Error('CUENTA_NO_ENCONTRADA')
    if (cuenta.moneda !== monedaEsperada) throw new MonedaCuentaDesactualizadaError()
    const saldo = calcularSaldos({ cuentas, movs, deudas, abonos, grupos, gastosGrupo, pagosGrupo }, tasasDe(preferencias), fecha).porCuenta.get(id)!
    const importe = saldoReal - saldo
    if (!Number.isSafeInteger(importe)) throw new Error('AJUSTE_SALDO_INVALIDO')
    if (importe === 0) return null
    const ajuste: AjusteSaldo = { id: crypto.randomUUID(), fecha, importe }
    await datos.cuentas.update(id, { ajustesSaldo: [...(cuenta.ajustesSaldo ?? []), ajuste] })
    return ajuste
  })
}

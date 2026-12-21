import type { Movimiento } from './tipos'

/** Read-only allocation for reports. The actual rebate remains a single cash event. */
type MovimientoCalculado = Movimiento & { reintegroImputado?: number }

export function reintegroContable(m: Movimiento): number {
  const imputado = (m as MovimientoCalculado).reintegroImputado
  return imputado ?? (m.reintegro?.estado === 'recibido' ? m.reintegro.monto : 0)
}

/** Apply before filtering by date so a rebate on the first instalment reaches later months. */
export function imputarReintegrosCuotas(movimientos: Movimiento[]): Movimiento[] {
  const grupos = new Map<string, Movimiento[]>()
  for (const m of movimientos) if (m.tipo === 'gasto' && m.grupo && m.cuota) {
    const lista = grupos.get(m.grupo) ?? []
    lista.push(m); grupos.set(m.grupo, lista)
  }
  const asignados = new Map<Movimiento, number>()
  for (const lista of grupos.values()) {
    if (lista.every(m => (m as MovimientoCalculado).reintegroImputado !== undefined)) continue
    // A filtered or incomplete raw set does not contain enough information to redistribute.
    if (lista.length !== lista[0].cuota!.de || new Set(lista.map(m => m.cuota!.n)).size !== lista.length
      || lista.some(m => m.moneda !== lista[0].moneda)) continue
    const total = lista.reduce((s, m) => s + m.monto, 0)
    const devuelto = lista.reduce((s, m) => s + (m.reintegro?.estado === 'recibido' ? m.reintegro.monto : 0), 0)
    if (!Number.isSafeInteger(total) || total <= 0 || !Number.isSafeInteger(devuelto) || devuelto <= 0) continue
    const beneficio = Math.min(total, devuelto)
    const ordenadas = [...lista].sort((a, b) => a.cuota!.n - b.cuota!.n)
    const partes = ordenadas.map(m => Number(BigInt(beneficio) * BigInt(m.monto) / BigInt(total)))
    let resto = beneficio - partes.reduce((s, n) => s + n, 0)
    for (let i = 0; resto > 0; i++) if (partes[i] < ordenadas[i].monto) { partes[i]++; resto-- }
    ordenadas.forEach((m, i) => asignados.set(m, partes[i]))
  }
  return movimientos.map(m => asignados.has(m) ? { ...m, reintegroImputado: asignados.get(m) } : m)
}

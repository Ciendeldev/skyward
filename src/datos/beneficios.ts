import { aGuaranies, convertir, deTexto, mesDe, sumarDias, type Tasas } from './moneda'
import type { Beneficio, Categoria, Movimiento } from './tipos'

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

export function diaDeSemana(fecha: string): number {
  return deTexto(fecha).getDay()
}

export function describirDias(dias: number[]): string {
  if (dias.length === 0 || dias.length === 7) return 'todos los días'
  // en Paraguay la semana arranca el lunes
  const orden = [...dias].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
  return orden.map((d) => DIAS[d].toLowerCase()).join(', ')
}

/** ¿Vale este beneficio para una compra así? */
export function vale(
  b: Beneficio,
  compra: { fecha: string; cuentaId?: number; categoriaId?: number | null; lugar?: string },
  categorias: Categoria[],
): boolean {
  if (!b.activo) return false
  if (b.hasta && compra.fecha > b.hasta) return false
  if (b.cuentaId && compra.cuentaId && b.cuentaId !== compra.cuentaId) return false
  if (b.dias.length && !b.dias.includes(diaDeSemana(compra.fecha))) return false
  if (b.categoriaIds.length) {
    if (!compra.categoriaId) return false
    const madre = categorias.find((c) => c.id === compra.categoriaId)?.padreId
    if (!b.categoriaIds.includes(compra.categoriaId) && !(madre && b.categoriaIds.includes(madre))) return false
  }
  if (b.lugares.length) {
    const lugar = (compra.lugar ?? '').toLowerCase()
    if (!lugar || !b.lugares.some((l) => lugar.includes(l.toLowerCase()))) return false
  }
  return true
}

/** Cuánto del tope ya se usó en el mes, en guaraníes. */
export function usadoEnMes(b: Beneficio, movs: Movimiento[], mes: string, excepto?: number): number {
  let total = 0
  for (const m of movs) {
    if (m.beneficioId !== b.id || mesDe(m.fecha) !== mes || m.id === excepto) continue
    const ahorro = (m.descuento ?? 0) + (m.reintegro && m.reintegro.estado !== 'perdido' ? m.reintegro.monto : 0)
    total += aGuaranies(ahorro, m.moneda, m.cotizacion)
  }
  return total
}

export interface Sugerencia {
  beneficio: Beneficio
  /** En la moneda de la compra. */
  monto: number
  /** Si el tope ya no alcanza para el porcentaje completo. */
  recortado: boolean
  restaGs: number
}

/** Cuánto te toca con cada beneficio que vale para esta compra. */
export function sugerencias(
  beneficios: Beneficio[],
  compra: { fecha: string; cuentaId?: number; categoriaId?: number | null; lugar?: string; monto: number; moneda: string; id?: number },
  movs: Movimiento[],
  categorias: Categoria[],
  tasas: Tasas,
): Sugerencia[] {
  if (compra.monto <= 0) return []
  return beneficios
    .filter((b) => vale(b, compra, categorias))
    .map((b) => {
      const completo = Math.round((compra.monto * b.porcentaje) / 100)
      if (!b.tope) return { beneficio: b, monto: completo, recortado: false, restaGs: Infinity }
      const restaGs = Math.max(0, b.tope - usadoEnMes(b, movs, mesDe(compra.fecha), compra.id))
      const resta = convertir(restaGs, 'PYG', compra.moneda, tasas)
      return { beneficio: b, monto: Math.min(completo, resta), recortado: completo > resta, restaGs }
    })
    .filter((s) => s.monto > 0)
    .sort((a, b) => b.monto - a.monto)
}

export function fechaReintegro(b: Beneficio, fecha: string): string {
  return sumarDias(fecha, b.diasAcreditacion ?? 30)
}

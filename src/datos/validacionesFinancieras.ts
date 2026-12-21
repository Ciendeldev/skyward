import { t } from '../i18n'
import { aUnidad, BASE, interpretarMonto, type Tasas } from './moneda'

export function fechaFinancieraValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false
  const [a, m, d] = fecha.split('-').map(Number)
  const real = new Date(0)
  real.setUTCFullYear(a, m - 1, d)
  return a > 0 && real.getUTCFullYear() === a && real.getUTCMonth() === m - 1 && real.getUTCDate() === d
}

export function importeEnUnidades(texto: string, moneda: string, permitirCero = false): number | null {
  const numero = interpretarMonto(texto)
  if (numero === null || numero < 0) return null
  const unidades = aUnidad(numero, moneda)
  return Number.isSafeInteger(unidades) && (permitirCero ? unidades >= 0 : unidades > 0) ? unidades : null
}

export function exigirDatos(condicion: unknown): asserts condicion {
  if (!condicion) throw new Error(t('Revisá los importes, las fechas y las cuentas.'))
}

export function exigirTasas(de: string, a: string, tasas: Tasas) {
  if (de === a) return
  if (![de, a].every(m => m === BASE || (Number.isFinite(tasas[m]) && tasas[m] > 0))) {
    throw new Error(t('Cargá una cotización válida para las dos monedas.'))
  }
}

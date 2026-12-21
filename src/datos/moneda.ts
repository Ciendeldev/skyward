import type { Moneda } from './tipos'
import { obtenerLocale, t } from '../i18n'
import { interpretarImporte } from '../i18n/importes'

/** La moneda de la app: todo se suma y se compara en guaraníes. */
export const BASE = 'PYG'

export interface InfoMoneda {
  codigo: string
  nombre: string
  simbolo: string
  /** Cuántos decimales tiene: el guaraní ninguno, el dólar dos. */
  decimales: number
}

/** Las monedas que se pueden activar. Primero las de la región. */
export const CATALOGO: InfoMoneda[] = [
  { codigo: 'PYG', nombre: 'Guaraní', simbolo: 'Gs.', decimales: 0 },
  { codigo: 'USD', nombre: 'Dólar estadounidense', simbolo: 'US$', decimales: 2 },
  { codigo: 'BRL', nombre: 'Real brasileño', simbolo: 'R$', decimales: 2 },
  { codigo: 'ARS', nombre: 'Peso argentino', simbolo: 'AR$', decimales: 2 },
  { codigo: 'EUR', nombre: 'Euro', simbolo: '€', decimales: 2 },
  { codigo: 'UYU', nombre: 'Peso uruguayo', simbolo: '$U', decimales: 2 },
  { codigo: 'CLP', nombre: 'Peso chileno', simbolo: 'CLP$', decimales: 0 },
  { codigo: 'BOB', nombre: 'Boliviano', simbolo: 'Bs.', decimales: 2 },
  { codigo: 'PEN', nombre: 'Sol peruano', simbolo: 'S/', decimales: 2 },
  { codigo: 'COP', nombre: 'Peso colombiano', simbolo: 'COL$', decimales: 0 },
  { codigo: 'MXN', nombre: 'Peso mexicano', simbolo: 'MX$', decimales: 2 },
  { codigo: 'GBP', nombre: 'Libra esterlina', simbolo: '£', decimales: 2 },
  { codigo: 'JPY', nombre: 'Yen japonés', simbolo: '¥', decimales: 0 },
  { codigo: 'CNY', nombre: 'Yuan chino', simbolo: 'CN¥', decimales: 2 },
]

export function infoMoneda(codigo: Moneda): InfoMoneda {
  const moneda = CATALOGO.find((m) => m.codigo === codigo)
  return moneda ? { ...moneda, nombre: t(moneda.nombre) } : { codigo, nombre: codigo, simbolo: codigo, decimales: 2 }
}

/** Unidades mínimas por unidad: 1 para el guaraní, 100 para el dólar. */
function factor(moneda: Moneda): number {
  return 10 ** infoMoneda(moneda).decimales
}

/** Guaraníes por unidad de cada moneda. El guaraní vale 1. */
export type Tasas = Record<string, number>

/** Formatea un monto guardado en unidad mínima: Gs. 35.000, US$ 12,50, R$ 80,00. */
export function plata(monto: number, moneda: Moneda = BASE): string {
  const { simbolo, decimales } = infoMoneda(moneda)
  return simbolo + ' ' + (monto / factor(moneda)).toLocaleString(obtenerLocale(), {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
}

/** Versión corta para tarjetas: Gs. 4.085.000 → 4,09 M */
export function plataCorta(montoGs: number): string {
  const abs = Math.abs(montoGs)
  const signo = montoGs < 0 ? '-' : ''
  if (abs >= 1_000_000) return signo + (abs / 1_000_000).toLocaleString(obtenerLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' M'
  if (abs >= 1_000) return signo + Math.round(abs / 1_000).toLocaleString(obtenerLocale()) + ' k'
  return signo + abs.toString()
}

/** Lleva cualquier monto a guaraníes con la cotización dada (Gs por unidad). */
export function aGuaranies(monto: number, moneda: Moneda, cotizacion: number): number {
  return moneda === BASE ? monto : Math.round((monto / factor(moneda)) * cotizacion)
}

/** Entrada según el idioma activo; un perfil explícito mantiene estable la importación de archivos. */
export function interpretarMonto(texto: string, locale = obtenerLocale()): number | null {
  return interpretarImporte(texto, locale)
}

/** Cuánto tiempo de trabajo cuesta un gasto. El corazón de Skyward. */
export function zeitwert(montoGs: number, sueldoMensual: number, horasPorMes: number): string {
  if (!sueldoMensual || !horasPorMes) return ''
  const porHora = sueldoMensual / horasPorMes
  const minutos = Math.round((montoGs / porHora) * 60)
  if (minutos < 1) return t('menos de un minuto')
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  if (h === 0) return t(m === 1 ? '{n} minuto' : '{n} minutos', { n: m })
  if (m === 0) return t(h === 1 ? '{n} hora' : '{n} horas', { n: h })
  return t('{h} h {m} min', { h, m })
}

export function hoy(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function mesDe(fecha: string): string {
  return fecha.slice(0, 7)
}

export function nombreMes(mes: string): string {
  return new Intl.DateTimeFormat(obtenerLocale(), { month: 'long', year: 'numeric' }).format(deTexto(mes + '-01'))
}

export function fechaCorta(fecha: string): string {
  const ahora = hoy()
  if (fecha === ahora) return t('hoy')
  const ayer = new Date()
  ayer.setDate(ayer.getDate() - 1)
  const sAyer = `${ayer.getFullYear()}-${String(ayer.getMonth() + 1).padStart(2, '0')}-${String(ayer.getDate()).padStart(2, '0')}`
  if (fecha === sAyer) return t('ayer')
  return new Intl.DateTimeFormat(obtenerLocale(), { day: 'numeric', month: 'short' }).format(deTexto(fecha))
}

/** Date → yyyy-mm-dd en hora local (toISOString usa UTC y a la noche cambia el día). */
export function aTexto(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function deTexto(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export function sumarDias(fecha: string, n: number): string {
  const d = deTexto(fecha)
  d.setDate(d.getDate() + n)
  return aTexto(d)
}

/** Suma meses sin desbordar: 31 de enero + 1 mes = 28 (o 29) de febrero. */
export function sumarMeses(fecha: string, n: number, diaDeseado?: number): string {
  const [a, m, d] = fecha.split('-').map(Number)
  const dia = diaDeseado ?? d
  const destino = new Date(a, m - 1 + n, 1)
  const ultimo = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate()
  destino.setDate(Math.min(dia, ultimo))
  return aTexto(destino)
}

export function mesActual(): string {
  return hoy().slice(0, 7)
}

export function moverMes(mes: string, n: number): string {
  return sumarMeses(mes + '-01', n).slice(0, 7)
}

export function diasDelMes(mes: string): number {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m, 0).getDate()
}

/** Días entre hoy y una fecha: negativo si ya pasó. */
export function diasHasta(fecha: string): number {
  return Math.round((deTexto(fecha).getTime() - deTexto(hoy()).getTime()) / 86_400_000)
}

export function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat(obtenerLocale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(deTexto(fecha))
}

/** Monto escrito por el usuario → unidad mínima de la moneda. */
export function aUnidad(valor: number, moneda: Moneda): number {
  return Math.round(valor * factor(moneda))
}

/** Unidad mínima → número para mostrar en un campo de texto. */
export function deUnidad(monto: number, moneda: Moneda): string {
  return infoMoneda(moneda).decimales ? String(monto / factor(moneda)).replace('.', ',') : String(monto)
}

/** Convierte entre dos monedas pasando por el guaraní. */
export function convertir(monto: number, de: Moneda, a: Moneda, tasas: Tasas): number {
  if (de === a) return monto
  const gs = aGuaranies(monto, de, tasas[de] ?? 0)
  if (a === BASE) return gs
  const tasa = tasas[a]
  return tasa ? Math.round((gs / tasa) * factor(a)) : 0
}

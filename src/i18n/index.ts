import { useSyncExternalStore } from 'react'
import { catalogo } from './catalogo'

export type Idioma = 'es' | 'pt' | 'en' | 'ja'
export const LOCALES: Record<Idioma, string> = { es: 'es-PY', pt: 'pt-BR', en: 'en-US', ja: 'ja-JP' }
export const IDIOMAS: { id: Idioma; nombre: string }[] = [
  { id: 'es', nombre: 'Español' }, { id: 'pt', nombre: 'Português' },
  { id: 'en', nombre: 'English' }, { id: 'ja', nombre: '日本語' },
]

let actual: Idioma = 'es'
const oyentes = new Set<() => void>()
const suscribir = (oyente: () => void) => { oyentes.add(oyente); return () => { oyentes.delete(oyente) } }

export function establecerIdioma(idioma: Idioma): void {
  const siguiente = Object.prototype.hasOwnProperty.call(LOCALES, idioma) ? idioma : 'es'
  if (actual === siguiente) return
  actual = siguiente
  oyentes.forEach((oyente) => oyente())
}

export function obtenerIdioma(): Idioma { return actual }
export function obtenerLocale(): string { return LOCALES[actual] }
export function useIdioma(): Idioma { return useSyncExternalStore(suscribir, obtenerIdioma, () => 'es') }

/** Sólo textos de interfaz. Los nombres, notas y comercios del usuario no son claves. */
export function t(texto: string, params?: Record<string, string | number>): string {
  const traducido = actual === 'es' ? texto : catalogo[texto]?.[actual] ?? texto
  return params ? traducido.replace(/\{([\w]+)\}/g, (original, nombre: string) =>
    params[nombre] === undefined ? original : String(params[nombre])) : traducido
}

export function numero(valor: number, opciones?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(obtenerLocale(), opciones).format(valor)
}

export function diaSemana(dia: number, corto = false): string {
  return new Intl.DateTimeFormat(obtenerLocale(), { weekday: corto ? 'short' : 'long' })
    .format(new Date(2026, 0, 4 + dia, 12))
}

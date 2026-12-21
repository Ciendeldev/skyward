import type { Quien } from '../ui/piezas'

export const GESTOS_ANIMADOS = ['reposo', 'hablar', 'celebrar', 'magia', 'saludar', 'leer', 'dormir', 'sorpresa', 'pensar', 'caminar', 'reir', 'comer', 'bailar', 'estornudar', 'bostezar', 'presumir'] as const
export type EstadoAnimacion = typeof GESTOS_ANIMADOS[number]

/** Different orders keep the party from acting in unison. Every turn is a real sprite row. */
export const RUTINAS: Record<Quien, readonly EstadoAnimacion[]> = {
  frieren: ['leer', 'presumir', 'bostezar', 'comer', 'pensar', 'reir', 'dormir', 'saludar', 'magia', 'sorpresa', 'caminar', 'celebrar', 'estornudar', 'hablar', 'bailar'],
  fern: ['pensar', 'comer', 'leer', 'saludar', 'reir', 'magia', 'caminar', 'sorpresa', 'bostezar', 'hablar', 'celebrar', 'presumir', 'estornudar', 'bailar', 'dormir'],
  stark: ['saludar', 'bailar', 'caminar', 'sorpresa', 'reir', 'celebrar', 'presumir', 'comer', 'pensar', 'dormir', 'bostezar', 'hablar', 'leer', 'estornudar', 'magia'],
  himmel: ['saludar', 'presumir', 'celebrar', 'caminar', 'bailar', 'pensar', 'leer', 'reir', 'hablar', 'sorpresa', 'comer', 'magia', 'estornudar', 'bostezar', 'dormir'],
  heiter: ['hablar', 'reir', 'comer', 'leer', 'bostezar', 'dormir', 'saludar', 'pensar', 'presumir', 'celebrar', 'magia', 'bailar', 'caminar', 'estornudar', 'sorpresa'],
  eisen: ['pensar', 'comer', 'caminar', 'presumir', 'leer', 'saludar', 'reir', 'dormir', 'celebrar', 'bostezar', 'sorpresa', 'bailar', 'hablar', 'estornudar', 'magia'],
}

export function siguienteGesto(opciones: readonly EstadoAnimacion[], anterior?: EstadoAnimacion): EstadoAnimacion {
  const indice = anterior ? opciones.indexOf(anterior) : -1
  return opciones[(indice + 1) % opciones.length] ?? 'reposo'
}

export function gestosDeSeccion(seccion: string): readonly EstadoAnimacion[] {
  if (seccion === 'zauberbuch' || seccion === 'chronik') return ['leer', 'pensar', 'hablar', 'magia', 'saludar', 'sorpresa', 'reir', 'bostezar']
  if (seccion === 'schatzkammer') return ['celebrar', 'magia', 'pensar', 'saludar', 'leer', 'sorpresa', 'presumir', 'bailar']
  if (seccion === 'gefaehrten') return ['saludar', 'hablar', 'caminar', 'celebrar', 'pensar', 'leer', 'reir', 'comer', 'bailar']
  return RUTINAS.frieren
}

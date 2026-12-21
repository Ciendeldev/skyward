import type { Categoria } from '../datos/tipos'
import type { Quien } from '../ui/piezas'
import { FRASES_GASTOS, type ContextoGasto } from './frasesGastos'
import { siguienteGesto, type EstadoAnimacion } from './actuaciones'

export const COMPANEROS_GASTOS: readonly Quien[] = ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']
export type GestoGasto = Exclude<EstadoAnimacion, 'reposo'>
export type EscenaFrieren = 'tranquila' | 'mimico' | 'magia'

const CONTEXTOS: Record<string, ContextoGasto> = {
  alimentacion: 'comida', restaurantes: 'comida',
  vivienda: 'hogar', servicios: 'hogar', hogar: 'hogar', telecomunicaciones: 'hogar',
  transporte: 'viaje', vehiculo: 'viaje', viajes: 'viaje',
  salud: 'bienestar', 'cuidado-personal': 'bienestar', mascotas: 'bienestar',
  educacion: 'aprendizaje', software: 'aprendizaje', tecnologia: 'aprendizaje',
  ocio: 'ocio', streaming: 'ocio', regalos: 'ocio',
}

/** Uses catalogue metadata, never notes, merchants, balances or private names. */
export function contextoDelGasto(categoria?: Pick<Categoria, 'catalogoId'>): ContextoGasto {
  const id = categoria?.catalogoId
  if (!id) return 'general'
  return CONTEXTOS[id] ?? CONTEXTOS[id.replace(/-\d+$/, '')] ?? 'general'
}

function elegir<T>(opciones: readonly T[], azar: () => number): T {
  const valor = azar()
  const indice = Math.floor((Number.isFinite(valor) ? Math.max(0, Math.min(0.999999999, valor)) : 0) * opciones.length)
  return opciones[indice]
}

export interface ReaccionGastoElegida {
  quien: Quien
  fraseId: string
  gesto: GestoGasto
  escena: EscenaFrieren
}

const GESTOS: Record<ContextoGasto, readonly GestoGasto[]> = {
  comida: ['hablar', 'pensar', 'leer', 'saludar', 'celebrar'],
  hogar: ['pensar', 'leer', 'hablar', 'magia', 'saludar'],
  viaje: ['caminar', 'saludar', 'pensar', 'hablar', 'celebrar'],
  bienestar: ['saludar', 'pensar', 'leer', 'hablar', 'magia'],
  aprendizaje: ['leer', 'pensar', 'magia', 'hablar', 'saludar'],
  ocio: ['sorpresa', 'celebrar', 'magia', 'dormir', 'hablar', 'saludar'],
  general: ['hablar', 'leer', 'pensar', 'saludar', 'magia', 'caminar', 'sorpresa'],
}
const ESCENAS: Record<ContextoGasto, readonly EscenaFrieren[]> = {
  comida: ['tranquila', 'mimico'], hogar: ['tranquila', 'magia'], viaje: ['mimico', 'tranquila'],
  bienestar: ['tranquila', 'magia'], aprendizaje: ['magia', 'tranquila'],
  ocio: ['mimico', 'magia'], general: ['tranquila', 'magia', 'mimico'],
}

/** Pure selection; injectable randomness makes rotation verifiable without a database. */
export function elegirReaccionGasto({ contexto, anterior, personaje, ultimas = {}, azar = Math.random }: {
  contexto: ContextoGasto
  anterior?: ReaccionGastoElegida
  personaje?: Quien
  ultimas?: Partial<Record<Quien, string>>
  azar?: () => number
}): ReaccionGastoElegida {
  const quien = personaje ?? elegir(COMPANEROS_GASTOS.filter((p) => p !== anterior?.quien), azar)
  const propias = FRASES_GASTOS[quien]
  const contextuales = propias.filter((f) => f.contextos.includes(contexto))
  const candidatas = contextuales.length > 0 ? contextuales : propias.filter((f) => f.contextos.includes('general'))
  const anteriores = ultimas[quien] ?? (anterior?.quien === quien ? anterior.fraseId : undefined)
  const distintas = candidatas.filter((f) => f.id !== anteriores)
  const frase = elegir(distintas.length > 0 ? distintas : candidatas, azar)
  const escenas = ESCENAS[contexto].filter((e) => e !== anterior?.escena)
  return {
    quien, fraseId: frase.id,
    gesto: (anterior ? siguienteGesto(GESTOS[contexto], anterior.gesto) : elegir(GESTOS[contexto], azar)) as GestoGasto,
    escena: elegir(escenas.length > 0 ? escenas : ESCENAS[contexto], azar),
  }
}

/** Two short, finite poses. Rest afterward; no congratulation based on spending size. */
export function secuenciaDelGesto(gesto: GestoGasto): readonly { estado: GestoGasto; duracion: number }[] {
  return gesto === 'hablar'
    ? [{ estado: 'hablar', duracion: 3400 }]
    : [{ estado: gesto, duracion: 2400 }, { estado: 'hablar', duracion: 3400 }]
}

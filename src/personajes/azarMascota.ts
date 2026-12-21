import { RUTINAS, type EstadoAnimacion } from './actuaciones'
import type { Quien } from '../ui/piezas'

/** Una bolsa por personaje: todas las actuaciones aparecen antes de repetir. */
export function bolsaDeGestos(quien: Quien, anterior?: EstadoAnimacion, azar = Math.random): EstadoAnimacion[] {
  const bolsa = [...new Set(RUTINAS[quien])]
  for (let i = bolsa.length - 1; i > 0; i--) {
    const valor = azar()
    const j = Math.floor(Math.max(0, Math.min(0.999999, Number.isFinite(valor) ? valor : 0)) * (i + 1))
    ;[bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]]
  }
  if (bolsa.length > 1 && bolsa[0] === anterior) [bolsa[0], bolsa[1]] = [bolsa[1], bolsa[0]]
  return bolsa
}

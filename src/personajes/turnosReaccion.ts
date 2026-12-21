import type { Quien } from '../ui/piezas'
import { COMPANEROS_GASTOS } from './reaccionesGastos'

/** A round gives everyone a turn. Changing categories does not restart the round. */
export function siguienteTurnoGrupo(pendientes: readonly Quien[], anterior?: Quien, azar: () => number = Math.random): {
  quien: Quien; pendientes: Quien[]
} {
  const ronda = pendientes.length ? [...pendientes] : [...COMPANEROS_GASTOS]
  const distintas = ronda.filter(quien => quien !== anterior)
  const opciones = distintas.length ? distintas : ronda
  const valor = azar()
  const indice = Number.isFinite(valor) ? Math.max(0, Math.min(opciones.length - 1, Math.floor(valor * opciones.length))) : 0
  const quien = opciones[indice]
  return { quien, pendientes: ronda.filter(p => p !== quien) }
}

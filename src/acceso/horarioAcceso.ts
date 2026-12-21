export type AmbienteAcceso = 'auto' | 'dia' | 'noche'

/** Horario local del dispositivo, sin convertir la fecha a UTC. */
export function ambienteSegunHora(fecha = new Date()): Exclude<AmbienteAcceso, 'auto'> {
  return fecha.getHours() >= 6 && fecha.getHours() < 18 ? 'dia' : 'noche'
}

export function milisegundosHastaCambio(fecha = new Date()): number {
  const siguiente = new Date(fecha)
  if (fecha.getHours() < 6) siguiente.setHours(6, 0, 0, 0)
  else if (fecha.getHours() < 18) siguiente.setHours(18, 0, 0, 0)
  else { siguiente.setDate(siguiente.getDate() + 1); siguiente.setHours(6, 0, 0, 0) }
  return Math.max(1, siguiente.getTime() - fecha.getTime())
}

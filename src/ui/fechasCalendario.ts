/** Fechas civiles del dispositivo: nunca se convierten a UTC para mostrarlas. */
export function fechaLocal(ahora = new Date()): string {
  return `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`
}

export function desdeFechaLocal(fecha: string): Date {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha)
  if (!partes) throw new Error('Fecha civil inválida')
  const [, anio, mes, dia] = partes.map(Number)
  const valor = new Date(0)
  valor.setFullYear(anio, mes - 1, dia)
  valor.setHours(12, 0, 0, 0)
  if (fechaLocal(valor) !== fecha) throw new Error('Fecha civil inválida')
  return valor
}

export function moverDia(fecha: string, cantidad: number): string {
  const valor = desdeFechaLocal(fecha)
  valor.setDate(valor.getDate() + cantidad)
  return fechaLocal(valor)
}

export function fechaEnMes(fecha: string, mes: string): string {
  const destino = desdeFechaLocal(`${mes}-01`)
  destino.setMonth(destino.getMonth() + 1, 0)
  return `${mes}-${String(Math.min(desdeFechaLocal(fecha).getDate(), destino.getDate())).padStart(2, '0')}`
}

export function celdasMes(mes: string): (string | null)[] {
  const primero = desdeFechaLocal(`${mes}-01`)
  const vacias = (primero.getDay() + 6) % 7
  const ultimo = new Date(primero)
  ultimo.setMonth(ultimo.getMonth() + 1, 0)
  const celdas: (string | null)[] = [
    ...Array<null>(vacias).fill(null),
    ...Array.from({ length: ultimo.getDate() }, (_, dia) => `${mes}-${String(dia + 1).padStart(2, '0')}`),
  ]
  while (celdas.length % 7) celdas.push(null)
  return celdas
}

export function inicioSemana(fecha: string): string {
  return moverDia(fecha, -((desdeFechaLocal(fecha).getDay() + 6) % 7))
}

export function proximaMedianoche(ahora: Date): number {
  const siguiente = new Date(ahora)
  siguiente.setDate(siguiente.getDate() + 1)
  siguiente.setHours(0, 0, 0, 50)
  return Math.max(50, siguiente.getTime() - ahora.getTime())
}

export function resolverFechaInicio(explicita: string | null, ahora: Date | string): string {
  return explicita ?? (typeof ahora === 'string' ? ahora : fechaLocal(ahora))
}

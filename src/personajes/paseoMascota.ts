export interface PaseoMascota {
  x: number
  direccion: 'izquierda' | 'derecha'
  origen: number
  destino: number
  andando: boolean
}

export function crearPaseo(): PaseoMascota {
  return { x: 0, direccion: 'izquierda', origen: 0, destino: 0, andando: false }
}

/** Un paseo corto por actuación; sólo gira cuando comienza otro desde un borde. */
export function iniciarPaseo(actual: PaseoMascota, limite: number): PaseoMascota {
  const ancho = Number.isFinite(limite) ? Math.max(0, limite) : 0
  const x = Math.max(-ancho, Math.min(0, actual.x))
  let direccion = actual.direccion
  if (x <= -ancho && direccion === 'izquierda') direccion = 'derecha'
  else if (x >= 0 && direccion === 'derecha') direccion = 'izquierda'
  const destino = Math.max(-ancho, Math.min(0, x + (direccion === 'izquierda' ? -64 : 64)))
  return { x, direccion, origen: x, destino, andando: destino !== x }
}

/** El mismo fotograma que mueve las piernas mueve la posición, sin un segundo reloj. */
export function avanzarPaseo(actual: PaseoMascota, indice: number, total: number): PaseoMascota {
  if (!actual.andando || !Number.isFinite(indice) || !Number.isFinite(total) || total <= 0) return actual
  const progreso = Math.max(0, Math.min(1, indice / total))
  return { ...actual, x: Math.round(actual.origen + (actual.destino - actual.origen) * progreso), andando: progreso < 1 }
}

export function detenerPaseo(actual: PaseoMascota): PaseoMascota {
  return actual.andando ? { ...actual, origen: actual.x, destino: actual.x, andando: false } : actual
}

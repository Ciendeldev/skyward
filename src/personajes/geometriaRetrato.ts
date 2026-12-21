import type { Quien } from '../ui/piezas'

export type HojaRetrato = 'normal' | 'magia' | 'mimico'
type Caja = readonly [izquierda: number, arriba: number, derecha: number, abajo: number]

/** Envolvente común de los 128 fotogramas, relativa a los pies. Frieren incluye las dos
 * escenas de 24 fotogramas: no se vuelve a medir ni escalar al cambiar de gesto.
 * Los extremos derechos/inferiores son exclusivos, como los bbox de los PNG.
 */
const ENCUADRES: Record<Quien, { caja: Caja; anclaX: number; piesOrigen: number; altoCuerpo: number }> = {
  // Alturas medidas de cabeza a suela en el original, sin armas, efectos ni
  // cuernos de Eisen. Stark tiene el hacha un píxel más abajo que sus botas;
  // Himmel tiene una punta de capa bajo sus botas. No son la línea de suelo.
  frieren: { caja: [-37, -64, 57, 10], anclaX: 42, piesOrigen: 88, altoCuerpo: 43 },
  fern: { caja: [-25, -55, 25, 2], anclaX: 48, piesOrigen: 88, altoCuerpo: 42 },
  stark: { caja: [-37, -51, 29, 3], anclaX: 48, piesOrigen: 87, altoCuerpo: 44 },
  himmel: { caja: [-30, -86, 29, 3], anclaX: 48, piesOrigen: 87, altoCuerpo: 79 },
  heiter: { caja: [-32, -84, 32, 2], anclaX: 48, piesOrigen: 88, altoCuerpo: 77 },
  eisen: { caja: [-44, -79, 41, 2], anclaX: 48, piesOrigen: 88, altoCuerpo: 64 },
}

export function geometriaRetrato(quien: Quien, tam: number, hoja: HojaRetrato = 'normal') {
  const tamaño = Number.isFinite(tam) && tam > 0 ? tam : 128
  const perfil = ENCUADRES[quien]
  const [izquierda, arriba, derecha, abajo] = perfil.caja
  const anchoVisible = derecha - izquierda
  // Frieren ya era la referencia pequeña: conserva su escala anterior, incluida
  // la reserva de sus escenas especiales (96px de ancho y 76px de alto útiles).
  // En 192px da 2× y un cuerpo de 86px; no se agranda para alcanzar a los demás.
  const maximaReferencia = Math.min(tamaño / 96, tamaño / 76)
  const escalaReferencia = maximaReferencia >= 1 ? Math.floor(maximaReferencia) : maximaReferencia
  // Eisen conserva su constitución ancha, pero es más bajo incluso con casco y cuernos.
  const proporcion = quien === 'eisen' ? 0.72 : 1
  const altoObjetivo = ENCUADRES.frieren.altoCuerpo * escalaReferencia * proporcion
  const piesY = tamaño - 11 * escalaReferencia
  const escalaCorporal = altoObjetivo / perfil.altoCuerpo
  const entera = Math.round(escalaCorporal)
  // Mantener bloques enteros si la diferencia corporal no supera el 3%.
  // El arte de mayor resolución necesita escala fraccionaria fija; redondearlo
  // a 1× o 2× volvería a producir diferencias de altura de hasta el doble.
  const preferida = entera > 0 && Math.abs(entera * perfil.altoCuerpo - altoObjetivo) / altoObjetivo <= 0.03
    ? entera : escalaCorporal
  const maxima = Math.min(tamaño / (anchoVisible + 2), piesY / (-arriba + 1), (tamaño - piesY) / (abajo + 1))
  const escala = Math.min(preferida, maxima)
  const anclaX = Math.floor((tamaño - anchoVisible * escala) / 2) - izquierda * escala
  const especial = quien === 'frieren' && hoja !== 'normal'
  const origenX = especial ? hoja === 'magia' ? 55 : 39 : perfil.anclaX
  const origenY = especial ? 84 : perfil.piesOrigen
  return {
    tamaño, escala, anclaX, piesY,
    izquierda: anclaX - origenX * escala,
    arriba: piesY - origenY * escala,
    anchoFotograma: (especial ? 112 : 96) * escala,
    altoFotograma: 96 * escala,
    cajaVisible: [anclaX + izquierda * escala, piesY + arriba * escala,
      anclaX + derecha * escala, piesY + abajo * escala] as Caja,
  }
}

export function fotogramaDeProgreso(progreso: number, cantidad: number): number {
  const valor = Number.isFinite(progreso) ? Math.max(0, Math.min(1, progreso)) : 0
  // El índice más cercano evita perder un paso por 13 / 23 * 23 = 12.999…
  return Math.round(valor * Math.max(0, cantidad - 1))
}

export function limitarFotograma(fotograma: number, cantidad: number): number {
  return Math.max(0, Math.min(Math.max(0, cantidad - 1), Math.floor(fotograma)))
}

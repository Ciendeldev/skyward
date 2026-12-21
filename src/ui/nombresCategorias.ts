import type { Categoria } from '../datos/tipos'
import { obtenerIdioma } from '../i18n'
import { CATEGORIAS_TRADUCIDAS, type TraduccionCategoriaCatalogo } from '../i18n/categoriasCatalogo'

export type DatosNombreCategoria = Pick<Categoria, 'nombre' | 'mote'> & Partial<Pick<Categoria, 'catalogoId'>>

/** Exact pairs recognized by the additive catalogue installer. The key is required:
 * matching a user's text alone must never turn it into a translation key. */
const ALIAS_DE_FABRICA: Record<string, readonly (readonly [string, string])[]> = {
  alimentacion: [['Comida y súper', 'Provisiones']],
  vivienda: [['Alquiler y servicios', 'Refugio']],
  transporte: [['Nafta y transporte', 'Viaje']],
  ocio: [['Ocio y caprichos', 'Magia inútil']],
  streaming: [['Suscripciones', 'Pactos']],
  ropa: [['Ropa', 'Manto']],
  regalos: [['Regalos', 'Ofrendas']],
  educacion: [['Educación', 'Estudios']],
  comisiones: [['Intereses y comisiones', 'Tributo']],
  sueldos: [['Sueldo', 'El sueldo']],
  honorarios: [['Freelance', 'Encargos']],
  'alimentacion-1': [['Supermercado', 'Súper']],
  'transporte-1': [['Colectivo', 'Colectivo']],
  'transporte-2': [['Bolt / Uber', 'Carruaje']],
}

function deFabrica(categoria: DatosNombreCategoria): TraduccionCategoriaCatalogo | undefined {
  const clave = categoria.catalogoId
  if (!clave || !Object.prototype.hasOwnProperty.call(CATEGORIAS_TRADUCIDAS, clave)) return undefined
  const canon = CATEGORIAS_TRADUCIDAS[clave]
  const original = categoria.nombre === canon.es && categoria.mote === canon.mote
  const anterior = ALIAS_DE_FABRICA[clave]?.some(([nombre, mote]) =>
    categoria.nombre === nombre && categoria.mote === mote)
  return original || anterior ? canon : undefined
}

/** Translates untouched factory values only. Persisted names and IDs never change. */
export function nombreCategoria(categoria: DatosNombreCategoria): string {
  const canon = deFabrica(categoria)
  return canon ? canon[obtenerIdioma()] : categoria.nombre || categoria.mote
}

/** Factory children have no thematic nickname. Compare stored values, not translations. */
export function moteCategoria(categoria: DatosNombreCategoria): string {
  if (deFabrica(categoria)?.esSubcategoria) return ''
  return categoria.mote && categoria.mote !== categoria.nombre ? categoria.mote : ''
}

export function tituloCategoria(categoria: DatosNombreCategoria): string {
  return moteCategoria(categoria) || nombreCategoria(categoria)
}

export function descripcionCategoria(categoria: DatosNombreCategoria): string {
  const nombre = nombreCategoria(categoria)
  const mote = moteCategoria(categoria)
  return mote && mote !== nombre ? nombre : ''
}

/** Plain-text counterpart for selectors, accessible labels and compact sentences. */
export function etiquetaCategoria(categoria: DatosNombreCategoria): string {
  const titulo = tituloCategoria(categoria)
  const descripcion = descripcionCategoria(categoria)
  return descripcion ? `${titulo} (${descripcion})` : titulo
}

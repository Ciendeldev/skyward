import type { Table } from 'dexie'
import { CATEGORIAS_PROPUESTAS } from '../catalogos/proveedores'
import type { Categoria } from './tipos'

/** Exact factory spellings only. A renamed/custom category is never inferred by nickname alone. */
const PADRES_ANTERIORES: Record<string, readonly [string, string][]> = {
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
}

/** These exact pairs are only considered under the already matched parent.
 * Delivery under the old food category, for example, is not moved to Restaurants. */
const HIJAS_ANTERIORES: Record<string, readonly [string, string][]> = {
  'alimentacion-1': [['Supermercado', 'Súper']],
  'transporte-1': [['Colectivo', 'Colectivo']],
  'transporte-2': [['Bolt / Uber', 'Carruaje']],
}

export interface ResultadoInstalacionCategorias {
  padresAgregados: number
  subcategoriasAgregadas: number
  vinculadas: number
}

/** Additive and atomic: never renames, deletes, reorders, reparents or changes budgets.
 * Stable catalogue keys survive user renames. Concurrent tabs serialize on this table.
 * No schema upgrade/index is required for an optional, non-unique metadata field. */
export async function instalarCatalogoCategorias(tabla: Table<Categoria, number>): Promise<ResultadoInstalacionCategorias> {
  return tabla.db.transaction('rw', tabla, async () => {
    const actuales = (await tabla.toArray()).sort((a, b) => a.id! - b.id!)
    const resultado: ResultadoInstalacionCategorias = { padresAgregados: 0, subcategoriasAgregadas: 0, vinculadas: 0 }
    const claves = new Set<string>()
    for (const propuesta of CATEGORIAS_PROPUESTAS) {
      for (const id of [propuesta.id, ...propuesta.subcategorias.map(s => s.id)]) {
        if (claves.has(id)) throw new Error(`Clave repetida en el catálogo de categorías: ${id}`)
        claves.add(id)
      }
    }

    const obtener = async (catalogoId: string, tipo: Categoria['tipo'], nombre: string, mote: string,
      icono: string, padreId: number | undefined, alias: readonly [string, string][]): Promise<Categoria> => {
      const porClave = actuales.filter(c => c.catalogoId === catalogoId)
      if (porClave.length > 1 || porClave.some(c => c.tipo !== tipo || c.padreId !== padreId)) {
        throw new Error(`La clave de catálogo ${catalogoId} tiene vínculos incompatibles. No se modificaron categorías.`)
      }
      if (porClave.length === 1) return porClave[0]

      // With several identical candidates we cannot choose safely: preserve all and add a new canonical row.
      const parejas: readonly (readonly [string, string])[] = [[nombre, mote], ...alias]
      const coincidencias = actuales.filter(c => !c.catalogoId && c.tipo === tipo && c.padreId === padreId &&
        parejas.some(([n, m]) => c.nombre === n && c.mote === m))
      if (coincidencias.length === 1) {
        const categoria = coincidencias[0]
        await tabla.update(categoria.id!, { catalogoId })
        categoria.catalogoId = catalogoId
        resultado.vinculadas++
        return categoria
      }

      const orden = actuales.filter(c => c.tipo === tipo && c.padreId === padreId)
        .reduce((max, c) => Math.max(max, c.orden), 0) + 1
      const nueva: Categoria = { catalogoId, nombre, mote, tipo, icono, limite: 0, orden, archivada: false,
        ...(padreId === undefined ? {} : { padreId }) }
      nueva.id = await tabla.add(nueva)
      actuales.push(nueva)
      if (padreId === undefined) resultado.padresAgregados++
      else resultado.subcategoriasAgregadas++
      return nueva
    }

    for (const propuesta of CATEGORIAS_PROPUESTAS) {
      const icono = `catalogo:${propuesta.id}`
      const padre = await obtener(propuesta.id, propuesta.tipo, propuesta.nombre, propuesta.mote,
        icono, undefined, PADRES_ANTERIORES[propuesta.id] ?? [])
      for (const hija of propuesta.subcategorias) {
        await obtener(hija.id, propuesta.tipo, hija.nombre, hija.nombre, icono, padre.id!, HIJAS_ANTERIORES[hija.id] ?? [])
      }
    }
    return resultado
  })
}

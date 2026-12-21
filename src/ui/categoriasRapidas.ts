import type { Categoria, Movimiento } from '../datos/tipos'

type UsoCategoria = Pick<Movimiento, 'tipo' | 'categoriaId' | 'fecha' | 'grupo'>

/** La lectura de una categoría nunca cambia el ID que guarda el movimiento. */
export function raizCategoria(id: number | null, categorias: readonly Categoria[]): Categoria | undefined {
  const porId = new Map(categorias.map(c => [c.id, c]))
  let actual = id === null ? undefined : porId.get(id)
  const visitadas = new Set<number>()
  while (actual?.padreId && !visitadas.has(actual.padreId)) {
    visitadas.add(actual.id!)
    const padre = porId.get(actual.padreId)
    if (!padre || padre.tipo !== actual.tipo) break
    actual = padre
  }
  return actual
}

/** Uso reciente, después recencia, después orden. Una compra en cuotas cuenta una vez.
 * La selección vigente (incluso archivada) permanece visible sin alterar el histórico. */
export function seleccionarCategoriasRapidas({ categorias, movimientos, tipo, seleccionId, desde, hasta, limite = 6 }: {
  categorias: readonly Categoria[]
  movimientos: readonly UsoCategoria[]
  tipo: Categoria['tipo']
  seleccionId: number | null
  desde: string
  hasta: string
  limite?: number
}): Categoria[] {
  const maximo = Math.max(1, Math.floor(limite))
  const candidatas = categorias.filter(c => c.id !== undefined && c.tipo === tipo && !c.padreId && !c.archivada)
  const usos = new Map<number, { cantidad: number; ultima: string }>()
  const compras = new Set<string>()
  for (const m of movimientos) {
    if (m.tipo !== tipo || m.fecha < desde || m.fecha > hasta) continue
    const raiz = raizCategoria(m.categoriaId, categorias)
    if (raiz?.id === undefined || raiz.tipo !== tipo || raiz.archivada) continue
    const uso = usos.get(raiz.id) ?? { cantidad: 0, ultima: '' }
    const clave = m.grupo ? `${raiz.id}:${m.grupo}` : null
    if (!clave || !compras.has(clave)) uso.cantidad++
    if (clave) compras.add(clave)
    if (m.fecha > uso.ultima) uso.ultima = m.fecha
    usos.set(raiz.id, uso)
  }
  const ordenadas = candidatas.sort((a, b) => {
    const ua = usos.get(a.id!), ub = usos.get(b.id!)
    return (ub?.cantidad ?? 0) - (ua?.cantidad ?? 0)
      || (ub?.ultima ?? '').localeCompare(ua?.ultima ?? '')
      || a.orden - b.orden || a.id! - b.id!
  })
  const resultado = ordenadas.slice(0, maximo)
  const vigente = raizCategoria(seleccionId, categorias)
  if (vigente?.tipo === tipo && vigente.id !== undefined && !resultado.some(c => c.id === vigente.id)) {
    if (resultado.length >= maximo) resultado.pop()
    resultado.push(vigente)
  }
  return resultado
}

const normalizar = (texto: string) => texto.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase()

/** Busca nombres del usuario y traducciones visibles, sin sobrescribir ninguno. */
export function buscarCategorias({ categorias, tipo, consulta, seleccionId, etiqueta }: {
  categorias: readonly Categoria[]
  tipo: Categoria['tipo']
  consulta: string
  seleccionId: number | null
  etiqueta: (categoria: Categoria) => string
}): Categoria[] {
  const terminos = normalizar(consulta).trim().split(/\s+/u).filter(Boolean)
  const raizVigente = raizCategoria(seleccionId, categorias)
  return categorias.filter(c => {
    if (c.tipo !== tipo || c.id === undefined) return false
    if (c.archivada && c.id !== seleccionId && c.id !== raizVigente?.id) return false
    const raiz = raizCategoria(c.id, categorias)
    if (raiz?.archivada && raiz.id !== raizVigente?.id) return false
    if (!terminos.length) return !c.padreId || c.id === seleccionId
    const texto = normalizar([c.nombre, c.mote, etiqueta(c), raiz ? etiqueta(raiz) : ''].join(' '))
    return terminos.every(termino => texto.includes(termino))
  }).sort((a, b) => a.orden - b.orden || a.id! - b.id!)
}

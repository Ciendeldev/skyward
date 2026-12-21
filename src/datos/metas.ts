import { db } from './db'
import type { Meta } from './tipos'
import { exigirDatos, fechaFinancieraValida } from './validacionesFinancieras'

export async function guardarMeta(meta: Meta): Promise<number> {
  exigirDatos(meta.nombre.trim() && Number.isSafeInteger(meta.objetivo) && meta.objetivo > 0
    && Number.isSafeInteger(meta.acumulado) && meta.acumulado >= 0
    && (!meta.fechaObjetivo || fechaFinancieraValida(meta.fechaObjetivo)))
  return db.transaction('rw', db.metas, async () => {
    if (meta.id) exigirDatos(await db.metas.get(meta.id))
    return db.metas.put(meta)
  })
}

/** Goal savings are a planning balance, not an additional account movement. */
export async function aportarMeta(id: number, importe: number, signo: 1 | -1): Promise<{ antes: Meta; acumulado: number }> {
  exigirDatos(Number.isSafeInteger(importe) && importe > 0 && (signo === 1 || signo === -1))
  return db.transaction('rw', db.metas, async () => {
    const antes = await db.metas.get(id)
    exigirDatos(antes)
    const acumulado = antes.acumulado + signo * importe
    exigirDatos(Number.isSafeInteger(acumulado) && acumulado >= 0)
    await db.metas.update(id, { acumulado })
    return { antes, acumulado }
  })
}

import { db } from './db'
import { convertir, plata, type Tasas } from './moneda'
import { t } from '../i18n'
import { cuentaAdmiteMetodo } from './metodosPago'
import { exigirDatos, exigirTasas, fechaFinancieraValida } from './validacionesFinancieras'
import {
  SIN_CUENTA, YO, type GastoGrupo, type Grupo, type ModoDivision, type Movimiento, type PagoGrupo,
} from './tipos'

export interface Parte { personaId: number; monto: number; valor?: number }

/** Reparte el total entre los que participan. Lo que sobra del redondeo
 *  se reparte de a uno desde el primero, así la suma da exacto. */
export function repartir(total: number, modo: ModoDivision, valores: { personaId: number; valor: number }[]): Parte[] {
  if (valores.length === 0) return []
  if (modo === 'montos') return valores.map((v) => ({ personaId: v.personaId, monto: Math.round(v.valor), valor: v.valor }))
  const pesos = modo === 'iguales' ? valores.map(() => 1) : valores.map((v) => Math.max(0, v.valor))
  const suma = pesos.reduce((s, p) => s + p, 0)
  if (suma <= 0) return valores.map((v) => ({ personaId: v.personaId, monto: 0, valor: v.valor }))
  const partes = valores.map((v, i) => ({
    personaId: v.personaId,
    monto: Math.floor((total * pesos[i]) / suma),
    valor: modo === 'iguales' ? undefined : v.valor,
  }))
  let resto = total - partes.reduce((s, p) => s + p.monto, 0)
  for (let i = 0; resto > 0; i = (i + 1) % partes.length) {
    if (pesos[i] > 0) { partes[i].monto++; resto-- }
  }
  return partes
}

/** Lo que puso menos lo que le tocaba: positivo = le deben, negativo = debe. */
export function balances(gastos: GastoGrupo[], pagos: PagoGrupo[]): Map<number, number> {
  const neto = new Map<number, number>()
  const sumar = (id: number, v: number) => neto.set(id, (neto.get(id) ?? 0) + v)
  for (const g of gastos) {
    sumar(g.pagoId, g.monto)
    for (const p of g.partes) sumar(p.personaId, -p.monto)
  }
  for (const p of pagos) { sumar(p.deId, p.monto); sumar(p.aId, -p.monto) }
  return neto
}

/** La menor cantidad de pagos para que todos queden a mano: el que más debe
 *  le paga al que más le deben, y así hasta que no quede nada. */
export function simplificar(neto: Map<number, number>): { deId: number; aId: number; monto: number }[] {
  const deben = [...neto.entries()].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }))
  const cobran = [...neto.entries()].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }))
  const pagos: { deId: number; aId: number; monto: number }[] = []
  while (deben.length && cobran.length) {
    deben.sort((a, b) => b.v - a.v)
    cobran.sort((a, b) => b.v - a.v)
    const d = deben[0]
    const c = cobran[0]
    const monto = Math.min(d.v, c.v)
    if (monto > 0) pagos.push({ deId: d.id, aId: c.id, monto })
    d.v -= monto
    c.v -= monto
    if (d.v <= 0) deben.shift()
    if (c.v <= 0) cobran.shift()
  }
  return pagos
}

/** Guarda un gasto del grupo y mantiene al día su movimiento en tus cuentas:
 *  - si pagaste vos, sale de tu cuenta el total y tu gasto es solo tu parte;
 *  - si pagó otro y te toca algo, tu parte es gasto pero no sale de ninguna cuenta;
 *  - si no te toca nada, no hay movimiento. */
export async function guardarGastoGrupo(
  g: GastoGrupo,
  op: { cuentaId?: number; tasas: Tasas; extra?: Partial<Movimiento> },
): Promise<{ id: number; movimientoId?: number }> {
  return db.transaction('rw', [db.gastosGrupo, db.movimientos, db.grupos, db.cuentas, db.categorias, db.adjuntos], async () => {
    const grupo = await db.grupos.get(g.grupoId)
    if (!grupo) throw new Error('No existe el grupo.')
    exigirDatos(Number.isSafeInteger(g.monto) && g.monto > 0 && fechaFinancieraValida(g.fecha) && g.descripcion.trim())
    exigirDatos(grupo.miembros.includes(g.pagoId) && g.partes.length > 0 && new Set(g.partes.map(p => p.personaId)).size === g.partes.length)
    exigirDatos(g.partes.every(p => grupo.miembros.includes(p.personaId) && Number.isSafeInteger(p.monto) && p.monto >= 0)
      && g.partes.reduce((s, p) => s + p.monto, 0) === g.monto)
    const gastoPrevio = g.id ? await db.gastosGrupo.get(g.id) : undefined
    exigirDatos(!g.id || gastoPrevio?.grupoId === g.grupoId)
    const previo = gastoPrevio?.movimientoId ? await db.movimientos.get(gastoPrevio.movimientoId) : undefined
    const miParte = g.partes.find((p) => p.personaId === YO)?.monto ?? 0
    const categoriaId = g.categoriaId
      ?? (await db.categorias.where('tipo').equals('gasto').first())?.id ?? 0
    let movimiento: Movimiento | null = null

    if (g.pagoId === YO) {
      const cuenta = op.cuentaId ? await db.cuentas.get(op.cuentaId) : undefined
      if (!cuenta) throw new Error('Elegí de qué cuenta salió la plata.')
      exigirTasas(grupo.moneda, cuenta.moneda, op.tasas)
      const mismaMoneda = gastoPrevio?.pagoId === YO && previo?.moneda === cuenta.moneda
      // The existing pair of amounts is the historical exchange rate even when
      // the account is PYG and movimiento.cotizacion consequently equals one.
      const cambioHistorico = mismaMoneda ? previo.monto / gastoPrevio!.monto : undefined
      const importe = (valor: number) => cambioHistorico === undefined
        ? convertir(valor, grupo.moneda, cuenta.moneda, op.tasas) : Math.round(valor * cambioHistorico)
      const partePrevia = gastoPrevio?.partes.find(p => p.personaId === YO)?.monto ?? 0
      movimiento = {
        tipo: 'gasto',
        monto: mismaMoneda && g.monto === gastoPrevio!.monto ? previo.monto : importe(g.monto),
        miParte: mismaMoneda && miParte === partePrevia ? previo.miParte ?? importe(miParte) : importe(miParte),
        moneda: cuenta.moneda,
        cotizacion: mismaMoneda ? previo.cotizacion : op.tasas[cuenta.moneda] ?? 1,
        cuentaId: cuenta.id!,
        categoriaId, fecha: g.fecha, nota: g.descripcion, creado: Date.now(),
      }
    } else if (miParte > 0) {
      movimiento = {
        tipo: 'gasto', monto: miParte, miParte, moneda: grupo.moneda,
        cotizacion: op.tasas[grupo.moneda] ?? 1, cuentaId: SIN_CUENTA,
        categoriaId, fecha: g.fecha, nota: g.descripcion, creado: Date.now(),
      }
    }

    if (movimiento) exigirDatos(Number.isSafeInteger(movimiento.monto) && movimiento.monto > 0
      && Number.isSafeInteger(movimiento.miParte) && movimiento.miParte! >= 0 && movimiento.miParte! <= movimiento.monto)

    const id = g.id ?? (await db.gastosGrupo.add({ ...g, categoriaId }))
    let movimientoId: number | undefined
    if (movimiento) {
      const conservado: Partial<Movimiento> = { ...previo }
      if (previo && previo.moneda !== movimiento.moneda) {
        const tasas = { ...op.tasas, [previo.moneda]: previo.cotizacion, [movimiento.moneda]: movimiento.cotizacion, PYG: 1 }
        exigirTasas(previo.moneda, movimiento.moneda, tasas)
        conservado.descuento = previo.descuento === undefined ? undefined : convertir(previo.descuento, previo.moneda, movimiento.moneda, tasas)
        conservado.reintegro = previo.reintegro ? { ...previo.reintegro,
          monto: convertir(previo.reintegro.monto, previo.moneda, movimiento.moneda, tasas) } : undefined
      }
      if (g.pagoId !== YO) {
        conservado.descuento = undefined; conservado.reintegro = undefined; conservado.beneficioId = undefined
        conservado.metodoPago = undefined; conservado.metodoPagoDetalle = undefined
      } else if (previo?.cuentaId !== movimiento.cuentaId && conservado.metodoPago) {
        const cuenta = await db.cuentas.get(movimiento.cuentaId)
        if (!cuenta || !cuentaAdmiteMetodo(cuenta, conservado.metodoPago)) {
          conservado.metodoPago = undefined; conservado.metodoPagoDetalle = undefined
        }
      }
      const completo: Movimiento = {
        ...conservado, ...(op.extra ?? {}), ...movimiento, gastoGrupoId: id,
        creado: previo?.creado ?? movimiento.creado,
      }
      if (previo) { completo.id = previo.id; await db.movimientos.put(completo); movimientoId = previo.id }
      else movimientoId = await db.movimientos.add(completo)
    } else if (previo?.id) {
      await db.adjuntos.where('movimientoId').equals(previo.id).delete()
      await db.movimientos.delete(previo.id)
    }
    await db.gastosGrupo.put({ ...g, id, categoriaId, movimientoId })
    return { id, movimientoId }
  })
}

export async function borrarGastoGrupo(id: number) {
  await db.transaction('rw', db.gastosGrupo, db.movimientos, db.adjuntos, async () => {
    const g = await db.gastosGrupo.get(id)
    if (g?.movimientoId) {
      await db.adjuntos.where('movimientoId').equals(g.movimientoId).delete()
      await db.movimientos.delete(g.movimientoId)
    }
    await db.gastosGrupo.delete(id)
  })
}

/** Borra el grupo con todo lo suyo; tus movimientos de ese grupo también. */
export async function borrarGrupo(id: number) {
  await db.transaction('rw', [db.grupos, db.gastosGrupo, db.pagosGrupo, db.movimientos, db.adjuntos], async () => {
    const gastos = await db.gastosGrupo.where('grupoId').equals(id).toArray()
    const ids = gastos.map(g => g.movimientoId).filter((x): x is number => !!x)
    await db.adjuntos.where('movimientoId').anyOf(ids).delete()
    await db.movimientos.bulkDelete(ids)
    await db.gastosGrupo.where('grupoId').equals(id).delete()
    await db.pagosGrupo.where('grupoId').equals(id).delete()
    await db.grupos.delete(id)
  })
}

/** Freeze the actual account amount, including exchanges between two foreign currencies. */
export async function guardarPagoGrupo(p: PagoGrupo, tasas: Tasas): Promise<number> {
  return db.transaction('rw', [db.grupos, db.pagosGrupo, db.cuentas], async () => {
    const grupo = await db.grupos.get(p.grupoId)
    exigirDatos(grupo && p.deId !== p.aId && grupo.miembros.includes(p.deId) && grupo.miembros.includes(p.aId))
    exigirDatos(Number.isSafeInteger(p.monto) && p.monto > 0 && fechaFinancieraValida(p.fecha))
    const cuenta = p.cuentaId ? await db.cuentas.get(p.cuentaId) : undefined
    exigirDatos(!p.cuentaId || (cuenta && (p.deId === YO || p.aId === YO)))
    if (cuenta) exigirTasas(grupo.moneda, cuenta.moneda, tasas)
    const montoCuenta = cuenta ? convertir(p.monto, grupo.moneda, cuenta.moneda, tasas) : undefined
    exigirDatos(montoCuenta === undefined || (Number.isSafeInteger(montoCuenta) && montoCuenta > 0))
    return db.pagosGrupo.add({ ...p, cotizacion: tasas[grupo.moneda] ?? 1,
      montoCuenta, monedaCuenta: cuenta?.moneda })
  })
}

export async function guardarGrupoSeguro(grupo: Grupo): Promise<number> {
  return db.transaction('rw', [db.grupos, db.gastosGrupo, db.pagosGrupo, db.personas], async () => {
    exigirDatos(grupo.nombre.trim() && grupo.miembros.includes(YO) && grupo.miembros.length >= 2 && new Set(grupo.miembros).size === grupo.miembros.length)
    for (const id of grupo.miembros) if (id !== YO) exigirDatos(await db.personas.get(id))
    if (!grupo.id) return db.grupos.add(grupo)
    const actual = await db.grupos.get(grupo.id)
    exigirDatos(actual)
    const gastos = await db.gastosGrupo.where('grupoId').equals(grupo.id).toArray()
    const pagos = await db.pagosGrupo.where('grupoId').equals(grupo.id).toArray()
    if (actual.moneda !== grupo.moneda && (gastos.length || pagos.length)) {
      throw new Error(t('No se puede cambiar la moneda de un grupo con movimientos.'))
    }
    const usados = new Set([...gastos.flatMap(g => [g.pagoId, ...g.partes.map(p => p.personaId)]), ...pagos.flatMap(p => [p.deId, p.aId])])
    if ([...usados].some(id => !grupo.miembros.includes(id))) throw new Error(t('No se puede quitar una persona con gastos o pagos.'))
    await db.grupos.put(grupo)
    return grupo.id
  })
}

/** Busca a la persona por nombre o la crea. */
export async function personaPorNombre(nombre: string): Promise<number> {
  const limpio = nombre.trim()
  const hay = await db.personas.filter((p) => p.nombre.toLowerCase() === limpio.toLowerCase()).first()
  return hay?.id ?? db.personas.add({ nombre: limpio })
}

export interface Resumen {
  grupo: string
  moneda: string
  total: number
  cantidad: number
  puso: { nombre: string; monto: number }[]
  pagos: { de: string; a: string; monto: number }[]
}

/** Texto para mandar por WhatsApp (los asteriscos son negrita). */
export function textoResumen(r: Resumen): string {
  const $ = (n: number) => plata(n, r.moneda)
  const lineas = [
    `*${r.grupo}*`,
    `Gastos del grupo: ${$(r.total)} (${r.cantidad} ${r.cantidad === 1 ? 'gasto' : 'gastos'})`,
    '',
    '*Lo que puso cada uno*',
    ...r.puso.map((p) => `• ${p.nombre}: ${$(p.monto)}`),
    '',
    r.pagos.length ? '*Para quedar a mano*' : '*Están todos a mano* ✓',
    ...r.pagos.map((p) => `• ${p.de} le pasa ${$(p.monto)} a ${p.a}`),
    '',
    '_Hecho con Skyward_',
  ]
  return lineas.join('\n')
}

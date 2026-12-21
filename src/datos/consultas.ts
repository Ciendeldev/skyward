import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { balances } from './grupos'
import { imputarReintegrosCuotas, reintegroContable } from './cuotas'
import { aGuaranies, BASE, convertir, hoy, mesDe, moverMes, sumarDias, type Tasas } from './moneda'
import type {
  Abono, Ajustes, Beneficio, Categoria, Cuenta, Deuda, GastoGrupo, Grupo, Meta, Movimiento, PagoGrupo,
  Persona, Ritual,
} from './tipos'
import { YO } from './tipos'

export function useAjustes() {
  return useLiveQuery(() => db.ajustes.get(1), [])
}

/** Guaraníes por unidad de cada moneda. Las versiones viejas solo tenían el dólar. */
export function tasasDe(a: Ajustes | undefined): Tasas {
  return { USD: a?.cotizacionUSD ?? 7600, ...(a?.cotizaciones ?? {}), [BASE]: 1 }
}

export function useTasas(): Tasas {
  return tasasDe(useAjustes())
}

/** Las monedas en uso: el guaraní primero y después las que se activaron. */
export function useMonedas(): string[] {
  const a = useAjustes()
  return [BASE, ...(a?.monedas ?? ['USD']).filter((m) => m !== BASE)]
}

export function useCategorias() {
  return useLiveQuery(() => db.categorias.orderBy('orden').toArray(), [], [] as Categoria[])
}

export function useCuentas() {
  return useLiveQuery(() => db.cuentas.orderBy('orden').toArray(), [], [] as Cuenta[])
}

export function useMetas() {
  return useLiveQuery(() => db.metas.toArray(), [], [] as Meta[])
}

export function useRituales() {
  return useLiveQuery(() => db.rituales.orderBy('proxima').toArray(), [], [] as Ritual[])
}

export function useBeneficios() {
  return useLiveQuery(() => db.beneficios.toArray(), [], [] as Beneficio[])
}

export function usePersonas() {
  return useLiveQuery(() => db.personas.toArray(), [], [] as Persona[])
}

export function useGrupos() {
  return useLiveQuery(async () => {
    const [grupos, gastos, pagos] = await Promise.all([
      db.grupos.toArray(), db.gastosGrupo.toArray(), db.pagosGrupo.toArray(),
    ])
    return grupos.map((g) => {
      const suyos = gastos.filter((x) => x.grupoId === g.id).sort((a, b) => b.fecha.localeCompare(a.fecha))
      const susPagos = pagos.filter((x) => x.grupoId === g.id).sort((a, b) => b.fecha.localeCompare(a.fecha))
      const neto = balances(suyos, susPagos)
      return {
        ...g, gastos: suyos, pagos: susPagos, neto,
        total: suyos.reduce((s, x) => s + x.monto, 0),
        mio: neto.get(YO) ?? 0,
      }
    }).sort((a, b) => Number(a.archivado) - Number(b.archivado) || b.creado - a.creado)
  }, [], [] as (Grupo & { gastos: GastoGrupo[]; pagos: PagoGrupo[]; neto: Map<number, number>; total: number; mio: number })[])
}

export function useDeudas() {
  return useLiveQuery(async () => {
    const [deudas, abonos] = await Promise.all([db.deudas.toArray(), db.abonos.toArray()])
    return deudas.map((d) => {
      const suyos = abonos.filter((a) => a.deudaId === d.id).sort((a, b) => a.fecha.localeCompare(b.fecha))
      const pagado = suyos.reduce((s, a) => s + a.monto, 0)
      return { ...d, abonos: suyos, pagado, resta: Math.max(0, d.monto - pagado) }
    })
  }, [], [] as (Deuda & { abonos: Abono[]; pagado: number; resta: number })[])
}

export function useMovimientos(mes?: string) {
  return useLiveQuery(async () => {
    const todos = imputarReintegrosCuotas(await db.movimientos.orderBy('fecha').reverse().toArray())
    return mes ? todos.filter((m) => mesDe(m.fecha) === mes) : todos
  }, [mes], [] as Movimiento[])
}

/** Etiquetas y lugares ya usados, para sugerirlos al escribir. */
export function useSugerencias() {
  return useLiveQuery(async () => {
    const movs = await db.movimientos.toArray()
    const etiquetas = new Map<string, number>()
    const lugares = new Map<string, number>()
    for (const m of movs) {
      for (const e of m.etiquetas ?? []) etiquetas.set(e, (etiquetas.get(e) ?? 0) + 1)
      if (m.lugar) lugares.set(m.lugar, (lugares.get(m.lugar) ?? 0) + 1)
    }
    const orden = (x: Map<string, number>) => [...x.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k)
    return { etiquetas: orden(etiquetas), lugares: orden(lugares) }
  }, [], { etiquetas: [] as string[], lugares: [] as string[] })
}

/** La categoría de arriba: los gastos de "Súper" cuentan para "Provisiones". */
export function raizDe(id: number, categorias: Categoria[]): number {
  const c = categorias.find((x) => x.id === id)
  return c?.padreId ?? id
}

/** Lo que de verdad te costó un gasto: tu parte si fue compartido, menos el
 *  reintegro que ya te devolvieron. En la moneda del movimiento. */
export function costoReal(m: Movimiento): number {
  const base = m.miParte ?? m.monto
  const devuelto = reintegroContable(m)
  return Math.max(0, base - devuelto)
}

/** Lo que ahorraste con beneficios en un movimiento (descuento + reintegro cobrado). */
export function ahorroDe(m: Movimiento): number {
  return (m.descuento ?? 0) + (m.reintegro?.estado === 'recibido' ? m.reintegro.monto : 0)
}

export interface Resumen {
  ingresos: number
  gastos: number
  neto: number
  tasaAhorro: number
  /** Por categoría de arriba (las subcategorías se suman a su madre). */
  porCategoria: Map<number, number>
  /** Por la categoría exacta del movimiento. */
  porSubcategoria: Map<number, number>
  cantidad: number
  /** Descuentos y reintegros cobrados. */
  ahorrado: number
}

/** Todo en guaraníes: los movimientos en otra moneda se convierten con la
 *  cotización que tenían el día que se cargaron. Las transferencias no
 *  cuentan: pasar plata de un bolsillo a otro no es ganar ni gastar. */
export function resumir(movs: Movimiento[], categorias: Categoria[] = []): Resumen {
  let ingresos = 0
  let gastos = 0
  let cantidad = 0
  let ahorrado = 0
  const porCategoria = new Map<number, number>()
  const porSubcategoria = new Map<number, number>()
  for (const m of imputarReintegrosCuotas(movs)) {
    if (m.tipo === 'transferencia') continue
    cantidad++
    const gs = aGuaranies(m.tipo === 'gasto' ? costoReal(m) : m.monto, m.moneda, m.cotizacion)
    if (m.tipo === 'ingreso') ingresos += gs
    else {
      gastos += gs
      ahorrado += aGuaranies(ahorroDe(m), m.moneda, m.cotizacion)
    }
    const raiz = raizDe(m.categoriaId, categorias)
    porCategoria.set(raiz, (porCategoria.get(raiz) ?? 0) + gs)
    porSubcategoria.set(m.categoriaId, (porSubcategoria.get(m.categoriaId) ?? 0) + gs)
  }
  const neto = ingresos - gastos
  return {
    ingresos, gastos, neto,
    tasaAhorro: ingresos > 0 ? (neto / ingresos) * 100 : 0,
    porCategoria, porSubcategoria, cantidad, ahorrado,
  }
}

export interface DatosSaldo {
  cuentas: Cuenta[]
  movs: Movimiento[]
  deudas: Deuda[]
  abonos: Abono[]
  grupos: Grupo[]
  gastosGrupo: GastoGrupo[]
  pagosGrupo: PagoGrupo[]
}

export async function cargarDatosSaldo(): Promise<DatosSaldo> {
  const [cuentas, movs, deudas, abonos, grupos, gastosGrupo, pagosGrupo] = await Promise.all([
    db.cuentas.orderBy('orden').toArray(), db.movimientos.toArray(), db.deudas.toArray(), db.abonos.toArray(),
    db.grupos.toArray(), db.gastosGrupo.toArray(), db.pagosGrupo.toArray(),
  ])
  return { cuentas, movs: imputarReintegrosCuotas(movs), deudas, abonos, grupos, gastosGrupo, pagosGrupo }
}

export interface Saldos {
  /** Saldo de cada cuenta en su moneda, hasta el día `hasta`. */
  porCuenta: Map<number, number>
  /** Cuotas y movimientos con fecha futura, por cuenta. */
  futuro: Map<number, number>
  /** Saldo en guaraníes de las cuentas que suman al total. */
  totalGs: number
  /** Cuánto hay en cada moneda (solo cuentas que suman al total). */
  porMoneda: Map<string, number>
  /** Lo que te deben y lo que debés, en guaraníes (promesas y grupos). */
  meDeben: number
  debo: number
  /** Reintegros que todavía no llegaron, en guaraníes. */
  porCobrar: number
  cuentas: Cuenta[]
}

/** Cuánto hay en cada cuenta a una fecha. Suma ingresos, resta gastos, mueve
 *  transferencias, cobra reintegros y tiene en cuenta préstamos y grupos. */
export function calcularSaldos(d: DatosSaldo, tasas: Tasas, hasta = hoy()): Saldos {
  const porCuenta = new Map<number, number>()
  const futuro = new Map<number, number>()
  const moneda = new Map(d.cuentas.map((c) => [c.id!, c.moneda]))
  for (const c of d.cuentas) {
    let saldo = c.saldoInicial, pendiente = 0
    for (const ajuste of c.ajustesSaldo ?? []) {
      if (ajuste.fecha <= hasta) saldo += ajuste.importe
      else pendiente += ajuste.importe
    }
    porCuenta.set(c.id!, saldo)
    futuro.set(c.id!, pendiente)
  }

  /** Suma a una cuenta un monto que viene en `de` (se convierte a la moneda de la cuenta).
   *  `cotizacion` es la del día del registro: si está, el saldo pasado no cambia
   *  cuando después se actualiza la cotización en Ajustes. */
  const mover = (id: number | undefined, monto: number, de: string, fecha: string, cotizacion?: number) => {
    if (id === undefined || !porCuenta.has(id)) return
    const a = moneda.get(id)!
    const delDia = cotizacion && de !== a ? { ...tasas, [de === BASE ? a : de]: cotizacion } : tasas
    const enCuenta = convertir(monto, de, a, delDia)
    const mapa = fecha <= hasta ? porCuenta : futuro
    mapa.set(id, (mapa.get(id) ?? 0) + enCuenta)
  }

  let porCobrar = 0
  for (const m of d.movs) {
    if (m.tipo === 'ingreso') mover(m.cuentaId, m.monto, m.moneda, m.fecha)
    else if (m.tipo === 'gasto') mover(m.cuentaId, -m.monto, m.moneda, m.fecha)
    else {
      mover(m.cuentaId, -m.monto, m.moneda, m.fecha)
      const destino = moneda.get(m.cuentaDestinoId ?? -1)
      if (destino) {
        if (m.montoDestino !== undefined) mover(m.cuentaDestinoId, m.montoDestino, destino, m.fecha)
        else mover(m.cuentaDestinoId, m.monto, m.moneda, m.fecha, m.cotizacion)
      }
    }
    const r = m.reintegro
    if (r?.estado === 'recibido' && r.fechaRecibido) mover(r.cuentaId, r.monto, m.moneda, r.fechaRecibido, m.cotizacion)
    if (r?.estado === 'pendiente' && m.fecha <= hasta) porCobrar += aGuaranies(r.monto, m.moneda, m.cotizacion)
  }

  let meDeben = 0
  let debo = 0
  for (const x of d.deudas) {
    if (x.fecha > hasta) continue
    const signo = x.sentido === 'meDeben' ? -1 : 1
    const prestamoCongelado = x.montoCuenta !== undefined && x.monedaCuenta === moneda.get(x.cuentaId ?? -1)
    if (x.cuentaId !== undefined) mover(x.cuentaId, signo * (prestamoCongelado ? x.montoCuenta! : x.monto),
      prestamoCongelado ? x.monedaCuenta! : x.moneda, x.fecha, x.moneda === BASE && x.cotizacion === 1 ? undefined : x.cotizacion)
    let pagado = 0
    for (const a of d.abonos) {
      if (a.deudaId !== x.id || a.fecha > hasta) continue
      pagado += a.monto
      const abonoCongelado = a.montoCuenta !== undefined && a.monedaCuenta === moneda.get(a.cuentaId ?? -1)
      const cotizacion = a.cotizacion ?? x.cotizacion
      if (a.cuentaId !== undefined) mover(a.cuentaId, -signo * (abonoCongelado ? a.montoCuenta! : a.monto),
        abonoCongelado ? a.monedaCuenta! : x.moneda, a.fecha, x.moneda === BASE && cotizacion === 1 ? undefined : cotizacion)
    }
    // Saldada en febrero no cambia enero. Las viejas, sin fecha, cuentan como saldadas siempre.
    const saldadaAca = x.saldada && (!x.fechaSaldada || x.fechaSaldada <= hasta)
    if (!saldadaAca) {
      const resta = aGuaranies(Math.max(0, x.monto - pagado), x.moneda, tasas[x.moneda] ?? 0)
      if (x.sentido === 'meDeben') meDeben += resta
      else debo += resta
    }
  }

  // Grupos: lo que pagaste o cobraste para quedar a mano mueve tus cuentas;
  // lo que falta saldar es plata que te deben o que debés.
  for (const g of d.grupos) {
    const gastos = d.gastosGrupo.filter((x) => x.grupoId === g.id && x.fecha <= hasta)
    const pagos = d.pagosGrupo.filter((x) => x.grupoId === g.id && x.fecha <= hasta)
    for (const p of d.pagosGrupo.filter(x => x.grupoId === g.id)) {
      const congelado = p.montoCuenta !== undefined && p.monedaCuenta === moneda.get(p.cuentaId ?? -1)
      const monto = congelado ? p.montoCuenta! : p.monto
      const origen = congelado ? p.monedaCuenta! : g.moneda
      // Legacy PYG payments stored 1 (the PYG quote), never a USD exchange rate.
      const cotizacion = g.moneda === BASE && p.cotizacion === 1 ? undefined : p.cotizacion
      if (p.deId === YO) mover(p.cuentaId, -monto, origen, p.fecha, cotizacion)
      if (p.aId === YO) mover(p.cuentaId, monto, origen, p.fecha, cotizacion)
    }
    const mio = balances(gastos, pagos).get(YO) ?? 0
    const gs = aGuaranies(Math.abs(mio), g.moneda, tasas[g.moneda] ?? 0)
    if (mio > 0) meDeben += gs
    else if (mio < 0) debo += gs
  }

  let totalGs = 0
  const porMoneda = new Map<string, number>()
  for (const c of d.cuentas) {
    if (!c.enTotal) continue
    const saldo = porCuenta.get(c.id!) ?? 0
    porMoneda.set(c.moneda, (porMoneda.get(c.moneda) ?? 0) + saldo)
    totalGs += aGuaranies(saldo, c.moneda, tasas[c.moneda] ?? 0)
  }
  return { porCuenta, futuro, totalGs, porMoneda, meDeben, debo, porCobrar, cuentas: d.cuentas }
}

export function useSaldos() {
  return useLiveQuery(async () => {
    const [d, ajustes] = await Promise.all([cargarDatosSaldo(), db.ajustes.get(1)])
    return calcularSaldos(d, tasasDe(ajustes))
  }, [], null)
}

function ultimosMeses(n: number, hasta: string): string[] {
  const meses: string[] = []
  for (let i = n - 1; i >= 0; i--) meses.push(moverMes(hasta, -i))
  return meses
}

/** Ingresos, gastos y patrimonio de los últimos `n` meses hasta `mes`. */
export function useHistoria(mes: string, n = 6) {
  return useLiveQuery(async () => {
    const [d, categorias, ajustes] = await Promise.all([cargarDatosSaldo(), db.categorias.toArray(), db.ajustes.get(1)])
    const tasas = tasasDe(ajustes)
    return ultimosMeses(n, mes).map((m) => {
      const r = resumir(d.movs.filter((x) => mesDe(x.fecha) === m), categorias)
      const fin = moverMes(m, 1) + '-00' // cualquier fecha del mes es menor que esto
      const s = calcularSaldos(d, tasas, fin)
      return { mes: m, ingresos: r.ingresos, gastos: r.gastos, patrimonio: s.totalGs + s.meDeben - s.debo }
    })
  }, [mes, n], [] as { mes: string; ingresos: number; gastos: number; patrimonio: number }[])
}

/** El saldo total día por día, para la curva de Aussicht. */
export function useEvolucion(dias: number) {
  return useLiveQuery(async () => {
    const [d, ajustes] = await Promise.all([cargarDatosSaldo(), db.ajustes.get(1)])
    const tasas = tasasDe(ajustes)
    const puntos = Math.min(dias, 60)
    const paso = dias / puntos
    const serie: { fecha: string; saldo: number }[] = []
    for (let i = puntos; i >= 0; i--) {
      const fecha = sumarDias(hoy(), -Math.round(i * paso))
      serie.push({ fecha, saldo: calcularSaldos(d, tasas, fecha).totalGs })
    }
    return serie
  }, [dias], [] as { fecha: string; saldo: number }[])
}

import { etiquetaCategoria } from '../ui/nombresCategorias'
import { etiquetaMetodoPago } from '../ui/nombresMetodosPago'
import { NombreCategoria } from '../ui/NombreCategoria'
import { SelectorLila } from '../ui/SelectorLila'
import { t as tr, diaSemana } from '../i18n'
import { useMemo, useState } from 'react'
import {
  costoReal, resumir, useAjustes, useCategorias, useCuentas, useMovimientos, useSugerencias,
} from '../datos/consultas'
import { guardarArchivo } from '../datos/descargar'
import { movimientosACsv } from '../datos/csv'
import {
  aGuaranies, BASE, deTexto, diasDelMes, fechaCorta, fechaLarga, hoy, mesActual, mesDe, plata, plataCorta, zeitwert,
} from '../datos/moneda'
import { SIN_CUENTA, type Categoria, type Cuenta, type Movimiento } from '../datos/tipos'
import { avisar } from '../ui/avisos'
import { Icono, SelectorMes, Vacio } from '../ui/piezas'

type Filtro = 'todos' | 'gasto' | 'ingreso' | 'transferencia'

export function Chronik({ editar, duplicar }: {
  editar: (m: Movimiento) => void
  duplicar: (m: Movimiento) => void
}) {
  const movs = useMovimientos()
  const categorias = useCategorias()
  const cuentas = useCuentas()
  const ajustes = useAjustes()
  const { etiquetas } = useSugerencias()
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [cuentaId, setCuentaId] = useState(0)
  const [categoriaId, setCategoriaId] = useState(0)
  const [etiqueta, setEtiqueta] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [abiertos, setAbiertos] = useState(false)
  const [cuantos, setCuantos] = useState(120)
  const [vista, setVista] = useState<'lista' | 'calendario'>('lista')
  const [mesCal, setMesCal] = useState(mesActual())
  const [diaCal, setDiaCal] = useState(hoy())

  const texto = busqueda.trim().toLowerCase()
  const visibles = useMemo(() => movs.filter((m) => {
    if (filtro !== 'todos' && m.tipo !== filtro) return false
    if (cuentaId && m.cuentaId !== cuentaId && m.cuentaDestinoId !== cuentaId) return false
    if (categoriaId) {
      const c = categorias.find((x) => x.id === m.categoriaId)
      if (m.categoriaId !== categoriaId && c?.padreId !== categoriaId) return false
    }
    if (etiqueta && !(m.etiquetas ?? []).includes(etiqueta)) return false
    if (desde && m.fecha < desde) return false
    if (hasta && m.fecha > hasta) return false
    if (!texto) return true
    const cat = categorias.find((c) => c.id === m.categoriaId)
    return [m.nota, m.lugar, cat?.nombre, cat?.mote, ...(m.etiquetas ?? [])]
      .some((s) => (s ?? '').toLowerCase().includes(texto))
  }), [movs, filtro, cuentaId, categoriaId, etiqueta, desde, hasta, texto, categorias])

  const totales = useMemo(() => resumir(visibles, categorias), [visibles, categorias])
  const hayFiltros = filtro !== 'todos' || cuentaId || categoriaId || etiqueta || desde || hasta || texto

  const porFecha = new Map<string, Movimiento[]>()
  for (const m of visibles.slice(0, cuantos)) {
    if (!porFecha.has(m.fecha)) porFecha.set(m.fecha, [])
    porFecha.get(m.fecha)!.push(m)
  }

  function limpiar() {
    setBusqueda(''); setFiltro('todos'); setCuentaId(0); setCategoriaId(0)
    setEtiqueta(''); setDesde(''); setHasta('')
  }

  async function exportarCsv() {
    const r = await guardarArchivo(
      `skyward-${hoy()}.csv`, movimientosACsv(visibles, cuentas, categorias), 'text/csv;charset=utf-8',
    )
    avisar(r === 'guardado' ? tr("CSV con {p0} movimientos.", { p0: visibles.length }) : r === 'cancelado' ? tr("Cancelaste la descarga.") : tr("No se pudo guardar."))
  }

  const madres = categorias.filter((c) => !c.padreId)

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Movimientos')}</h1>
        <div className="botones" style={{ alignItems: 'center' }}>
          <div className="botones segmentos chicos">
            <button className={`btn chico ${vista === 'lista' ? 'on' : ''}`} onClick={() => setVista('lista')}>{tr("Lista")}</button>
            <button className={`btn chico ${vista === 'calendario' ? 'on' : ''}`} onClick={() => setVista('calendario')}>{tr("Calendario")}</button>
          </div>
          <button className="btn chico" onClick={exportarCsv} disabled={visibles.length === 0}>{tr("Exportar CSV")}</button>
        </div>
      </div>

      {vista === 'calendario' && (
        <VistaCalendario
          movs={visibles} mes={mesCal} setMes={setMesCal} dia={diaCal} setDia={setDiaCal}
          fila={(m) => (
            <FilaMovimiento key={m.id} m={m} categorias={categorias} cuentas={cuentas}
                            sueldo={ajustes?.sueldoMensual} horas={ajustes?.horasPorMes}
                            alTocar={() => editar(m)} alDuplicar={() => duplicar(m)} />
          )}
        />
      )}

      <div className="card filtros" style={{ marginBottom: 16 }}>
        <div className="filtros-fila">
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={tr("Buscar por nota, lugar, categoría o etiqueta")}
            aria-label={tr("Buscar")}
          />
          <button className={`btn chico ${abiertos ? 'on' : ''}`} onClick={() => setAbiertos(!abiertos)} aria-expanded={abiertos}>{tr("Filtros")}</button>
        </div>
        <div className="botones">
          {(['todos', 'gasto', 'ingreso', 'transferencia'] as const).map((f) => (
            <button key={f} className={`chip ${filtro === f ? 'on' : ''}`} onClick={() => setFiltro(f)}>
              {f === 'todos' ? tr("Todos") : f === 'gasto' ? tr("Gastos") : f === 'ingreso' ? tr("Ingresos") : tr("Transferencias")}
            </button>
          ))}
        </div>
        {abiertos && (
          <div className="grid filtros-grid">
            <label className="campo">
              <span className="lb">{tr("Cuenta")}</span>
              <SelectorLila value={cuentaId} onValueChange={(e) => setCuentaId(Number(e))}>
                <option value={0}>{tr("Todas")}</option>
                {cuentas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </SelectorLila>
            </label>
            <label className="campo">
              <span className="lb">{tr("Categoría")}</span>
              <SelectorLila value={categoriaId} onValueChange={(e) => setCategoriaId(Number(e))}>
                <option value={0}>{tr("Todas")}</option>
                {madres.map((m) => (
                  <optgroup key={m.id} label={`${etiquetaCategoria(m)} · ${m.tipo === 'gasto' ? tr('Gastos') : tr('Ingresos')}`}>
                    <option value={m.id}>{etiquetaCategoria(m)}{tr(", todo")}</option>
                    {categorias.filter((h) => h.padreId === m.id).map((h) => (
                      <option key={h.id} value={h.id}>{etiquetaCategoria(h)}</option>
                    ))}
                  </optgroup>
                ))}
              </SelectorLila>
            </label>
            <label className="campo">
              <span className="lb">{tr("Etiqueta")}</span>
              <SelectorLila value={etiqueta} onValueChange={(e) => setEtiqueta(e)}>
                <option value="">{tr("Todas")}</option>
                {etiquetas.map((e) => <option key={e} value={e}>#{e}</option>)}
              </SelectorLila>
            </label>
            <label className="campo">
              <span className="lb">{tr("Desde")}</span>
              <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
            </label>
            <label className="campo">
              <span className="lb">{tr("Hasta")}</span>
              <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
            </label>
          </div>
        )}
        {hayFiltros ? (
          <div className="filtros-total">
            <span className="pos">+{plataCorta(totales.ingresos)}</span>
            <span className="neg">−{plataCorta(totales.gastos)}</span>
            <span>= {plata(totales.neto)}</span>
            <button className="btn chico" onClick={limpiar}>{tr("Limpiar")}</button>
          </div>
        ) : null}
      </div>

      {vista === 'calendario' ? null : visibles.length === 0 ? (
        <div className="card">
          <Vacio
            titulo={movs.length === 0 ? tr("La crónica está vacía") : tr("Nada con ese filtro")}
            texto={movs.length === 0
              ? tr("Cuando cargues movimientos van a aparecer acá, agrupados por día.")
              : tr("Probá con otra búsqueda o sacá los filtros.")}
          />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[...porFecha.entries()].map(([fecha, delDia]) => (
            <div className="card" key={fecha}>
              <p className="lb" style={{ marginBottom: 4, textTransform: 'capitalize' }}>
                {fechaCorta(fecha)}{fecha > hoy() ? tr(" · programado") : ''}
              </p>
              <div className="rows">
                {delDia.map((m) => (
                  <FilaMovimiento
                    key={m.id} m={m} categorias={categorias} cuentas={cuentas}
                    sueldo={ajustes?.sueldoMensual} horas={ajustes?.horasPorMes}
                    alTocar={() => editar(m)} alDuplicar={() => duplicar(m)}
                  />
                ))}
              </div>
            </div>
          ))}
          {visibles.length > cuantos && (
            <button className="btn ancho" onClick={() => setCuantos(cuantos + 200)}>{tr("Ver más (")}{visibles.length - cuantos}{" "}{tr("restantes)")}</button>
          )}
        </div>
      )}
    </>
  )
}

/** Un movimiento en una lista. Se usa también en Aussicht. */
export function FilaMovimiento({ m, categorias, cuentas, sueldo, horas, alTocar, alDuplicar, conFecha }: {
  m: Movimiento
  categorias: Categoria[]
  cuentas: Cuenta[]
  sueldo?: number
  horas?: number
  alTocar?: () => void
  alDuplicar?: () => void
  conFecha?: boolean
}) {
  const cat = categorias.find((c) => c.id === m.categoriaId)
  const madre = cat?.padreId ? categorias.find((c) => c.id === cat.padreId) : undefined
  const cuenta = cuentas.find((c) => c.id === m.cuentaId)
  const destino = cuentas.find((c) => c.id === m.cuentaDestinoId)
  const gs = aGuaranies(m.tipo === 'gasto' ? costoReal(m) : m.monto, m.moneda, m.cotizacion)
  const compartido = m.miParte !== undefined
  const esTransf = m.tipo === 'transferencia'
  const titulo = m.nota || m.lugar || (esTransf ? tr('Transferencia') : cat ? etiquetaCategoria(cat) : '') || tr('Movimiento')
  const categoriaComoTitulo = !m.nota && !m.lugar && !esTransf && !!cat
  const metodo = m.metodoPago ? etiquetaMetodoPago(m) : ''
  const detalle = esTransf
    ? `${cuenta?.nombre ?? '?'} → ${destino?.nombre ?? '?'}`
    : [categoriaComoTitulo ? madre ? etiquetaCategoria(madre) : '' : madre && cat ? `${etiquetaCategoria(madre)} › ${etiquetaCategoria(cat)}` : cat ? etiquetaCategoria(cat) : '', m.nota && m.lugar ? m.lugar : '',
      m.cuentaId === SIN_CUENTA ? tr('lo pagó otro') : cuenta?.nombre]
      .filter(Boolean).join(' · ')
  // debajo del monto: tu parte, lo que vale en guaraníes o las horas de trabajo
  const debajo = compartido
    ? tr('tu parte {monto}', { monto: plata(m.miParte!, m.moneda).replace('Gs. ', '') })
    : m.moneda !== BASE
      ? `≈ ${plata(aGuaranies(m.monto, m.moneda, m.cotizacion))}`
      : !esTransf && m.tipo === 'gasto' && sueldo && horas ? zeitwert(gs, sueldo, horas) : ''

  return (
    <div className={`row ${alTocar ? 'tocable' : ''}`} onClick={alTocar} role={alTocar ? 'button' : undefined}
         tabIndex={alTocar ? 0 : undefined} onKeyDown={(e) => { if (alTocar && e.key === 'Enter') alTocar() }}>
      <span className="ico">{esTransf ? <span className="flecha">⇄</span> : <Icono nombre={cat?.icono ?? 'coin'} />}</span>
      <span className="nm">
        {categoriaComoTitulo && cat ? <NombreCategoria categoria={cat} /> : <b>{titulo}</b>}
        <span>
          {conFecha ? `${fechaCorta(m.fecha)} · ` : ''}{detalle}
          {metodo && <span className="marca">{metodo}</span>}
          {m.cuota && <span className="marca">{tr("cuota")}{" "}{m.cuota.n}/{m.cuota.de}</span>}
          {m.ritualId && <span className="marca">{tr("ritual")}</span>}
          {m.tieneAdjunto && <span className="marca">{tr("comprobante")}</span>}
          {compartido && <span className="marca">{tr("compartido")}</span>}
          {!!m.descuento && <span className="marca pos">−{plata(m.descuento, m.moneda).replace('Gs. ', '')}{" "}{tr("de descuento")}</span>}
          {m.reintegro && m.reintegro.estado !== 'perdido' && (
            <span className={`marca ${m.reintegro.estado === 'recibido' ? 'pos' : ''}`}>
              {m.reintegro.estado === 'recibido' ? tr("reintegro cobrado") : tr("reintegro en camino")}
            </span>
          )}
          {(m.etiquetas ?? []).map((e) => <span className="marca" key={e}>#{e}</span>)}
        </span>
      </span>
      <span className={`amt ${esTransf ? '' : m.tipo === 'ingreso' ? 'pos' : 'neg'}`}>
        {esTransf ? '' : m.tipo === 'ingreso' ? '+' : '−'}{plata(m.monto, m.moneda).replace('Gs. ', '')}
        {debajo && <em>{debajo}</em>}
      </span>
      {alDuplicar && (
        <button className="quitar" aria-label={tr("Duplicar")} title={tr("Duplicar")}
                onClick={(e) => { e.stopPropagation(); alDuplicar() }}>
          ⧉
        </button>
      )}
    </div>
  )
}

/** Mes en calendario: cuánto se gastó cada día y, abajo, los movimientos del día elegido. */
function VistaCalendario({ movs, mes, setMes, dia, setDia, fila }: {
  movs: Movimiento[]
  mes: string
  setMes: (m: string) => void
  dia: string
  setDia: (d: string) => void
  fila: (m: Movimiento) => JSX.Element
}) {
  const delMes = movs.filter((m) => mesDe(m.fecha) === mes)
  const porDia = new Map<string, { gasto: number; ingreso: number }>()
  for (const m of delMes) {
    if (m.tipo === 'transferencia') continue
    const d = porDia.get(m.fecha) ?? { gasto: 0, ingreso: 0 }
    const gs = aGuaranies(m.tipo === 'gasto' ? costoReal(m) : m.monto, m.moneda, m.cotizacion)
    if (m.tipo === 'gasto') d.gasto += gs
    else d.ingreso += gs
    porDia.set(m.fecha, d)
  }
  const r = resumir(delMes)
  const primero = (deTexto(mes + '-01').getDay() + 6) % 7
  const celdas: (number | null)[] = [...Array(primero).fill(null), ...Array.from({ length: diasDelMes(mes) }, (_, i) => i + 1)]
  const delDia = movs.filter((m) => m.fecha === dia)

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-cab">
          <SelectorMes mes={mes} cambiar={(m) => { setMes(m); setDia(m === mesActual() ? hoy() : m + '-01') }} />
          <span className="filtros-total">
            <span className="pos">+{plataCorta(r.ingresos)}</span>
            <span className="neg">−{plataCorta(r.gastos)}</span>
          </span>
        </div>
        <div className="calendario grande">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="cal-cab">{diaSemana(d, true)}</span>)}
          {celdas.map((d, i) => {
            if (d === null) return <span key={i} />
            const fecha = `${mes}-${String(d).padStart(2, '0')}`
            const v = porDia.get(fecha)
            return (
              <button key={i} className={`cal-celda ${fecha === dia ? 'elegido' : ''} ${fecha === hoy() ? 'hoy' : ''}`}
                      onClick={() => setDia(fecha)} aria-label={tr("{p0}: {p1}", { p0: d, p1: v ? plata(v.gasto) : tr('sin movimientos') })}>
                <b>{d}</b>
                {v?.gasto ? <span className="neg">−{plataCorta(v.gasto)}</span> : null}
                {v?.ingreso ? <span className="pos">+{plataCorta(v.ingreso)}</span> : null}
              </button>
            )
          })}
        </div>
      </div>
      <div className="card">
        <p className="lb" style={{ marginBottom: 4, textTransform: 'capitalize' }}>{fechaLarga(dia)}</p>
        {delDia.length === 0
          ? <p className="lb">{tr("Nada este día.")}</p>
          : <div className="rows">{delDia.map(fila)}</div>}
      </div>
    </>
  )
}

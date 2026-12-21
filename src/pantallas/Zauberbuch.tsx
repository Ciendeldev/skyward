import { useMemo, useState } from 'react'
import { costoReal, resumir, useAjustes, useCategorias, useHistoria, useMovimientos, useSaldos } from '../datos/consultas'
import { aGuaranies, deTexto, diasDelMes, hoy, mesActual, mesDe, moverMes, nombreMes, plata, plataCorta, sumarMeses, zeitwert } from '../datos/moneda'
import type { Movimiento } from '../datos/tipos'
import { SelectorMes, Tile } from '../ui/piezas'
import { GastosCategoria } from '../ui/GastosCategoria'
import { t } from '../i18n'
import '../ui/informes.css'

/** Barras de ingresos y gastos con la línea del patrimonio. El eje arranca
 *  siempre en cero y todas las etiquetas nombran un valor real. */
function Grafico({ datos }: { datos: { mes: string; ingresos: number; gastos: number; patrimonio: number }[] }) {
  const alto = 220
  const ancho = 600
  const base = alto - 42
  const tope = 14
  const max = Math.max(1, ...datos.flatMap((d) => [d.ingresos, d.gastos, d.patrimonio]))
  const min = Math.min(0, ...datos.map((d) => d.patrimonio))
  const escala = Math.pow(10, Math.floor(Math.log10(Math.max(max, -min))))
  const techo = Math.ceil(max / escala) * escala
  // si el patrimonio fue negativo, el eje baja de cero para mostrarlo tal cual
  const piso = min < 0 ? -Math.ceil(-min / escala) * escala : 0
  const y = (v: number) => base - ((v - piso) / (techo - piso)) * (base - tope)
  const cero = y(0)
  const grupo = (ancho - 60) / datos.length
  const centro = (i: number) => 60 + grupo * i + grupo / 2
  const linea = datos.map((d, i) => `${i ? 'L' : 'M'}${centro(i)},${y(d.patrimonio)}`).join(' ')

  return (
    <svg className="gr" viewBox={`0 0 ${ancho} ${alto}`} role="img"
         aria-label={t('Ingresos, gastos y patrimonio por mes')}>
      <line className="eje" x1="54" y1={cero} x2={ancho - 8} y2={cero} />
      <line className="eje" x1="54" y1={tope} x2={ancho - 8} y2={tope} strokeDasharray="3 4" />
      {piso < 0 && <line className="eje" x1="54" y1={base} x2={ancho - 8} y2={base} strokeDasharray="3 4" />}
      <text x="48" y={cero + 4} textAnchor="end">0</text>
      <text x="48" y={tope + 4} textAnchor="end">{plataCorta(techo)}</text>
      {piso < 0 && <text x="48" y={base + 4} textAnchor="end">{plataCorta(piso)}</text>}
      {datos.map((d, i) => {
        const w = Math.min(22, grupo / 3)
        return (
          <g key={d.mes} shapeRendering="crispEdges">
            <rect x={centro(i) - w - 2} y={y(d.ingresos)} width={w} height={cero - y(d.ingresos)} fill="var(--mint)">
              <title>{t('Ingresos de {mes}: {monto}', { mes: nombreMes(d.mes), monto: plata(d.ingresos) })}</title>
            </rect>
            <rect x={centro(i) + 2} y={y(d.gastos)} width={w} height={cero - y(d.gastos)} fill="var(--rose)">
              <title>{t('Gastos de {mes}: {monto}', { mes: nombreMes(d.mes), monto: plata(d.gastos) })}</title>
            </rect>
            <text x={centro(i)} y={base + 20} textAnchor="middle" shapeRendering="auto">
              {nombreMes(d.mes).slice(0, 3)}
            </text>
          </g>
        )
      })}
      <path d={linea} fill="none" stroke="var(--li)" strokeWidth="2.5" strokeLinejoin="round" />
      {datos.map((d, i) => (
        <circle key={d.mes} cx={centro(i)} cy={y(d.patrimonio)} r="3.5" fill="var(--li)">
          <title>{t('Patrimonio de {mes}: {monto}', { mes: nombreMes(d.mes), monto: plata(d.patrimonio) })}</title>
        </circle>
      ))}
    </svg>
  )
}

/** El teclado y la selección dan acceso al importe que también expresa el color. */
function Calendario({ mes, porDia }: { mes: string; porDia: Map<string, number> }) {
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const primero = (deTexto(`${mes}-01`).getDay() + 6) % 7
  const max = Math.max(1, ...porDia.values())
  const celdas: (number | null)[] = [...Array(primero).fill(null), ...Array.from({ length: diasDelMes(mes) }, (_, i) => i + 1)]
  const mayor = [...porDia.entries()].sort((a, b) => b[1] - a[1])[0]
  const fecha = seleccion ?? mayor?.[0]
  return <>
    <div className="calendario finance-calendar">
      {[t('Lun'), t('Mar'), t('Mié'), t('Jue'), t('Vie'), t('Sáb'), t('Dom')].map((d, i) => <span key={i} className="cal-cab">{d}</span>)}
      {celdas.map((d, i) => {
        if (d === null) return <span key={i} />
        const f = `${mes}-${String(d).padStart(2, '0')}`
        const monto = porDia.get(f) ?? 0
        const nivel = monto === 0 ? 0 : Math.ceil((monto / max) * 4)
        return <button key={f} type="button" className={`cal-dia n${nivel} ${f === hoy() ? 'hoy' : ''} ${f === fecha ? 'seleccionado' : ''}`}
          aria-pressed={f === fecha} disabled={f > hoy()} onClick={() => setSeleccion(f)}
          aria-label={t('Día {dia}: {monto}', { dia: d, monto: plata(monto) })}>{d}</button>
      })}
    </div>
    <div className="finance-calendar-detail" aria-live="polite">
      <span>{fecha ? t('Día {dia}', { dia: Number(fecha.slice(8, 10)) }) : t('Sin gastos este mes')}{!seleccion && mayor ? ` · ${t('el de mayor gasto')}` : ''}</span>
      <strong>{plata(fecha ? porDia.get(fecha) ?? 0 : 0)}</strong>
    </div>
    <p className="finance-note" style={{ marginTop: 10 }}>{t('Elegí un día para consultar su gasto personal.')}</p>
  </>
}

export function Zauberbuch({ mes, setMes }: { mes: string; setMes: (m: string) => void }) {
  const [periodo, setPeriodo] = useState<'mes' | 'anio'>('mes')
  const todos = useMovimientos()
  const categorias = useCategorias()
  const ajustes = useAjustes()
  const saldos = useSaldos()
  const anio = mes.slice(0, 4)
  const historiaOriginal = useHistoria(periodo === 'anio' ? `${anio}-12` : mes, periodo === 'anio' ? 12 : 6)
  const fechaHoy = hoy()
  const esActual = periodo === 'mes' ? mes === mesActual() : anio === fechaHoy.slice(0, 4)
  const enPeriodo = (m: Movimiento) => periodo === 'mes' ? mesDe(m.fecha) === mes : m.fecha.startsWith(anio)
  const delPeriodo = todos.filter((m) => enPeriodo(m) && m.fecha <= fechaHoy)
  const programados = todos.filter((m) => enPeriodo(m) && m.fecha > fechaHoy)
  const resumen = resumir(delPeriodo, categorias)
  const previsto = resumir(programados, categorias)
  const previo = periodo === 'mes' ? moverMes(mes, -1) : String(Number(anio) - 1)
  const finComparable = esActual ? sumarMeses(fechaHoy, periodo === 'mes' ? -1 : -12) : fechaHoy
  const anteriores = todos.filter((m) => (periodo === 'mes' ? mesDe(m.fecha) === previo : m.fecha.startsWith(previo)) && m.fecha <= finComparable)
  const resumenPrevio = resumir(anteriores, categorias)
  const gastos = delPeriodo.filter((m) => m.tipo === 'gasto' && costoReal(m) > 0)
  const historia = useMemo(() => historiaOriginal.filter((h) => h.mes <= mesActual()).map((h) => {
    const r = resumir(todos.filter((m) => mesDe(m.fecha) === h.mes && m.fecha <= hoy()), categorias)
    return { ...h, ingresos: r.ingresos, gastos: r.gastos,
      patrimonio: h.mes === mesActual() && saldos ? saldos.totalGs + saldos.meDeben - saldos.debo : h.patrimonio }
  }), [historiaOriginal, todos, categorias, saldos])
  const diasPeriodo = periodo === 'mes' ? diasDelMes(mes)
    : Math.round((deTexto(`${Number(anio) + 1}-01-01`).getTime() - deTexto(`${anio}-01-01`).getTime()) / 86_400_000)
  const futuro = periodo === 'mes' ? mes > mesActual() : anio > fechaHoy.slice(0, 4)
  const transcurridos = futuro ? 0 : esActual ? periodo === 'mes' ? Number(fechaHoy.slice(8, 10))
    : Math.round((deTexto(fechaHoy).getTime() - deTexto(`${anio}-01-01`).getTime()) / 86_400_000) + 1 : diasPeriodo
  const promedio = resumen.gastos / Math.max(1, transcurridos)
  const proyeccion = Math.round(promedio * diasPeriodo)
  const variacion = resumenPrevio.gastos > 0 ? ((resumen.gastos - resumenPrevio.gastos) / resumenPrevio.gastos) * 100 : null
  const nombrePeriodo = periodo === 'mes' ? nombreMes(mes) : anio
  const porDia = new Map<string, number>()
  const porComercio = new Map<string, number>()
  const porEtiqueta = new Map<string, number>()
  for (const m of gastos) {
    const monto = aGuaranies(costoReal(m), m.moneda, m.cotizacion)
    if (monto <= 0) continue
    porDia.set(m.fecha, (porDia.get(m.fecha) ?? 0) + monto)
    if (m.lugar) porComercio.set(m.lugar, (porComercio.get(m.lugar) ?? 0) + monto)
    for (const etiqueta of new Set(m.etiquetas ?? [])) porEtiqueta.set(etiqueta, (porEtiqueta.get(etiqueta) ?? 0) + monto)
  }
  const comparacion = variacion === null ? t('Sin datos comparables anteriores')
    : t('{variacion} % frente al período anterior', { variacion: `${variacion > 0 ? '+' : ''}${variacion.toFixed(0)}` })

  return <>
    <div className="hoja-cab finance-heading">
      <div><h1>{t('Informes')}</h1><p>{t('Descubrí dónde gastás más y cómo cambia tu dinero.')}</p></div>
      <div className="botones" style={{ alignItems: 'center' }}>
        <div className="botones segmentos chicos" role="group" aria-label={t('Período del informe')}>
          <button className={`btn chico ${periodo === 'mes' ? 'on' : ''}`} aria-pressed={periodo === 'mes'} onClick={() => setPeriodo('mes')}>{t('Mes')}</button>
          <button className={`btn chico ${periodo === 'anio' ? 'on' : ''}`} aria-pressed={periodo === 'anio'} onClick={() => setPeriodo('anio')}>{t('Año')}</button>
        </div>
        <SelectorMes mes={mes} cambiar={setMes} />
      </div>
    </div>

    <div className="tiles finance-metrics">
      <Tile etiqueta={t('Gasto personal')} tono="down" valor={plataCorta(resumen.gastos)} sub={comparacion} />
      <Tile etiqueta={t('Promedio diario')} valor={plataCorta(promedio)} sub={t('{cantidad} días del período', { cantidad: transcurridos })} />
      <Tile etiqueta={t('Ingresos')} tono="up" valor={plataCorta(resumen.ingresos)} sub={plata(resumen.ingresos)} />
      <Tile etiqueta={t('Balance del período')} tono="key" valor={plataCorta(resumen.neto)} sub={t('Ingresos menos gastos')} />
    </div>
    {esActual && <p className="finance-note" style={{ marginTop: -10, marginBottom: 18 }}>{t('La comparación usa los mismos días transcurridos del período anterior.')}</p>}

    {programados.length > 0 && <div className="finance-scheduled">
      <p><strong>{t('{cantidad} movimientos programados', { cantidad: programados.length })}</strong>{t('Estos importes futuros no están incluidos en los gráficos de gastos realizados.')}</p>
      <span className="finance-scheduled-value">{plata(previsto.gastos)}<small>{t('Gastos futuros registrados')}</small></span>
      {previsto.ingresos > 0 && <span className="finance-scheduled-value pos">{plata(previsto.ingresos)}<small>{t('Ingresos futuros registrados')}</small></span>}
    </div>}

    <GastosCategoria key={`${periodo}-${mes}`} movimientos={delPeriodo} categorias={categorias} periodo={nombrePeriodo} />

    <section className="card finance-section" aria-labelledby="informe-evolucion">
      <div className="card-cab"><div><p className="finance-eyebrow">{t('LA PERSPECTIVA COMPLETA')}</p><h2 id="informe-evolucion">{t('Tu dinero en el tiempo')}</h2></div></div>
      <div className="finance-chart-legend"><span><i style={{ background: 'var(--mint)' }} />{t('Ingresos')}</span><span><i style={{ background: 'var(--rose)' }} />{t('Gastos')}</span><span><i style={{ background: 'var(--li)' }} />{t('Patrimonio')}</span></div>
      {historia.some((h) => h.ingresos !== 0 || h.gastos !== 0 || h.patrimonio !== 0) ? <>
        <div style={{ overflowX: 'auto' }}><div style={{ minWidth: 450 }}><Grafico datos={historia} /></div></div>
        <details className="finance-chart-table"><summary>{t('Ver los valores del gráfico')}</summary>
          <table><caption className="finance-note">{t('Importes en guaraníes. El mes actual muestra los datos realizados hasta hoy.')}</caption>
            <thead><tr><th scope="col">{t('Mes')}</th><th scope="col">{t('Ingresos')}</th><th scope="col">{t('Gastos')}</th><th scope="col">{t('Patrimonio')}</th></tr></thead>
            <tbody>{historia.map((h) => <tr key={h.mes}><th scope="row">{nombreMes(h.mes)}</th><td>{plata(h.ingresos)}</td><td>{plata(h.gastos)}</td><td>{plata(h.patrimonio)}</td></tr>)}</tbody>
          </table>
        </details>
      </> : <div className="finance-empty"><h3>{t('Todavía no hay evolución para mostrar')}</h3><p>{t('Con tus movimientos y saldos, este gráfico mostrará cómo cambia tu dinero.')}</p></div>}
    </section>

    <div className="grid g2 finance-section">
      <section className="card">
        <div className="card-cab"><h3>{periodo === 'mes' ? t('Día por día') : t('Mes por mes')}</h3></div>
        {periodo === 'mes' ? <Calendario key={mes} mes={mes} porDia={porDia} /> : <div className="rows">
          {historia.map((h) => <div className="row" key={h.mes}><span className="nm"><b>{nombreMes(h.mes)}</b><span>{t('Balance: {monto}', { monto: plata(h.ingresos - h.gastos) })}</span></span><span className="amt neg">{plataCorta(h.gastos)}</span></div>)}
          {historia.length === 0 && <p className="finance-note">{t('Este período todavía no comenzó.')}</p>}
        </div>}
      </section>
      <section className="card">
        <p className="finance-eyebrow">{t('PARA PLANIFICAR')}</p><h3>{t('Tu ritmo de gasto')}</h3>
        {esActual && transcurridos > 0 && resumen.gastos > 0 ? <>
          <p className="finance-hero-value num">{plataCorta(proyeccion)}</p><p>{t('Gasto estimado al terminar el período')}</p>
          <p className="finance-note" style={{ marginTop: 12 }}>{t('Estimación basada en tu promedio diario. Los pagos futuros registrados se muestran aparte; no es una predicción de tu saldo.')}</p>
        </> : <><p className="finance-hero-value num">{plata(promedio)}</p><p>{t('Promedio de gasto personal por día')}</p></>}
        {ajustes && ajustes.sueldoMensual > 0 && promedio > 0 && <p className="finance-note" style={{ marginTop: 14 }}>{t('Equivale a {tiempo} de trabajo por día.', { tiempo: zeitwert(promedio, ajustes.sueldoMensual, ajustes.horasPorMes) })}</p>}
      </section>
    </div>
    <div className="grid g2 finance-section">
      <Ranking titulo={t('Comercios donde más gastás')} vacio={t('Agregá el comercio a tus movimientos para ver este desglose.')} filas={[...porComercio.entries()]} />
      <Ranking titulo={t('Gastos por etiqueta')} vacio={t('Etiquetá tus movimientos para comparar viajes, proyectos o actividades.')} filas={[...porEtiqueta.entries()]} prefijo="#" nota={t('Un gasto con varias etiquetas aparece en cada una; estos importes no se suman entre sí.')} />
    </div>
  </>
}

function Ranking({ titulo, vacio, filas, prefijo = '', nota }: { titulo: string; vacio: string; filas: [string, number][]; prefijo?: string; nota?: string }) {
  const ordenadas = [...filas].sort((a, b) => b[1] - a[1]).slice(0, 8)
  const max = Math.max(1, ...ordenadas.map(([, monto]) => monto))
  return <section className="card finance-ranking">
    <div className="finance-ranking-heading"><h3>{titulo}</h3>{filas.length > 8 && <span className="finance-ranking-count">{t('Los 8 mayores')}</span>}</div>
    {ordenadas.length === 0 ? <p className="finance-note">{vacio}</p> : <div className="ranking">
      {ordenadas.map(([nombre, monto]) => <div key={nombre} className="ranking-fila"><span className="ranking-nombre">{prefijo}{nombre}</span><span className="ranking-barra" aria-hidden="true"><i style={{ width: `${(monto / max) * 100}%` }} /></span><span className="ranking-v">{plata(monto)}</span></div>)}
    </div>}
    {nota && <p className="finance-note" style={{ marginTop: 15 }}>{nota}</p>}
  </section>
}


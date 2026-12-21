import { useEffect, useId, useMemo, useState } from 'react'
import { costoReal, raizDe } from '../datos/consultas'
import { aGuaranies, fechaCorta, hoy, plata, plataCorta } from '../datos/moneda'
import type { Categoria, Movimiento } from '../datos/tipos'
import { numero, t, useIdioma } from '../i18n'
import { Icono } from './piezas'
import { etiquetaCategoria } from './nombresCategorias'
import { NombreCategoria } from './NombreCategoria'
import './informes.css'
import './gastos-interaccion.css'

const COLORES = ['#8b69cf', '#db7c9b', '#55a78f', '#cb9e53', '#6c9dcc', '#b77e5c', '#ad80b8', '#579aab']

export interface SeleccionGastoCategoria {
  id: number
  categoria?: Categoria
  monto: number
  porcentaje: number
  periodo: string
  periodoId: string
  solicitud: number
}

function sectorAnillo(inicio: number, fin: number): string {
  const punto = (porcentaje: number, radio: number) => {
    const radian = porcentaje / 100 * Math.PI * 2 - Math.PI / 2
    return `${50 + Math.cos(radian) * radio},${50 + Math.sin(radian) * radio}`
  }
  // Two arcs are necessary for the complete circle when there is just one category.
  if (fin - inicio >= 99.999999) return 'M50,0 A50,50 0 1 1 50,100 A50,50 0 1 1 50,0 M50,12 A38,38 0 1 0 50,88 A38,38 0 1 0 50,12 Z'
  const grande = fin - inicio > 50 ? 1 : 0
  return `M${punto(inicio, 50)} A50,50 0 ${grande} 1 ${punto(fin, 50)} L${punto(fin, 38)} A38,38 0 ${grande} 0 ${punto(inicio, 38)} Z`
}

/** Una sola definición de gasto personal para totales, categorías y detalle. */
export function GastosCategoria({ movimientos, categorias, periodo, periodoId = periodo, editar, verInforme, nuevoGasto, alSeleccionar, compacto = false }: {
  movimientos: Movimiento[]
  categorias: Categoria[]
  periodo: string
  periodoId?: string
  editar?: (movimiento: Movimiento) => void
  verInforme?: () => void
  nuevoGasto?: () => void
  alSeleccionar?: (seleccion: SeleccionGastoCategoria | null) => void
  compacto?: boolean
}) {
  const id = useId()
  const idioma = useIdioma()
  const [seleccion, setSeleccion] = useState<number | null>(null)
  const [solicitud, setSolicitud] = useState(0)
  const datos = useMemo(() => {
    const grupos = new Map<number, { id: number; nombre: string; categoria?: Categoria; icono: string; total: number; movimientos: Movimiento[] }>()
    for (const m of movimientos) {
      if (m.tipo !== 'gasto' || m.fecha > hoy()) continue
      const monto = aGuaranies(costoReal(m), m.moneda, m.cotizacion)
      if (monto <= 0) continue
      const raiz = raizDe(m.categoriaId, categorias)
      const cat = categorias.find((c) => c.id === raiz)
      const grupo = grupos.get(raiz) ?? { id: raiz, nombre: cat ? etiquetaCategoria(cat) : t('Sin categoría'), categoria: cat, icono: cat?.icono ?? 'coin', total: 0, movimientos: [] }
      grupo.total += monto
      grupo.movimientos.push(m)
      grupos.set(raiz, grupo)
    }
    return [...grupos.values()].sort((a, b) => b.total - a.total).map((g, i) => ({ ...g, color: COLORES[i % COLORES.length] }))
  }, [movimientos, categorias, idioma])
  const total = datos.reduce((s, p) => s + p.total, 0)
  const elegida = datos.find((p) => p.id === seleccion)
  const mayor = datos[0]
  // Refresh the selected figures after an edit or a language change without repeating the reaction.
  useEffect(() => {
    alSeleccionar?.(elegida && total > 0 ? {
      id: elegida.id, categoria: elegida.categoria, monto: elegida.total,
      porcentaje: elegida.total / total * 100, periodo, periodoId, solicitud,
    } : null)
  }, [elegida, total, periodo, periodoId, solicitud, alSeleccionar])

  function elegirCategoria(categoriaId: number) {
    setSeleccion(categoriaId)
    setSolicitud((n) => n + 1)
  }
  const subcategorias = new Map<number, number>()
  for (const m of elegida?.movimientos ?? []) {
    subcategorias.set(m.categoriaId, (subcategorias.get(m.categoriaId) ?? 0) + aGuaranies(costoReal(m), m.moneda, m.cotizacion))
  }
  const detalle = [...(elegida?.movimientos ?? [])]
    .sort((a, b) => aGuaranies(costoReal(b), b.moneda, b.cotizacion) - aGuaranies(costoReal(a), a.moneda, a.cotizacion)).slice(0, 3)
  let avance = 0
  const segmentos = datos.map((p) => {
    const inicio = avance
    avance += (p.total / total) * 100
    return { ...p, trazo: sectorAnillo(inicio, avance) }
  })
  const porcentaje = (monto: number) => `${numero((monto / total) * 100, { maximumFractionDigits: 1 })} %`

  return (
    <section className={`card gasto-card ${compacto ? 'gasto-card-compacto' : ''}`} aria-labelledby={`${id}-titulo`}>
      <div className="card-cab">
        <div>
          {!compacto && <p className="finance-eyebrow">{periodo}</p>}
          <h2 id={`${id}-titulo`}>{t(compacto ? 'Gastos por categoría' : '¿En qué se fue tu dinero?')}</h2>
        </div>
        {verInforme && <button className="btn chico" onClick={verInforme}>{t('Ver informe')} <span aria-hidden="true">↗</span></button>}
      </div>
      {total === 0 ? (
        <div className="finance-empty">
          <span className="finance-empty-icon"><Icono nombre="coin" tam={28} /></span>
          <h3>{t('Tu primer gasto empieza este gráfico')}</h3>
          <p>{t('Registrá un gasto y vas a ver tus categorías ordenadas de mayor a menor.')}</p>
          {nuevoGasto && !compacto && <button className="btn fuerte" onClick={nuevoGasto}>{t('Registrar un gasto')}</button>}
        </div>
      ) : (
        <>
          {!compacto && <div className="gasto-insight">
            <span className="gasto-insight-icon"><Icono nombre={mayor.icono} tam={20} /></span>
            <p>{t('Tu mayor gasto está en')} <strong>{mayor.categoria ? <NombreCategoria categoria={mayor.categoria} /> : mayor.nombre}</strong><span>{t('{porcentaje} del total · {monto}', { porcentaje: porcentaje(mayor.total), monto: plata(mayor.total) })}</span></p>
          </div>}
          <div className="gasto-distribucion">
            <div className="gasto-donut-wrap">
              <div className="gasto-donut">
                <svg className="gasto-donut-sectores" viewBox="0 0 100 100" aria-label={t('Categorías ordenadas por gasto')}>
                  {segmentos.map((p) => <path key={p.id} d={p.trazo} fill={p.color} fillRule="evenodd"
                    className="gasto-donut-sector" role="button" tabIndex={0}
                    aria-label={`${p.nombre}: ${plata(p.total)}, ${porcentaje(p.total)}`}
                    aria-pressed={elegida?.id === p.id} aria-controls={`${id}-detalle`}
                    onClick={() => elegirCategoria(p.id)} onKeyDown={(evento) => {
                      if (evento.key === 'Enter' || evento.key === ' ') { evento.preventDefault(); elegirCategoria(p.id) }
                    }} />)}
                </svg>
                <div className="gasto-donut-centro" aria-hidden="true">
                  <span>{compacto ? t('Gastos') : elegida?.categoria ? <NombreCategoria categoria={elegida.categoria} /> : elegida?.nombre ?? t('Gasto personal')}</span>
                  <strong>{plataCorta(compacto ? total : elegida?.total ?? total)}</strong>
                  <small>{!compacto && elegida ? porcentaje(elegida.total) : t('guaraníes')}</small>
                </div>
              </div>
              {!compacto && <p className="gasto-total"><span>{t('Total realizado')}</span><b>{plata(total)}</b></p>}
            </div>
            <div className="gasto-categorias" aria-label={t('Categorías ordenadas por gasto')}>
              {(compacto ? datos.slice(0, 4) : datos).map((p, i) => (
                <button key={p.id} type="button" className={`gasto-categoria ${elegida?.id === p.id ? 'activa' : ''}`}
                  aria-pressed={elegida?.id === p.id} aria-controls={`${id}-detalle`}
                  onClick={() => elegirCategoria(p.id)}>
                  <span className="gasto-orden">{String(i + 1).padStart(2, '0')}</span>
                  <span className="gasto-categoria-main"><span className="gasto-categoria-nombre">{p.categoria ? <NombreCategoria categoria={p.categoria} /> : p.nombre}</span>
                    <span className="gasto-mini-bar" aria-hidden="true"><i style={{ width: `${(p.total / mayor.total) * 100}%`, background: p.color }} /></span>
                  </span>
                  <span className="gasto-categoria-monto"><b>{plata(p.total)}</b><small>{porcentaje(p.total)}</small></span>
                  <span className="gasto-chevron" aria-hidden="true">{elegida?.id === p.id ? '−' : '+'}</span>
                </button>
              ))}
              {!compacto && <p className="finance-note">{t('Elegí una categoría para explorar sus gastos.')}</p>}
            </div>
          </div>
          <div id={`${id}-detalle`} aria-live="polite">
            {elegida && (compacto ? <div className="gasto-seleccion-compacta">
              <span>{elegida.categoria ? <NombreCategoria categoria={elegida.categoria} /> : elegida.nombre}<b>{plata(elegida.total)} · {porcentaje(elegida.total)}</b></span>
              <button className="btn chico" onClick={() => setSeleccion(null)}>{t('Cerrar detalle')}</button>
            </div> : <div className="gasto-detalle">
              <div className="card-cab"><h3>{elegida.categoria ? <NombreCategoria categoria={elegida.categoria} /> : elegida.nombre}</h3><button className="btn chico" onClick={() => setSeleccion(null)}>{t('Cerrar detalle')}</button></div>
              {subcategorias.size > 1 && <div className="gasto-subcategorias">
                {[...subcategorias.entries()].sort((a, b) => b[1] - a[1]).map(([catId, monto]) => {
                  const categoria = categorias.find((c) => c.id === catId)
                  return <span key={catId}>{catId === elegida.id ? t('General') : categoria ? <NombreCategoria categoria={categoria} /> : t('Sin categoría')} <b>{plata(monto)}</b></span>
                })}
              </div>}
              <p className="finance-eyebrow">{t('Mayores movimientos')}</p>
              <div className="gasto-detalle-filas">{detalle.map((m) => {
                const categoria = categorias.find((c) => c.id === m.categoriaId)
                const contenido = <><span><b>{m.lugar || m.nota || (categoria ? etiquetaCategoria(categoria) : t('Gasto'))}</b><small>{fechaCorta(m.fecha)}</small></span><strong>{plata(aGuaranies(costoReal(m), m.moneda, m.cotizacion))}</strong></>
                return editar ? <button key={m.id} className="gasto-movimiento" onClick={() => editar(m)}>{contenido}</button> : <div key={m.id} className="gasto-movimiento">{contenido}</div>
              })}</div>
            </div>)}
          </div>
          {!compacto && <p className="finance-note gasto-criterio">{t('Tu parte de los gastos, menos reintegros recibidos. Las transferencias y los movimientos futuros se muestran aparte.')}</p>}
        </>
      )}
    </section>
  )
}

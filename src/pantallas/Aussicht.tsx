import { etiquetaCategoria } from '../ui/nombresCategorias'
import { NombreCategoria } from '../ui/NombreCategoria'
import { useCallback, useMemo, useRef, useState } from 'react'
import {
  resumir, useAjustes, useBeneficios, useCategorias, useCuentas, useDeudas, useEvolucion, useMovimientos,
  useRituales, useSaldos, useTasas,
} from '../datos/consultas'
import { movimientoDe, saltarRitual } from '../datos/rituales'
import {
  BASE, convertir, diasHasta, fechaCorta, hoy, mesActual, nombreMes, plata, plataCorta, sumarMeses,
} from '../datos/moneda'
import type { Movimiento } from '../datos/tipos'
import { elegirLinea } from '../personajes/elenco'
import { fechaCompleta } from '../ui/CalendarioFecha'
import { avisar } from '../ui/avisos'
import { BarraMana, Icono, SelectorMes } from '../ui/piezas'
import { FilaMovimiento } from './Chronik'
import { beneficiosDeHoy } from './Segen'
import { GastosCategoria, type SeleccionGastoCategoria } from '../ui/GastosCategoria'
import { ReaccionGasto } from '../personajes/ReaccionGasto'
import { numero, t, useIdioma } from '../i18n'
import '../ui/inicio-diario.css'

interface Proximo {
  clave: string
  fecha: string
  titulo: string
  detalle: string
  monto: string
  tono: 'neg' | 'pos' | ''
  acciones?: { nombre: string; hacer: () => void }[]
}

export function Aussicht({ mes, fecha, fechaHoy, setMes, irA, editar, nuevoMovimiento, vistaActividad, setVistaActividad }: {
  mes: string
  fecha: string
  fechaHoy: string
  setMes: (m: string) => void
  irA: (p: string) => void
  editar: (m: Movimiento) => void
  nuevoMovimiento: (base: Partial<Movimiento>) => void
  vistaActividad: 'recientes' | 'dia'
  setVistaActividad: (vista: 'recientes' | 'dia') => void
}) {
  const idioma = useIdioma()
  const [seleccionGasto, setSeleccionGasto] = useState<SeleccionGastoCategoria | null>(null)
  const [mostrarCompania, setMostrarCompania] = useState(false)
  const [mostrarVencimientos, setMostrarVencimientos] = useState(false)
  const [mostrarDetalles, setMostrarDetalles] = useState(false)
  const ultimaSolicitud = useRef('')
  const seleccionarGasto = useCallback((seleccion: SeleccionGastoCategoria | null) => {
    setSeleccionGasto(seleccion)
    if (!seleccion) return
    const solicitud = `${seleccion.periodoId}:${seleccion.id}:${seleccion.solicitud}`
    if (ultimaSolicitud.current !== solicitud) {
      ultimaSolicitud.current = solicitud
      setMostrarCompania(true)
    }
  }, [])
  const movs = useMovimientos(mes)
  const categorias = useCategorias()
  const cuentas = useCuentas()
  const ajustes = useAjustes()
  const saldos = useSaldos()
  const rituales = useRituales()
  const deudas = useDeudas()
  const tasas = useTasas()
  const beneficios = useBeneficios()
  const todos = useMovimientos()
  const realizados = useMemo(() => movs.filter((m) => m.fecha <= fechaHoy), [movs, fechaHoy])
  const programados = useMemo(() => movs.filter((m) => m.fecha > fechaHoy), [movs, fechaHoy])
  const resumen = useMemo(() => resumir(realizados, categorias), [realizados, categorias])
  const previsto = useMemo(() => resumir(programados, categorias), [programados, categorias])
  const esEsteMes = mes === mesActual()

  const perforadas = categorias.filter(
    (c) => !c.padreId && c.limite > 0 && (resumen.porCategoria.get(c.id!) ?? 0) > c.limite,
  )
  const vencidas = deudas.filter((d) => !d.saldada && d.resta > 0 && d.vence && d.vence < hoy())

  // Quién habla y qué dice, según lo que muestran los números.
  const charla = useMemo(() => {
    if (resumen.cantidad === 0) return elegirLinea('bienvenida')
    if (perforadas.length > 0) return elegirLinea('zoltraak')
    if (vencidas.length > 0) return elegirLinea('promesaVencida')
    if ((ajustes?.racha ?? 0) >= 7) return elegirLinea('racha')
    if (resumen.neto > 0) return elegirLinea('buenMes')
    if (resumen.neto < 0) return elegirLinea('malMes')
    return elegirLinea('bienvenida')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumen.cantidad, perforadas.length, vencidas.length, resumen.neto, ajustes?.racha, idioma])

  // Lo que viene en los próximos 10 días: rituales, tarjetas y promesas.
  const proximos = useMemo(() => {
    const lista: Proximo[] = []
    const tope = 10
    for (const r of rituales) {
      if (!r.activo || diasHasta(r.proxima) > tope) continue
      const vencido = r.proxima < hoy()
      lista.push({
        clave: `r${r.id}`,
        fecha: r.proxima,
        titulo: r.nombre,
        detalle: r.modo === 'auto' ? t('Registro automático') : vencido ? t('Esperando confirmación') : t('Requiere confirmación'),
        monto: (r.tipo === 'ingreso' ? '+' : r.tipo === 'gasto' ? '−' : '') + plata(r.monto, r.moneda).replace('Gs. ', ''),
        tono: r.tipo === 'ingreso' ? 'pos' : r.tipo === 'gasto' ? 'neg' : '',
        acciones: r.modo === 'aviso' && diasHasta(r.proxima) <= 0 ? [
          { nombre: t('Anotar'), hacer: () => nuevoMovimiento(movimientoDe(r, r.proxima, tasas, cuentas.find(c => c.id === r.cuentaDestinoId)?.moneda)) },
          { nombre: t('Saltar'), hacer: async () => { try { await saltarRitual(r); avisar(t('{nombre}: salteado esta vez.', { nombre: r.nombre })) } catch (e) { avisar(e instanceof Error ? e.message : t('Revisá los importes, las fechas y las cuentas.')) } } },
        ] : undefined,
      })
    }
    for (const c of cuentas) {
      if (c.tipo !== 'tarjeta' || c.archivada || !c.diaVencimiento) continue
      const deuda = -(saldos?.porCuenta.get(c.id!) ?? 0)
      if (deuda <= 0) continue
      let vence = sumarMeses(`${hoy().slice(0, 7)}-01`, 0, c.diaVencimiento)
      if (vence < hoy()) vence = sumarMeses(vence, 1, c.diaVencimiento)
      if (diasHasta(vence) > tope) continue
      lista.push({
        clave: `t${c.id}`, fecha: vence, titulo: t('Revisar {nombre}', { nombre: c.nombre }), detalle: t('Saldo total de tarjeta; verificá tu extracto'),
        monto: '−' + plata(deuda, c.moneda).replace('Gs. ', ''), tono: 'neg',
      })
    }
    for (const d of deudas) {
      if (d.saldada || d.resta <= 0 || !d.vence || diasHasta(d.vence) > tope) continue
      lista.push({
        clave: `d${d.id}`, fecha: d.vence,
        titulo: d.sentido === 'meDeben' ? t('{persona} te tiene que devolver', { persona: d.persona }) : t('Le tenés que devolver a {persona}', { persona: d.persona }),
        detalle: d.vence < hoy() ? t('Vencida') : t('Préstamo'),
        monto: plata(d.resta, d.moneda).replace('Gs. ', ''), tono: d.sentido === 'meDeben' ? 'pos' : 'neg',
      })
    }
    for (const m of todos) {
      const r = m.reintegro
      if (r?.estado !== 'pendiente' || diasHasta(r.esperado) > tope) continue
      lista.push({
        clave: `i${m.id}`, fecha: r.esperado, titulo: t('Reintegro de {compra}', { compra: m.lugar || m.nota || t('una compra') }),
        detalle: r.esperado < hoy() ? t('Atrasado: revisá la tarjeta') : t('Marcá el reintegro cuando llegue'),
        monto: '+' + plata(r.monto, m.moneda).replace('Gs. ', ''), tono: 'pos',
      })
    }
    return lista.sort((a, b) => a.fecha.localeCompare(b.fecha))
  }, [rituales, cuentas, deudas, saldos, todos, idioma, tasas, nuevoMovimiento, fechaHoy])

  const horasGastadas = ajustes && ajustes.sueldoMensual > 0 && ajustes.horasPorMes > 0
    ? Math.round(resumen.gastos / (ajustes.sueldoMensual / ajustes.horasPorMes))
    : 0

  const conPresupuesto = categorias
    .filter((c) => c.tipo === 'gasto' && !c.padreId && c.limite > 0)
    .map((c) => ({ cat: c, usado: resumen.porCategoria.get(c.id!) ?? 0 }))
    .sort((a, b) => b.usado / b.cat.limite - a.usado / a.cat.limite)
    .slice(0, 4)

  const patrimonio = (saldos?.totalGs ?? 0) + (saldos?.meDeben ?? 0) - (saldos?.debo ?? 0)
  const secundaria = ajustes?.monedaSecundaria
  const extranjeras = [...(saldos?.porMoneda ?? new Map<string, number>()).entries()]
    .filter(([m, v]) => m !== BASE && v !== 0).map(([m, v]) => plata(v, m))
  const deHoy = beneficiosDeHoy(beneficios)
  const recientes = realizados.slice(0, 5)

  const actividad = vistaActividad === 'dia' ? movs.filter(m => m.fecha === fecha) : recientes
  const vencimientosVisibles = mostrarVencimientos ? proximos : proximos.slice(0, 3)

  return (
    <div className="inicio-diario">
      <div className="hoja-cab inicio-cabecera">
        <h1>{t('Inicio')}</h1>
        <div className="inicio-periodo"><SelectorMes mes={mes} cambiar={setMes} /></div>
      </div>

      <section className="card inicio-saldo" aria-labelledby="inicio-saldo-titulo">
        <div className="inicio-saldo-fila">
          <div>
            <h2 id="inicio-saldo-titulo">{t('Saldo actual en tus cuentas')}</h2>
            <p className="inicio-saldo-valor num">{saldos ? plata(saldos.totalGs) : '—'}</p>
            {secundaria && tasas[secundaria] && <p className="finance-note">≈ {plata(convertir(saldos?.totalGs ?? 0, BASE, secundaria, tasas), secundaria)}</p>}
          </div>
          <button className="btn chico" onClick={() => irA('beutel')}>{t('Ver cuentas')}</button>
        </div>
        <dl className="inicio-resumen">
          <div><dt>{t('Ingresos del mes')}</dt><dd className="pos">{plata(resumen.ingresos)}</dd></div>
          <div><dt>{t('Gastos del mes')}</dt><dd className="neg">{plata(resumen.gastos)}</dd></div>
        </dl>
        <button className="btn fuerte inicio-registrar" onClick={() => nuevoMovimiento({ tipo: 'gasto' })}>+ {t('Registrar gasto')}</button>
      </section>

      <GastosCategoria key={`grafico-${mes}`} compacto movimientos={realizados} categorias={categorias} periodo={nombreMes(mes)} periodoId={mes} editar={editar}
        verInforme={() => irA('zauberbuch')} nuevoGasto={() => nuevoMovimiento({ tipo: 'gasto' })}
        alSeleccionar={seleccionarGasto} />

      {ajustes?.companeros !== false && <div className="inicio-compania">
        <button className="btn chico inicio-compania-toggle" aria-expanded={mostrarCompania} aria-controls="inicio-compania-panel"
          onClick={() => setMostrarCompania(v => !v)}>
          <Icono nombre="flower" tam={18} />{t(mostrarCompania ? 'Ocultar a la compañía' : 'Ver a la compañía')}
          <span aria-hidden="true">{mostrarCompania ? '−' : '+'}</span>
        </button>
        <div id="inicio-compania-panel" hidden={!mostrarCompania}>
          <ReaccionGasto key={`reaccion-${mes}`} seleccion={seleccionGasto?.periodoId === mes ? seleccionGasto : null}
            inicial={charla.quien} animaciones={mostrarCompania && ajustes?.animaciones !== false} />
        </div>
      </div>}

      <section className="card inicio-actividad" aria-labelledby="inicio-actividad-titulo">
        <div className="card-cab">
          <h2 id="inicio-actividad-titulo">{t(vistaActividad === 'dia' ? 'Movimientos del día' : 'Últimos movimientos')}</h2>
          <button className="btn chico" onClick={() => irA('chronik')}>{t('Ver todos')}</button>
        </div>
        <div className="inicio-actividad-filtros" role="group" aria-label={t('Movimientos que se muestran')}>
          <button className={vistaActividad === 'recientes' ? 'on' : ''} aria-pressed={vistaActividad === 'recientes'} onClick={() => setVistaActividad('recientes')}>{t('Recientes')}</button>
          <button className={vistaActividad === 'dia' ? 'on' : ''} aria-pressed={vistaActividad === 'dia'} onClick={() => setVistaActividad('dia')}>{t(fecha === fechaHoy ? 'Hoy' : 'Fecha elegida')}</button>
        </div>
        <p className="inicio-actividad-fecha">
          {vistaActividad === 'dia'
            ? <><time dateTime={fecha}>{fechaCompleta(fecha)}</time>{fecha > fechaHoy ? ` · ${t('Programados')}` : ''}</>
            : nombreMes(mes)}
        </p>
        {actividad.length === 0 ? <div className="inicio-sin-actividad">
          <p>{t(vistaActividad === 'dia' ? 'No hay movimientos para este día.' : 'Sin movimientos realizados')}</p>
          <button className="btn chico" onClick={() => nuevoMovimiento({ tipo: 'gasto', ...(vistaActividad === 'dia' ? { fecha } : {}) })}>{t('Registrar un gasto')}</button>
        </div> : <div className="rows">
          {actividad.map(m => <FilaMovimiento key={m.id} m={m} categorias={categorias} cuentas={cuentas}
            conFecha={vistaActividad === 'recientes'} sueldo={ajustes?.sueldoMensual} horas={ajustes?.horasPorMes} alTocar={() => editar(m)} />)}
        </div>}
      </section>

      {esEsteMes && proximos.length > 0 && <section className="card inicio-vencimientos" aria-labelledby="inicio-vencimientos-titulo">
        <div className="card-cab">
          <h2 id="inicio-vencimientos-titulo">{t('Próximos vencimientos')}</h2>
          <span className="pill">{proximos.length}</span>
        </div>
        <div className="rows">
          {vencimientosVisibles.map(p => <div className="row inicio-vencimiento" key={p.clave}>
            <span className="ico fecha-ico" aria-hidden="true"><b>{Number(p.fecha.slice(8, 10))}</b></span>
            <span className="nm"><b>{p.titulo}</b><span>
              {diasHasta(p.fecha) === 0 ? t('hoy') : diasHasta(p.fecha) < 0 ? t('hace {dias} días', { dias: -diasHasta(p.fecha) }) : fechaCorta(p.fecha)}
              {' · '}{p.detalle}
            </span></span>
            <span className={`amt ${p.tono}`}>{p.monto}</span>
            {p.acciones && <span className="botones inicio-vencimiento-acciones">
              {p.acciones.map(a => <button key={a.nombre} className="btn chico" onClick={a.hacer}>{a.nombre}</button>)}
            </span>}
          </div>)}
        </div>
        <div className="inicio-vencimientos-enlaces">
          {proximos.length > 3 && <button className="btn chico" aria-expanded={mostrarVencimientos} onClick={() => setMostrarVencimientos(v => !v)}>
            {t(mostrarVencimientos ? 'Mostrar menos' : 'Ver todos los vencimientos')}
          </button>}
          <button className="btn chico" onClick={() => irA('rituale')}>{t('Pagos recurrentes')}</button>
        </div>
      </section>}

      {perforadas.length > 0 && <button className="inicio-alerta" onClick={() => irA('vorrat')}>
        <Icono nombre="potion" tam={22} />
        <span><b>{t('Presupuesto superado')}</b><small>{perforadas.map(c => etiquetaCategoria(c)).join(', ')}</small></span>
        <span aria-hidden="true">↗</span>
      </button>}

      <details className="card inicio-mas-mes" onToggle={evento => setMostrarDetalles(evento.currentTarget.open)}>
        <summary>{t('Más del mes')}<span aria-hidden="true">+</span></summary>
        <div className="inicio-detalles-mes">
          <dl className="inicio-resumen">
            <div><dt>{t('Balance del mes')}</dt><dd>{plata(resumen.neto)}</dd></div>
            <div><dt>{t('Tasa de ahorro')}</dt><dd>{resumen.ingresos > 0 ? `${numero(resumen.tasaAhorro, { maximumFractionDigits: 1 })} %` : '—'}</dd></div>
          </dl>
          <p className="finance-note">{t('Patrimonio con deudas: {monto}', { monto: saldos ? plata(patrimonio) : '—' })}</p>
          {extranjeras.length > 0 && <p className="finance-note">{t('Incluye {monedas}', { monedas: extranjeras.join(' · ') })}</p>}
          {horasGastadas > 0 && <p className="finance-note">{t('Tus gastos equivalen a {horas} horas de trabajo, según tu sueldo configurado.', { horas: horasGastadas })}</p>}
          {(ajustes?.racha ?? 0) > 0 && <p className="finance-note">{t(ajustes!.racha === 1 ? '1 día registrando' : '{dias} días registrando', { dias: ajustes!.racha })}</p>}

          {programados.length > 0 && <section className="inicio-detalle-bloque">
            <h3>{t('{cantidad} movimientos programados', { cantidad: programados.length })}</h3>
            <p className="finance-note">{t('Separados del resultado realizado de este mes.')}</p>
            <dl className="inicio-resumen">
              <div><dt>{t('Gastos futuros registrados')}</dt><dd>{plata(previsto.gastos)}</dd></div>
              <div><dt>{t('Ingresos futuros registrados')}</dt><dd>{plata(previsto.ingresos)}</dd></div>
            </dl>
            <button className="btn chico" onClick={() => irA('chronik')}>{t('Ver movimientos')}</button>
          </section>}

          <section className="inicio-detalle-bloque">
            <div className="card-cab"><h3>{t('Tus presupuestos')}</h3><button className="btn chico" onClick={() => irA('vorrat')}>{t(conPresupuesto.length ? 'Ver presupuestos' : 'Crear presupuesto')}</button></div>
            {conPresupuesto.length === 0 ? <p className="finance-note">{t('Definí un límite mensual para las categorías que querés cuidar.')}</p>
              : <div className="inicio-presupuestos">{conPresupuesto.map(({ cat, usado }) => <div className="mana" key={cat.id}>
                <div className="mana-top">
                  <span className="l"><Icono nombre={cat.icono} /><NombreCategoria categoria={cat} /></span>
                  <span className={`r ${usado > cat.limite ? 'neg' : ''}`}>{Math.round((usado / cat.limite) * 100)} %</span>
                </div>
                <BarraMana usado={usado} limite={cat.limite} />
              </div>)}</div>}
          </section>

          {esEsteMes && deHoy.length > 0 && <section className="inicio-detalle-bloque">
            <div className="card-cab"><h3>{t('Hoy conviene')}</h3><button className="btn chico" onClick={() => irA('segen')}>{t('Beneficios')}</button></div>
            <div className="botones">{deHoy.map(b => <span key={b.id} className="chip on">{b.porcentaje} % {b.tipo === 'descuento' ? t('descuento') : t('reintegro')} · {b.nombre}</span>)}</div>
          </section>}
          {esEsteMes && mostrarDetalles && <Evolucion />}
        </div>
      </details>
    </div>
  )
}

const PERIODOS = [
  { dias: 7, nombre: '1 sem' },
  { dias: 30, nombre: '1 mes' },
  { dias: 91, nombre: '3 meses' },
  { dias: 182, nombre: '6 meses' },
  { dias: 365, nombre: '1 año' },
]

/** La curva del saldo total, con el período a elección. */
function Evolucion() {
  const [dias, setDias] = useState(30)
  const serie = useEvolucion(dias)
  if (serie.length < 2) return null
  const valores = serie.map((p) => p.saldo)
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const alto = 150
  const ancho = 600
  const margen = 12
  const rango = max - min || 1
  const x = (i: number) => (i / (serie.length - 1)) * ancho
  const y = (v: number) => margen + (1 - (v - min) / rango) * (alto - margen * 2)
  const linea = serie.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.saldo).toFixed(1)}`).join(' ')
  const area = `${linea} L${ancho},${alto} L0,${alto} Z`
  const cambio = valores[valores.length - 1] - valores[0]
  return (
    <div className="card evolucion" style={{ marginBottom: 16 }}>
      <div className="card-cab">
        <div>
          <h3>{t('Evolución de tus cuentas')}</h3>
          <p className={`lb ${cambio >= 0 ? 'pos' : 'neg'}`}>
            {t('{cambio} en {periodo}', { cambio: `${cambio >= 0 ? '+' : '−'}${plata(Math.abs(cambio))}`, periodo: t(PERIODOS.find((p) => p.dias === dias)?.nombre ?? '') })}
          </p>
        </div>
        <div className="botones segmentos chicos">
          {PERIODOS.map((p) => (
            <button key={p.dias} className={`btn chico ${dias === p.dias ? 'on' : ''}`} aria-pressed={dias === p.dias} onClick={() => setDias(p.dias)}>{t(p.nombre)}</button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${ancho} ${alto}`} className="curva" preserveAspectRatio="none" role="img"
           aria-label={t('Saldo de {inicial} a {final}', { inicial: plata(valores[0]), final: plata(valores[valores.length - 1]) })}>
        <defs>
          <linearGradient id="relleno-saldo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--li)" stopOpacity=".35" />
            <stop offset="1" stopColor="var(--li)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#relleno-saldo)" />
        <path d={linea} fill="none" stroke="var(--li)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <div className="curva-ejes">
        <span>{fechaCorta(serie[0].fecha)} · {plataCorta(valores[0])}</span>
        <span>{t('Máximo {maximo} · mínimo {minimo}', { maximo: plataCorta(max), minimo: plataCorta(min) })}</span>
        <span>{t('hoy')} · {plataCorta(valores[valores.length - 1])}</span>
      </div>
    </div>
  )
}

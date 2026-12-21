import { etiquetaCategoria } from '../ui/nombresCategorias'
import { NombreCategoria } from '../ui/NombreCategoria'
import { SelectorLila } from '../ui/SelectorLila'
import { t as tr, diaSemana } from '../i18n'
import { useMemo, useState } from 'react'
import { db } from '../datos/db'
import { resumir, useBeneficios, useCategorias, useCuentas, useMovimientos } from '../datos/consultas'
import { diaDeSemana, usadoEnMes } from '../datos/beneficios'
import {
  aGuaranies, diasHasta, fechaCorta, hoy, interpretarMonto, mesActual, mesDe, plata,
} from '../datos/moneda'
import type { Beneficio, Movimiento } from '../datos/tipos'
import { elegirLinea, NOMBRES } from '../personajes/elenco'
import { avisar } from '../ui/avisos'
import { BarraMana, Charla, Modal, Tile, Vacio } from '../ui/piezas'

/** Los beneficios que valen hoy, sin mirar categoría ni comercio. */
export function beneficiosDeHoy(beneficios: Beneficio[]): Beneficio[] {
  const dia = hoy()
  return beneficios.filter((b) => b.activo && (!b.hasta || dia <= b.hasta) && (!b.dias.length || b.dias.includes(diaDeSemana(dia))))
}

export function Segen({ editar }: { editar: (m: Movimiento) => void }) {
  const beneficios = useBeneficios()
  const cuentas = useCuentas()
  const categorias = useCategorias()
  const movs = useMovimientos()
  const [editando, setEditando] = useState<Beneficio | 'nuevo' | null>(null)

  const mes = mesActual()
  const delMes = useMemo(() => movs.filter((m) => mesDe(m.fecha) === mes), [movs, mes])
  const ahorrado = resumir(delMes, categorias).ahorrado
  const pendientes = movs
    .filter((m) => m.reintegro?.estado === 'pendiente')
    .sort((a, b) => a.reintegro!.esperado.localeCompare(b.reintegro!.esperado))
  const porCobrar = pendientes.reduce((s, m) => s + aGuaranies(m.reintegro!.monto, m.moneda, m.cotizacion), 0)
  const atrasados = pendientes.some((m) => m.reintegro!.esperado < hoy())
  const deHoy = beneficiosDeHoy(beneficios)
  const charla = useMemo(() => elegirLinea(atrasados ? 'reintegroAtrasado' : 'bendiciones'), [atrasados])
  const nombreCuenta = (id?: number) => (id ? cuentas.find((c) => c.id === id)?.nombre ?? '?' : 'Cualquier medio de pago')
  const nombreCats = (ids: number[]) => ids.map((id) => { const c = categorias.find((c) => c.id === id); return c ? etiquetaCategoria(c) : undefined }).filter(Boolean).join(', ')

  async function marcar(m: Movimiento, estado: 'recibido' | 'perdido') {
    await db.movimientos.update(m.id!, {
      reintegro: { ...m.reintegro!, estado, fechaRecibido: estado === 'recibido' ? hoy() : undefined },
    })
    avisar(estado === 'recibido' ? tr("Llegó: {p0} de vuelta.", { p0: plata(m.reintegro!.monto, m.moneda) }) : tr("Anotado como perdido."), {
      nombre: 'Deshacer', hacer: () => { db.movimientos.update(m.id!, { reintegro: m.reintegro }) },
    })
  }

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Beneficios')}</h1>
        <button className="btn fuerte" onClick={() => setEditando('nuevo')}>{tr("Nuevo beneficio")}</button>
      </div>

      <div className="tiles" style={{ marginBottom: 16 }}>
        <Tile etiqueta={tr("Ahorrado este mes")} tono="up" valor={plata(ahorrado).replace('Gs. ', '')}
              sub={tr("descuentos y reintegros cobrados")} />
        <Tile etiqueta={tr("Por cobrar")} tono="key" valor={plata(porCobrar).replace('Gs. ', '')}
              sub={tr("{n} reintegros en camino", { n: pendientes.length })} />
        <Tile etiqueta={tr("Beneficios")} valor={String(beneficios.filter((b) => b.activo).length)} sub={tr("activos")} />
      </div>

      <div style={{ marginBottom: 16 }}>
        <Charla quien={charla.quien} cara={charla.cara} nombre={NOMBRES[charla.quien]} rol={tr("las bendiciones")}>
          “{charla.linea}”
        </Charla>
      </div>

      <div className="grid g2" style={{ marginBottom: 16 }}>
        <div className="card">
          <h3 style={{ marginBottom: 4 }}>{tr("Hoy,")}{" "}{diaSemana(diaDeSemana(hoy()))}</h3>
          <p className="lb" style={{ marginBottom: 10 }}>{tr("Lo que conviene usar hoy.")}</p>
          {deHoy.length === 0 ? (
            <p className="lb">{tr("Ningún beneficio para hoy. Pagá con lo que quieras.")}</p>
          ) : (
            <div className="rows">
              {deHoy.map((b) => {
                const usado = usadoEnMes(b, movs, mes)
                return (
                  <div className="row" key={b.id}>
                    <span className="ico porcentaje">{b.porcentaje}%</span>
                    <span className="nm">
                      <b>{b.nombre}</b>
                      <span>
                        {nombreCuenta(b.cuentaId)}
                        {b.categoriaIds.length ? ` · ${nombreCats(b.categoriaIds)}` : ''}
                        {b.lugares.length ? tr(" · en {p0}", { p0: b.lugares.join(', ') }) : ''}
                      </span>
                    </span>
                    {b.tope > 0 && (
                      <span className="amt">{plata(Math.max(0, b.tope - usado)).replace('Gs. ', '')}<em>{tr("de tope libre")}</em></span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 4 }}>{tr("Reintegros en camino")}</h3>
          <p className="lb" style={{ marginBottom: 10 }}>{tr("Cuando te llegue, tocá \"Llegó\" y se suma a la cuenta.")}</p>
          {pendientes.length === 0 ? (
            <p className="lb">{tr("Nada pendiente.")}</p>
          ) : (
            <div className="rows">
              {pendientes.map((m) => {
                const dias = diasHasta(m.reintegro!.esperado)
                return (
                  <div className="row" key={m.id}>
                    <span className="nm tocable" onClick={() => editar(m)} role="button" tabIndex={0}
                          onKeyDown={(e) => { if (e.key === 'Enter') editar(m) }}>
                      <b>{m.lugar || m.nota || tr("Compra")}</b>
                      <span className={dias < 0 ? 'neg' : ''}>{tr("compra del")}{" "}{fechaCorta(m.fecha)} · {dias < 0 ? tr("atrasado {p0} días", { p0: -dias }) : dias === 0 ? tr("llega hoy") : tr("llega ~{p0}", { p0: fechaCorta(m.reintegro!.esperado) })}
                      </span>
                    </span>
                    <span className="amt pos">+{plata(m.reintegro!.monto, m.moneda).replace('Gs. ', '')}</span>
                    <span className="botones" style={{ flexWrap: 'nowrap' }}>
                      <button className="btn chico" onClick={() => marcar(m, 'recibido')}>{tr("Llegó")}</button>
                      <button className="btn chico" onClick={() => marcar(m, 'perdido')} title={tr("No llegó")}>✕</button>
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <h3 className="seccion">{tr("Tus beneficios")}</h3>
      {beneficios.length === 0 ? (
        <div className="card">
          <Vacio quien="heiter" cara="smug" titulo={tr("Ningún beneficio anotado")}
                 texto={tr("Cargá las promos de tus tarjetas: el día, el porcentaje y el tope. Al anotar una compra, Skyward te avisa cuánto te corresponde.")} />
        </div>
      ) : (
        <div className="grid g2">
          {beneficios.map((b) => {
            const usado = usadoEnMes(b, movs, mes)
            return (
              <div className={`card ${b.activo && (!b.hasta || b.hasta >= hoy()) ? '' : 'apagada'}`} key={b.id}>
                <div className="mana">
                  <div className="mana-top">
                    <span className="l">{b.nombre}</span>
                    <span className={`pill ${b.tipo === 'descuento' ? 'ok' : 'li'}`}>
                      {b.porcentaje} % {b.tipo === 'descuento' ? tr("descuento") : tr("reintegro")}
                    </span>
                  </div>
                  <p className="lb">
                    {nombreCuenta(b.cuentaId)} · {(!b.dias.length || b.dias.length === 7 ? tr('todos los días') : [...b.dias].sort((a, z) => ((a + 6) % 7) - ((z + 6) % 7)).map((d) => diaSemana(d)).join(', '))}
                    {b.categoriaIds.length ? ` · ${nombreCats(b.categoriaIds)}` : ''}
                    {b.lugares.length ? tr(" · en {p0}", { p0: b.lugares.join(', ') }) : ''}
                    {b.tipo === 'reintegro' && b.diasAcreditacion ? tr(" · llega en ~{p0} días", { p0: b.diasAcreditacion }) : ''}
                    {b.hasta ? tr(" · hasta el {p0}", { p0: fechaCorta(b.hasta) }) : ''}
                  </p>
                  {b.tope > 0 && (
                    <>
                      <BarraMana usado={usado} limite={b.tope} />
                      <p className="lb">{tr("Usaste")}{" "}{plata(usado)}{" "}{tr("de")}{" "}{plata(b.tope)}{" "}{tr("este mes")}</p>
                    </>
                  )}
                  <div className="botones">
                    <button className="btn chico" onClick={() => setEditando(b)}>{tr("Editar")}</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editando && (
        <EditorBeneficio beneficio={editando === 'nuevo' ? undefined : editando} alCerrar={() => setEditando(null)} />
      )}
    </>
  )
}

function EditorBeneficio({ beneficio, alCerrar }: { beneficio?: Beneficio; alCerrar: () => void }) {
  const cuentas = useCuentas()
  const categorias = useCategorias()
  const [nombre, setNombre] = useState(beneficio?.nombre ?? '')
  const [tipo, setTipo] = useState<Beneficio['tipo']>(beneficio?.tipo ?? 'reintegro')
  const [porcentaje, setPorcentaje] = useState(String(beneficio?.porcentaje ?? ''))
  const [cuentaId, setCuentaId] = useState(beneficio?.cuentaId ?? 0)
  const [dias, setDias] = useState<number[]>(beneficio?.dias ?? [])
  const [cats, setCats] = useState<number[]>(beneficio?.categoriaIds ?? [])
  const [lugares, setLugares] = useState((beneficio?.lugares ?? []).join(', '))
  const [tope, setTope] = useState(beneficio?.tope ? String(beneficio.tope) : '')
  const [acreditacion, setAcreditacion] = useState(String(beneficio?.diasAcreditacion ?? 30))
  const [hasta, setHasta] = useState(beneficio?.hasta ?? '')
  const [activo, setActivo] = useState(beneficio?.activo ?? true)
  const pct = interpretarMonto(porcentaje)
  const listo = !!nombre.trim() && !!pct && pct <= 100
  const madres = categorias.filter((c) => c.tipo === 'gasto' && !c.padreId && !c.archivada)
  const alternar = (lista: number[], v: number) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v])

  async function guardar() {
    if (!listo) return
    const datos: Beneficio = {
      nombre: nombre.trim(), tipo, porcentaje: pct!, cuentaId: cuentaId || undefined, dias, categoriaIds: cats,
      lugares: lugares.split(',').map((l) => l.trim()).filter(Boolean),
      tope: Math.round(interpretarMonto(tope) ?? 0),
      diasAcreditacion: tipo === 'reintegro' ? Number(acreditacion) || 30 : undefined,
      hasta: hasta || undefined, activo, nota: beneficio?.nota,
    }
    if (beneficio?.id) await db.beneficios.put({ ...datos, id: beneficio.id })
    else await db.beneficios.add(datos)
    avisar(beneficio ? tr("Beneficio guardado.") : tr("Beneficio anotado. Te lo voy a sugerir cuando cargues una compra que califique."))
    alCerrar()
  }

  async function borrar() {
    if (!beneficio?.id || !confirm(tr("¿Borrar \"{p0}\"? Los descuentos ya anotados quedan.", { p0: beneficio.nombre }))) return
    await db.beneficios.delete(beneficio.id)
    avisar(tr("Beneficio borrado."))
    alCerrar()
  }

  return (
    <Modal titulo={beneficio ? tr("Editar beneficio") : tr("Nuevo beneficio")} alCerrar={alCerrar}>
      <label className="campo">
        <span className="lb">{tr("Nombre")}</span>
        <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)}
               placeholder={tr("Jueves de súper con Ueno")} autoFocus={!beneficio} />
      </label>
      <div className="botones segmentos">
        <button className={`btn ${tipo === 'reintegro' ? 'on' : ''}`} onClick={() => setTipo('reintegro')}>{tr("Reintegro después")}</button>
        <button className={`btn ${tipo === 'descuento' ? 'on' : ''}`} onClick={() => setTipo('descuento')}>{tr("Descuento en caja")}</button>
      </div>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Porcentaje")}</span>
          <input type="text" value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} inputMode="decimal" placeholder="20" />
        </label>
        <label className="campo">
          <span className="lb">{tr("Tope por mes (Gs.)")}</span>
          <input type="text" value={tope} onChange={(e) => setTope(e.target.value)} inputMode="numeric" placeholder={tr("sin tope")} />
        </label>
      </div>
      <label className="campo">
        <span className="lb">{tr("Con qué tarjeta o cuenta")}</span>
        <SelectorLila value={cuentaId} onValueChange={(e) => setCuentaId(Number(e))}>
          <option value={0}>{tr("Cualquiera")}</option>
          {cuentas.filter((c) => !c.archivada || c.id === cuentaId).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </SelectorLila>
      </label>
      <div className="campo">
        <span className="lb">{tr("Qué días (ninguno marcado = todos)")}</span>
        <div className="botones">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <button key={d} className={`chip ${dias.includes(d) ? 'on' : ''}`} onClick={() => setDias(alternar(dias, d))}>
              {diaSemana(d, true)}
            </button>
          ))}
        </div>
      </div>
      <div className="campo">
        <span className="lb">{tr("En qué categorías (ninguna = todas)")}</span>
        <div className="botones">
          {madres.map((c) => (
            <button key={c.id} className={`chip ${cats.includes(c.id!) ? 'on' : ''}`} onClick={() => setCats(alternar(cats, c.id!))}>
              <NombreCategoria categoria={c} />
            </button>
          ))}
        </div>
      </div>
      <label className="campo">
        <span className="lb">{tr("En qué comercios (separados por coma; vacío = todos)")}</span>
        <input type="text" value={lugares} onChange={(e) => setLugares(e.target.value)} placeholder={"Stock, Superseis, Petrobras"} />
      </label>
      <div className="grid dos">
        {tipo === 'reintegro' && (
          <label className="campo">
            <span className="lb">{tr("Llega en (días)")}</span>
            <input type="number" min={1} max={120} value={acreditacion} onChange={(e) => setAcreditacion(e.target.value)} />
          </label>
        )}
        <label className="campo">
          <span className="lb">{tr("Vale hasta (opcional)")}</span>
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />{tr("Activo")}</label>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Guardar")}</button>
      {beneficio && <button className="btn ancho peligro" onClick={borrar}>{tr("Borrar beneficio")}</button>}
    </Modal>
  )
}

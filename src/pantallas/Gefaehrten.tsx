import { etiquetaCategoria } from '../ui/nombresCategorias'
import { SelectorLila } from '../ui/SelectorLila'
import { t as tr, obtenerLocale } from '../i18n'
import { useEffect, useMemo, useState } from 'react'
import { db } from '../datos/db'
import {
  useAjustes, useCategorias, useCuentas, useGrupos, useMonedas, usePersonas, useTasas,
} from '../datos/consultas'
import { guardarArchivo } from '../datos/descargar'
import {
  borrarGastoGrupo, borrarGrupo, guardarGastoGrupo, guardarGrupoSeguro, guardarPagoGrupo, personaPorNombre, repartir, simplificar,
  type Resumen,
} from '../datos/grupos'
import {
  aUnidad, BASE, deUnidad, fechaCorta, fechaLarga, hoy, infoMoneda, interpretarMonto, plata,
} from '../datos/moneda'
import { YO, type GastoGrupo, type Grupo, type ModoDivision } from '../datos/tipos'
import { fechaFinancieraValida, importeEnUnidades } from '../datos/validacionesFinancieras'
import { elegirLinea, NOMBRES } from '../personajes/elenco'
import { avisar } from '../ui/avisos'
import { Charla, ElegirIcono, Icono, Modal, SelectorMoneda, Tile, urlChibi, Vacio } from '../ui/piezas'

type GrupoCompleto = ReturnType<typeof useGrupos>[number]

/** Nombre para mostrar: "Vos" en la app; en lo que se manda, tu nombre. */
function useNombres(paraCompartir = false) {
  const personas = usePersonas()
  const ajustes = useAjustes()
  return (id: number) => (id === YO
    ? (paraCompartir ? ajustes?.miNombre || tr('Yo') : tr('Vos'))
    : personas.find((p) => p.id === id)?.nombre ?? '?')
}

export function Gefaehrten() {
  const grupos = useGrupos()
  const [abierto, setAbierto] = useState<number | null>(null)
  const [editandoGrupo, setEditandoGrupo] = useState<Grupo | 'nuevo' | null>(null)
  const charla = useMemo(() => elegirLinea('grupo'), [])
  const grupo = grupos.find((g) => g.id === abierto)

  if (grupo) return <DetalleGrupo g={grupo} volver={() => setAbierto(null)} />

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Compartidos')}</h1>
        <button className="btn fuerte" onClick={() => setEditandoGrupo('nuevo')}>{tr("Nuevo grupo")}</button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Charla quien={charla.quien} cara={charla.cara} nombre={NOMBRES[charla.quien]} rol={tr("los gastos compartidos")}>
          “{charla.linea}”
        </Charla>
      </div>

      {grupos.length === 0 ? (
        <div className="card">
          <Vacio quien="himmel" cara="happy" titulo={tr("Ningún grupo todavía")}
                 texto={tr("Armá un grupo para un viaje, la casa o la cena del viernes. Anotás quién pagó y Skyward calcula quién le debe a quién.")} />
        </div>
      ) : (
        <div className="grid g2">
          {grupos.map((g) => (
            <button key={g.id} className={`card tarjeta-grupo ${g.archivado ? 'apagada' : ''}`} onClick={() => setAbierto(g.id!)}>
              <span className="mana-top">
                <span className="l"><Icono nombre={g.icono} tam={20} /> {g.nombre}</span>
                <span className="lb">{g.miembros.length}{" "}{tr("personas")}</span>
              </span>
              <span className="lb">{g.gastos.length}{" "}{tr("gastos ·")}{" "}{plata(g.total, g.moneda)}{" "}{tr("en total")}</span>
              <span className={`pill ${g.mio > 0 ? 'ok' : g.mio < 0 ? 'er' : 'li'}`}>
                {g.mio > 0 ? tr("Te deben {p0}", { p0: plata(g.mio, g.moneda) }) : g.mio < 0 ? tr("Debés {p0}", { p0: plata(-g.mio, g.moneda) }) : tr("Estás a mano")}
              </span>
            </button>
          ))}
        </div>
      )}

      {editandoGrupo && (
        <EditorGrupo grupo={editandoGrupo === 'nuevo' ? undefined : editandoGrupo}
                     alCerrar={(id) => { setEditandoGrupo(null); if (id) setAbierto(id) }} />
      )}
    </>
  )
}

function DetalleGrupo({ g, volver }: { g: GrupoCompleto; volver: () => void }) {
  const nombre = useNombres()
  const cuentas = useCuentas()
  const [gasto, setGasto] = useState<GastoGrupo | 'nuevo' | null>(null)
  const [pago, setPago] = useState<{ deId: number; aId: number; monto: number } | 'nuevo' | null>(null)
  const [editando, setEditando] = useState(false)
  const [compartiendo, setCompartiendo] = useState(false)
  const deudas = simplificar(g.neto)
  const miParte = g.gastos.reduce((s, x) => s + (x.partes.find((p) => p.personaId === YO)?.monto ?? 0), 0)

  return (
    <>
      <div className="hoja-cab">
        <div>
          <button className="btn chico" onClick={volver} style={{ marginBottom: 8 }}>{tr("‹ Grupos")}</button>
          <p className="lb">{g.miembros.map(nombre).join(', ')}</p>
          <h1 className="titulo-icono"><Icono nombre={g.icono} tam={26} /> {g.nombre}</h1>
        </div>
        <div className="botones">
          <button className="btn" onClick={() => setEditando(true)}>{tr("Editar")}</button>
          <button className="btn" onClick={() => setCompartiendo(true)} disabled={g.gastos.length === 0}>{tr("Compartir resumen")}</button>
          <button className="btn fuerte" onClick={() => setGasto('nuevo')}>{tr("Agregar gasto")}</button>
        </div>
      </div>

      <div className="tiles" style={{ marginBottom: 16 }}>
        <Tile etiqueta={tr("Gastos del grupo")} valor={plata(g.total, g.moneda).replace('Gs. ', '')} sub={tr("{p0} gastos", { p0: g.gastos.length })} />
        <Tile etiqueta={tr("Tu parte")} tono="down" valor={plata(miParte, g.moneda).replace('Gs. ', '')} sub={tr("lo que te tocó a vos")} />
        <Tile etiqueta={g.mio >= 0 ? tr("Te deben") : tr("Debés")} tono={g.mio > 0 ? 'up' : g.mio < 0 ? 'down' : 'key'}
              valor={plata(Math.abs(g.mio), g.moneda).replace('Gs. ', '')} sub={g.mio === 0 ? tr("estás a mano") : undefined} />
      </div>

      <div className="grid g2" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-cab">
            <h3>{tr("Para quedar a mano")}</h3>
            <button className="btn chico" onClick={() => setPago('nuevo')}>{tr("Anotar un pago")}</button>
          </div>
          {deudas.length === 0 ? (
            <p className="lb">{tr("Nadie le debe a nadie.")}</p>
          ) : (
            <div className="rows">
              {deudas.map((d) => (
                <div className="row" key={`${d.deId}-${d.aId}`}>
                  <span className="nm">
                    <b>{nombre(d.deId)} → {nombre(d.aId)}</b>
                    <span>{d.deId === YO ? tr("le tenés que pasar") : d.aId === YO ? tr("te tiene que pasar") : tr("entre ellos")}</span>
                  </span>
                  <span className={`amt ${d.aId === YO ? 'pos' : d.deId === YO ? 'neg' : ''}`}>{plata(d.monto, g.moneda).replace('Gs. ', '')}</span>
                  <button className="btn chico" onClick={() => setPago(d)}>{tr("Saldar")}</button>
                </div>
              ))}
            </div>
          )}
          {g.pagos.length > 0 && (
            <>
              <p className="lb" style={{ marginTop: 12 }}>{tr("Pagos ya hechos")}</p>
              <div className="rows">
                {g.pagos.map((p) => (
                  <div className="row" key={p.id}>
                    <span className="nm">
                      <b>{nombre(p.deId)}{" "}{tr("le pasó a")}{" "}{nombre(p.aId)}</b>
                      <span>{fechaCorta(p.fecha)}{p.cuentaId ? ` · ${cuentas.find((c) => c.id === p.cuentaId)?.nombre ?? ''}` : ''}</span>
                    </span>
                    <span className="amt">{plata(p.monto, g.moneda).replace('Gs. ', '')}</span>
                    <button className="quitar" aria-label={tr("Borrar pago")}
                            onClick={async () => { await db.pagosGrupo.delete(p.id!); avisar(tr("Pago borrado.")) }}>×</button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 10 }}>{tr("Cuánto puso cada uno")}</h3>
          <div className="rows">
            {g.miembros.map((id) => {
              const puso = g.gastos.filter((x) => x.pagoId === id).reduce((s, x) => s + x.monto, 0)
              const leToca = g.gastos.reduce((s, x) => s + (x.partes.find((p) => p.personaId === id)?.monto ?? 0), 0)
              const neto = g.neto.get(id) ?? 0
              return (
                <div className="row" key={id}>
                  <span className="nm">
                    <b>{nombre(id)}</b>
                    <span>{tr("puso")}{" "}{plata(puso, g.moneda)}{" "}{tr("· le tocó")}{" "}{plata(leToca, g.moneda)}</span>
                  </span>
                  <span className={`amt ${neto > 0 ? 'pos' : neto < 0 ? 'neg' : ''}`}>
                    {neto > 0 ? '+' : neto < 0 ? '−' : ''}{plata(Math.abs(neto), g.moneda).replace('Gs. ', '')}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>{tr("Gastos")}</h3>
        {g.gastos.length === 0 ? (
          <p className="lb">{tr("Todavía no hay gastos. Tocá \"Agregar gasto\".")}</p>
        ) : (
          <div className="rows">
            {g.gastos.map((x) => {
              const mia = x.partes.find((p) => p.personaId === YO)?.monto ?? 0
              return (
                <div className="row tocable" key={x.id} onClick={() => setGasto(x)} role="button" tabIndex={0}
                     onKeyDown={(e) => { if (e.key === 'Enter') setGasto(x) }}>
                  <span className="ico fecha-ico"><b>{Number(x.fecha.slice(8, 10))}</b></span>
                  <span className="nm">
                    <b>{x.descripcion}</b>
                    <span>{tr("pagó")}{" "}{nombre(x.pagoId)}{" "}{tr("· entre")}{" "}{x.partes.length}{mia ? tr(" · tu parte {p0}", { p0: plata(mia, g.moneda) }) : ''}</span>
                  </span>
                  <span className="amt">{plata(x.monto, g.moneda).replace('Gs. ', '')}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {gasto && <EditorGastoGrupo grupoId={g.id!} gasto={gasto === 'nuevo' ? undefined : gasto} alCerrar={() => setGasto(null)} />}
      {pago && <Saldar g={g} sugerido={pago === 'nuevo' ? undefined : pago} alCerrar={() => setPago(null)} />}
      {editando && <EditorGrupo grupo={g} alCerrar={(id) => { setEditando(false); if (id === -1) volver() }} />}
      {compartiendo && <Compartir g={g} alCerrar={() => setCompartiendo(false)} />}
    </>
  )
}

function EditorGrupo({ grupo, alCerrar }: { grupo?: GrupoCompleto | Grupo; alCerrar: (id?: number) => void }) {
  const personas = usePersonas()
  const monedas = useMonedas()
  const [nombreGrupo, setNombreGrupo] = useState(grupo?.nombre ?? '')
  const [moneda, setMoneda] = useState(grupo?.moneda ?? BASE)
  const [icono, setIcono] = useState(grupo?.icono ?? 'flower')
  const [miembros, setMiembros] = useState<number[]>(grupo?.miembros ?? [YO])
  const [nuevo, setNuevo] = useState('')
  const gastos = (grupo as GrupoCompleto | undefined)?.gastos ?? []
  const pagos = (grupo as GrupoCompleto | undefined)?.pagos ?? []
  const conHistoria = gastos.length > 0 || pagos.length > 0
  const usados = new Set([...gastos.flatMap(x => [x.pagoId, ...x.partes.map(p => p.personaId)]), ...pagos.flatMap(p => [p.deId, p.aId])])
  const nombreDe = (id: number) => (id === YO ? tr('Vos') : personas.find((p) => p.id === id)?.nombre ?? '?')
  const sugeridas = personas.filter((p) => !miembros.includes(p.id!) && p.nombre.toLowerCase().includes(nuevo.toLowerCase())).slice(0, 8)

  async function agregar(nombre: string) {
    if (!nombre.trim()) return
    const id = await personaPorNombre(nombre)
    if (!miembros.includes(id)) setMiembros([...miembros, id])
    setNuevo('')
  }

  async function guardar() {
    if (!nombreGrupo.trim() || miembros.length < 2) return
    try {
      const id = await guardarGrupoSeguro({ id: grupo?.id, nombre: nombreGrupo.trim(), moneda, icono, miembros,
        archivado: grupo?.archivado ?? false, creado: grupo?.creado ?? Date.now() })
      avisar(grupo?.id ? tr('Grupo guardado.') : tr('Grupo creado. Ahora cargá el primer gasto.'))
      alCerrar(id)
    } catch (e) { avisar(e instanceof Error ? e.message : tr('Revisá los importes, las fechas y las cuentas.')) }
  }

  return (
    <Modal titulo={grupo ? tr("Editar grupo") : tr("Nuevo grupo")} alCerrar={() => alCerrar()}>
      <label className="campo">
        <span className="lb">{tr("Nombre")}</span>
        <input type="text" value={nombreGrupo} onChange={(e) => setNombreGrupo(e.target.value)}
               placeholder={tr("Viaje a San Ber, la casa, asado del viernes")} autoFocus={!grupo} />
      </label>
      <div className="campo">
        <span className="lb">{tr("Quiénes están")}</span>
        <div className="botones">
          {miembros.map((id) => (
            <button key={id} className="chip on" disabled={id === YO || usados.has(id)}
                    title={usados.has(id) ? tr("Tiene gastos en el grupo") : undefined}
                    onClick={() => setMiembros(miembros.filter((x) => x !== id))}>
              {nombreDe(id)}{id !== YO && !usados.has(id) ? ' ×' : ''}
            </button>
          ))}
        </div>
        <div className="filtros-fila">
          <input type="text" value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder={tr("Nombre de alguien")}
                 onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(nuevo) } }} />
          <button className="btn chico" onClick={() => agregar(nuevo)} disabled={!nuevo.trim()}>{tr("Sumar")}</button>
        </div>
        {sugeridas.length > 0 && (
          <div className="botones">
            {sugeridas.map((p) => (
              <button key={p.id} className="chip" onClick={() => setMiembros([...miembros, p.id!])}>+ {p.nombre}</button>
            ))}
          </div>
        )}
      </div>
      <label className="campo">
        <span className="lb">{tr("Moneda del grupo")}</span>
        {conHistoria ? <><b>{infoMoneda(moneda).nombre}</b><span className="lb">{tr('No se puede cambiar la moneda de un grupo con movimientos.')}</span></>
          : <SelectorMoneda valor={moneda} cambiar={setMoneda} monedas={monedas} />}
      </label>
      <div className="campo">
        <span className="lb">{tr("Ícono")}</span>
        <ElegirIcono valor={icono} cambiar={setIcono} />
      </div>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!nombreGrupo.trim() || miembros.length < 2}>
        {miembros.length < 2 ? tr("Sumá al menos a una persona") : tr("Guardar")}
      </button>
      {grupo?.id && (
        <div className="botones">
          <button className="btn" style={{ flex: 1 }} onClick={async () => {
            await db.grupos.update(grupo.id!, { archivado: !grupo.archivado })
            avisar(grupo.archivado ? tr("Grupo de vuelta.") : tr("Grupo archivado."))
            alCerrar(grupo.id)
          }}>{grupo.archivado ? tr("Desarchivar") : tr("Archivar")}</button>
          <button className="btn peligro" style={{ flex: 1 }} onClick={async () => {
            if (!confirm(tr("¿Borrar \"{p0}\" con todos sus gastos? Tus movimientos de este grupo también se borran.", { p0: grupo.nombre }))) return
            await borrarGrupo(grupo.id!)
            avisar(tr("Grupo borrado."))
            alCerrar(-1)
          }}>{tr("Borrar")}</button>
        </div>
      )}
    </Modal>
  )
}

const MODOS: { id: ModoDivision; nombre: string }[] = [
  { id: 'iguales', nombre: 'Iguales' },
  { id: 'montos', nombre: 'Montos' },
  { id: 'porcentajes', nombre: '%' },
  { id: 'partes', nombre: 'Partes' },
]

/** Cargar o editar un gasto del grupo. También se abre desde la crónica. */
export function EditorGastoGrupo({ grupoId, gasto, alCerrar }: { grupoId: number; gasto?: GastoGrupo; alCerrar: () => void }) {
  const grupos = useGrupos()
  const cuentas = useCuentas()
  const categorias = useCategorias()
  const tasas = useTasas()
  const nombre = useNombres()
  const g = grupos.find((x) => x.id === grupoId)
  const moneda = g?.moneda ?? BASE
  const movimiento = useMemo(() => gasto?.movimientoId, [gasto])

  const [descripcion, setDescripcion] = useState(gasto?.descripcion ?? '')
  const [texto, setTexto] = useState(gasto ? deUnidad(gasto.monto, moneda) : '')
  const [fecha, setFecha] = useState(gasto?.fecha ?? hoy())
  const [pagoId, setPagoId] = useState(gasto?.pagoId ?? YO)
  const [modo, setModo] = useState<ModoDivision>(gasto?.modo ?? 'iguales')
  const [entre, setEntre] = useState<number[]>(gasto?.partes.map((p) => p.personaId) ?? [])
  const [valores, setValores] = useState<Record<number, string>>(() => Object.fromEntries(
    (gasto?.partes ?? []).map((p) => [p.personaId, p.valor !== undefined ? String(gasto!.modo === 'montos' ? deUnidad(p.valor, moneda) : p.valor) : '']),
  ))
  const [categoriaId, setCategoriaId] = useState(gasto?.categoriaId ?? 0)
  const [cuentaId, setCuentaId] = useState(0)

  useEffect(() => { if (g && !gasto && entre.length === 0) setEntre(g.miembros) }, [g?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // al editar, la cuenta es la del movimiento que ya existe
  useEffect(() => {
    if (!movimiento) return
    db.movimientos.get(movimiento).then((m) => { if (m?.cuentaId) setCuentaId(m.cuentaId) })
  }, [movimiento])

  const monto = interpretarMonto(texto)
  const total = monto ? aUnidad(monto, moneda) : 0
  const lista = entre.map((personaId) => {
    const v = interpretarMonto(valores[personaId] ?? '') ?? 0
    return { personaId, valor: modo === 'montos' ? aUnidad(v, moneda) : v }
  })
  const partes = repartir(total, modo, lista)
  const suma = partes.reduce((s, p) => s + p.monto, 0)
  const sumaPct = lista.reduce((s, p) => s + p.valor, 0)
  const cuadra = modo === 'montos' ? suma === total : modo === 'porcentajes' ? Math.abs(sumaPct - 100) < 0.01 : suma === total
  const participo = entre.includes(YO) || pagoId === YO
  const cuenta = cuentas.find((c) => c.id === cuentaId) ?? cuentas.find((c) => !c.archivada && c.moneda === moneda) ?? cuentas.find((c) => !c.archivada)
  const madres = categorias.filter((c) => c.tipo === 'gasto' && !c.padreId && !c.archivada)
  const listo = !!g && total > 0 && entre.length > 0 && cuadra && !!descripcion.trim() && (!participo || !!categoriaId)
    && (pagoId !== YO || !!cuenta)

  async function guardar() {
    if (!listo || !g) return
    try {
      await guardarGastoGrupo({
        id: gasto?.id, grupoId: g.id!, descripcion: descripcion.trim(), fecha, monto: total, pagoId, modo, partes,
        categoriaId: categoriaId || undefined, movimientoId: gasto?.movimientoId,
      }, { cuentaId: pagoId === YO ? cuenta?.id : undefined, tasas })
      avisar(gasto ? tr("Gasto guardado.") : tr("Gasto anotado en {p0}.", { p0: g.nombre }))
      alCerrar()
    } catch (e) {
      avisar(e instanceof Error ? e.message : tr("No se pudo guardar."))
    }
  }

  async function borrar() {
    if (!gasto?.id || !confirm(tr("¿Borrar \"{p0}\"?", { p0: gasto.descripcion }))) return
    await borrarGastoGrupo(gasto.id)
    avisar(tr("Gasto borrado."))
    alCerrar()
  }

  if (!g) return null
  const simbolo = infoMoneda(moneda).simbolo

  return (
    <Modal titulo={gasto ? tr("Editar gasto del grupo") : tr("Gasto en {p0}", { p0: g.nombre })} alCerrar={alCerrar}>
      <input type="text" className="monto-grande" value={texto} onChange={(e) => setTexto(e.target.value)}
             placeholder="0" inputMode="decimal" autoFocus={!gasto} aria-label={tr("Monto total")} />
      <p className="lb" style={{ textAlign: 'center' }}>{total > 0 ? <b className="num">{plata(total, moneda)}</b> : tr("Total en {p0}", { p0: infoMoneda(moneda).nombre.toLowerCase() })}</p>
      <label className="campo">
        <span className="lb">{tr("¿Qué fue?")}</span>
        <input type="text" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder={tr("Súper, nafta, la casa")} />
      </label>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Pagó")}</span>
          <SelectorLila value={pagoId} onValueChange={(e) => setPagoId(Number(e))}>
            {g.miembros.map((id) => <option key={id} value={id}>{nombre(id)}</option>)}
          </SelectorLila>
        </label>
        <label className="campo">
          <span className="lb">{tr("Fecha")}</span>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
      </div>

      <div className="campo">
        <span className="lb">{tr("¿Entre quiénes?")}</span>
        <div className="botones">
          {g.miembros.map((id) => (
            <button key={id} className={`chip ${entre.includes(id) ? 'on' : ''}`}
                    onClick={() => setEntre(entre.includes(id) ? entre.filter((x) => x !== id) : [...entre, id])}>
              {nombre(id)}
            </button>
          ))}
        </div>
        <div className="botones segmentos chicos">
          {MODOS.map((m) => (
            <button key={m.id} className={`btn chico ${modo === m.id ? 'on' : ''}`} onClick={() => setModo(m.id)}>{tr(m.nombre)}</button>
          ))}
        </div>
        <div className="rows">
          {entre.map((id) => {
            const parte = partes.find((p) => p.personaId === id)?.monto ?? 0
            return (
              <div className="row" key={id}>
                <span className="nm"><b>{nombre(id)}</b></span>
                {modo !== 'iguales' && (
                  <input type="text" className="valor-parte" inputMode="decimal"
                         value={valores[id] ?? ''} onChange={(e) => setValores({ ...valores, [id]: e.target.value })}
                         placeholder={modo === 'montos' ? simbolo : modo === 'porcentajes' ? '%' : '1'}
                         aria-label={tr("Parte de {p0}", { p0: nombre(id) })} />
                )}
                <span className="amt">{plata(parte, moneda).replace('Gs. ', '')}</span>
              </div>
            )
          })}
        </div>
        {!cuadra && total > 0 && (
          <p className="lb neg">
            {modo === 'porcentajes'
              ? tr("Los porcentajes suman {p0} %; tienen que sumar 100 %.", { p0: sumaPct.toLocaleString(obtenerLocale()) })
              : tr("Las partes suman {p0}; faltan {p1}.", { p0: plata(suma, moneda), p1: plata(total - suma, moneda) })}
          </p>
        )}
      </div>

      {participo && (
        <div className="grid dos">
          <label className="campo">
            <span className="lb">{tr("Categoría de tu parte")}</span>
            <SelectorLila value={categoriaId} onValueChange={(e) => setCategoriaId(Number(e))}>
              <option value={0}>{tr("Elegí una")}</option>
              {madres.map((m) => (
                <optgroup key={m.id} label={etiquetaCategoria(m)}>
                  <option value={m.id}>{etiquetaCategoria(m)}</option>
                  {categorias.filter((h) => h.padreId === m.id && !h.archivada).map((h) => (
                    <option key={h.id} value={h.id}>{etiquetaCategoria(m)} › {etiquetaCategoria(h)}</option>
                  ))}
                </optgroup>
              ))}
            </SelectorLila>
          </label>
          {pagoId === YO && (
            <label className="campo">
              <span className="lb">{tr("¿Con qué pagaste?")}</span>
              <SelectorLila value={cuenta?.id ?? ''} onValueChange={(e) => setCuentaId(Number(e))}>
                {cuentas.filter((c) => !c.archivada || c.id === cuentaId).map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}{c.moneda !== BASE ? ` (${c.moneda})` : ''}</option>
                ))}
              </SelectorLila>
            </label>
          )}
        </div>
      )}
      {participo && (
        <p className="lb">
          {pagoId === YO
            ? tr("Sale de tu cuenta el total; en tus gastos cuenta solo tu parte. El resto te lo deben.")
            : tr("No sale de ninguna cuenta tuya: tu parte cuenta como gasto y queda como deuda con quien pagó.")}
        </p>
      )}

      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Guardar")}</button>
      {gasto && <button className="btn ancho peligro" onClick={borrar}>{tr("Borrar gasto")}</button>}
    </Modal>
  )
}

function Saldar({ g, sugerido, alCerrar }: {
  g: GrupoCompleto
  sugerido?: { deId: number; aId: number; monto: number }
  alCerrar: () => void
}) {
  const cuentas = useCuentas()
  const tasas = useTasas()
  const nombre = useNombres()
  const [deId, setDeId] = useState(sugerido?.deId ?? YO)
  const [aId, setAId] = useState(sugerido?.aId ?? g.miembros.find((m) => m !== YO) ?? YO)
  const [texto, setTexto] = useState(sugerido ? deUnidad(sugerido.monto, g.moneda) : '')
  const [fecha, setFecha] = useState(hoy())
  const [cuentaId, setCuentaId] = useState(cuentas.find((c) => !c.archivada && c.tipo === 'efectivo')?.id ?? 0)
  const monto = importeEnUnidades(texto, g.moneda)
  const conmigo = deId === YO || aId === YO
  const listo = monto !== null && deId !== aId && fechaFinancieraValida(fecha)

  async function guardar() {
    if (!listo) return
    try {
    await guardarPagoGrupo({
      grupoId: g.id!, deId, aId, monto: monto!, fecha, cuentaId: conmigo && cuentaId ? cuentaId : undefined,
      cotizacion: tasas[g.moneda] ?? 1,
    }, tasas)
    avisar(tr("{p0} le pasó {p1} a {p2}.", { p0: nombre(deId), p1: plata(monto!, g.moneda), p2: nombre(aId) }))
    alCerrar()
    } catch (e) { avisar(e instanceof Error ? e.message : tr('Revisá los importes, las fechas y las cuentas.')) }
  }

  return (
    <Modal titulo={tr("Anotar un pago")} alCerrar={alCerrar}>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Paga")}</span>
          <SelectorLila value={deId} onValueChange={(e) => setDeId(Number(e))}>
            {g.miembros.map((id) => <option key={id} value={id}>{nombre(id)}</option>)}
          </SelectorLila>
        </label>
        <label className="campo">
          <span className="lb">{tr("A")}</span>
          <SelectorLila value={aId} onValueChange={(e) => setAId(Number(e))}>
            {g.miembros.filter((id) => id !== deId).map((id) => <option key={id} value={id}>{nombre(id)}</option>)}
          </SelectorLila>
        </label>
      </div>
      <input type="text" className="monto-grande" value={texto} onChange={(e) => setTexto(e.target.value)}
             inputMode="decimal" aria-label={tr("Monto")} />
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Fecha")}</span>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        {conmigo && (
          <label className="campo">
            <span className="lb">{deId === YO ? tr("Salió de") : tr("Entró a")}</span>
            <SelectorLila value={cuentaId} onValueChange={(e) => setCuentaId(Number(e))}>
              <option value={0}>{tr("Ninguna cuenta")}</option>
              {cuentas.filter((c) => !c.archivada).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </SelectorLila>
          </label>
        )}
      </div>
      <p className="lb">{tr("Saldar no es un gasto: es devolver plata. Por eso no aparece en tus gastos del mes.")}</p>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Anotar pago")}</button>
    </Modal>
  )
}

/** Dibuja el resumen del grupo como imagen, para mandarla por WhatsApp. */
async function dibujarResumen(r: Resumen, chibi?: string): Promise<Blob> {
  const filas = r.puso.length + Math.max(1, r.pagos.length)
  const W = 1080
  const H = 520 + filas * 78
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')!
  try {
    await Promise.all(['700 60px "Pixelify Sans"', '500 34px "Noto Sans JP", "Noto Sans"', '700 32px "Noto Sans"'].map((f) => document.fonts.load(f)))
  } catch { /* usa la de respaldo */ }
  const fondo = x.createLinearGradient(0, 0, 0, H)
  fondo.addColorStop(0, '#2b2250')
  fondo.addColorStop(1, '#141020')
  x.fillStyle = fondo
  x.fillRect(0, 0, W, H)

  if (chibi) {
    const img = new Image()
    img.src = chibi
    await new Promise((ok) => { img.onload = ok; img.onerror = ok })
    if (img.naturalWidth) {
      x.imageSmoothingEnabled = false
      const esc = 3
      x.drawImage(img, W - 70 - img.naturalWidth * esc, 50, img.naturalWidth * esc, img.naturalHeight * esc)
    }
  }

  const pixel = '"DotGothic16", "Pixelify Sans", "Noto Sans JP", sans-serif'
  const texto = '"Noto Sans JP", "Noto Sans", system-ui, sans-serif'
  x.fillStyle = '#b89bf5'
  x.font = `700 30px ${pixel}`
  x.fillText(tr('SKYWARD · GASTOS COMPARTIDOS'), 70, 90)
  x.fillStyle = '#f2edfc'
  x.font = `700 64px ${pixel}`
  x.fillText(r.grupo.slice(0, 22), 70, 170)
  x.font = `500 34px ${texto}`
  x.fillStyle = '#c2b6de'
  x.fillText(tr('{monto} en {n} gastos', { monto: plata(r.total, r.moneda), n: r.cantidad }), 70, 225)

  let y = 320
  const titulo = (t: string) => {
    x.fillStyle = '#b89bf5'
    x.font = `700 36px ${pixel}`
    x.fillText(t, 70, y)
    y += 64
  }
  const fila = (izq: string, der: string, color: string) => {
    x.fillStyle = '#272040'
    x.beginPath()
    x.roundRect(60, y - 46, W - 120, 64, 14)
    x.fill()
    x.fillStyle = '#f2edfc'
    x.font = `500 32px ${texto}`
    x.fillText(izq, 90, y - 4)
    x.fillStyle = color
    // los montos nunca en pixel: el 2 se confunde con el 8 y el 5 con el 9
    x.font = `700 32px "Noto Sans", ui-monospace, monospace`
    x.textAlign = 'right'
    x.fillText(der, W - 90, y - 4)
    x.textAlign = 'left'
    y += 78
  }
  titulo(tr('Lo que puso cada uno'))
  for (const p of r.puso) fila(p.nombre, plata(p.monto, r.moneda), '#f2edfc')
  y += 20
  titulo(tr(r.pagos.length ? 'Para quedar a mano' : 'Están todos a mano'))
  for (const p of r.pagos) fila(`${p.de} → ${p.a}`, plata(p.monto, r.moneda), '#8fd7a8')
  if (!r.pagos.length) fila(tr('Nadie le debe a nadie'), '✓', '#8fd7a8')

  x.fillStyle = '#9b8fbe'
  x.font = `500 26px ${texto}`
  x.fillText(tr('Actualizado el {fecha}', { fecha: fechaLarga(hoy()) }), 70, H - 50)
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error(tr('No se pudo armar la imagen.')))), 'image/png'))
}

function Compartir({ g, alCerrar }: { g: GrupoCompleto; alCerrar: () => void }) {
  const nombre = useNombres(true)
  const [imagen, setImagen] = useState<Blob | null>(null)
  const vista = useMemo(() => (imagen ? URL.createObjectURL(imagen) : ''), [imagen])
  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  const resumen: Resumen = {
    grupo: g.nombre,
    moneda: g.moneda,
    total: g.total,
    cantidad: g.gastos.length,
    puso: g.miembros.map((id) => ({ nombre: nombre(id), monto: g.gastos.filter((x) => x.pagoId === id).reduce((s, x) => s + x.monto, 0) })),
    pagos: simplificar(g.neto).map((d) => ({ de: nombre(d.deId), a: nombre(d.aId), monto: d.monto })),
  }
  const texto = [
    '*' + resumen.grupo + '*',
    tr('{monto} en {n} gastos', { monto: plata(resumen.total, resumen.moneda), n: resumen.cantidad }),
    '', tr('Lo que puso cada uno'),
    ...resumen.puso.map((p) => '• ' + p.nombre + ': ' + plata(p.monto, resumen.moneda)),
    '', tr(resumen.pagos.length ? 'Para quedar a mano' : 'Están todos a mano'),
    ...resumen.pagos.map((p) => '• ' + p.de + ' → ' + p.a + ': ' + plata(p.monto, resumen.moneda)),
    '', 'Skyward',
  ].join('\n')

  // se redibuja cuando cambia el texto: al abrir, los nombres llegan un instante después
  useEffect(() => {
    let vigente = true
    dibujarResumen(resumen, urlChibi('himmel'))
      .then((b) => { if (vigente) setImagen(b) })
      .catch(() => { if (vigente) setImagen(null) })
    return () => { vigente = false }
  }, [texto]) // eslint-disable-line react-hooks/exhaustive-deps

  const archivo = `${g.nombre.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.png`

  async function compartir() {
    if (!imagen) return
    const f = new File([imagen], archivo, { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], text: texto })
        return
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
    const r = await guardarArchivo(archivo, imagen, 'image/png')
    avisar(r === 'guardado' ? tr("Imagen guardada. Mandala por WhatsApp.") : r === 'cancelado' ? tr("Cancelaste la descarga.") : tr("No se pudo guardar la imagen."))
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      avisar(tr("Texto copiado. Pegalo en WhatsApp."))
    } catch {
      avisar(tr("No se pudo copiar solo: seleccioná el texto de abajo y copialo."))
    }
  }

  return (
    <Modal titulo={tr("Compartir resumen")} alCerrar={alCerrar} ancho={520}>
      <p className="lb">{tr("Mandale esto al grupo: la imagen o el texto. Lo ven sin instalar nada.")}</p>
      {vista ? <img src={vista} alt={tr("Resumen de {grupo}", { grupo: g.nombre })} className="resumen-img" /> : <p className="lb">{tr("Armando la imagen…")}</p>}
      <div className="botones segmentos">
        <button className="btn fuerte" onClick={compartir} disabled={!imagen}>{tr("Compartir imagen")}</button>
        <button className="btn" onClick={copiar}>{tr("Copiar texto")}</button>
      </div>
      <textarea className="resumen-texto" readOnly value={texto} rows={Math.min(14, texto.split('\n').length + 1)}
                onFocus={(e) => e.currentTarget.select()} aria-label={tr("Texto del resumen")} />
      <p className="lb">{tr("En el texto y la imagen aparecés como “")}{nombre(YO)}{tr("”. Cambialo en Zirkel.")}</p>
    </Modal>
  )
}


import { SelectorLila } from '../ui/SelectorLila'
import { t as tr } from '../i18n'
import { useMemo, useState } from 'react'
import { db } from '../datos/db'
import { borrarAbonoSeguro, ErrorDeuda, guardarAbonoSeguro, guardarDeudaSegura } from '../datos/deudasSeguras'
import { useCuentas, useDeudas, useMonedas, useTasas } from '../datos/consultas'
import {
  aGuaranies, aUnidad, BASE, deUnidad, diasHasta, fechaCorta, hoy, interpretarMonto, plata,
} from '../datos/moneda'
import type { Abono, Deuda, Moneda } from '../datos/tipos'
import { elegirLinea, NOMBRES, ROLES } from '../personajes/elenco'
import { avisar } from '../ui/avisos'
import { BarraMana, Charla, Modal, SelectorMoneda, Tile, Vacio } from '../ui/piezas'

type DeudaCompleta = Deuda & { abonos: Abono[]; pagado: number; resta: number }

function avisarErrorDeuda(error: unknown) {
  const mensajes = {
    monto: 'El importe debe ser mayor que cero en la moneda elegida.',
    fecha: 'Revisá las fechas del préstamo y de sus pagos.',
    cuenta: 'La cuenta ya no está disponible. Elegí otra cuenta.',
    moneda: 'La moneda y el sentido quedan fijos porque esta deuda tiene pagos.',
    pagado: 'El total no puede ser menor que los pagos ya registrados.',
    exceso: 'El pago supera lo que queda pendiente. Revisá el importe.',
    inexistente: 'Esta deuda ya no está disponible.',
    tasa: 'Revisá las cotizaciones de las monedas antes de guardar.',
  }
  avisar(tr(error instanceof ErrorDeuda ? mensajes[error.codigo] : 'No se pudo guardar. Intentá de nuevo.'))
}

export function Versprechen() {
  const deudas = useDeudas()
  const tasas = useTasas()
  const [editando, setEditando] = useState<DeudaCompleta | 'nueva' | null>(null)
  const [abonando, setAbonando] = useState<DeudaCompleta | null>(null)
  const [verSaldadas, setVerSaldadas] = useState(false)

  const abiertas = deudas.filter((d) => !d.saldada && d.resta > 0)
  const saldadas = deudas.filter((d) => d.saldada || d.resta <= 0)
  const total = (s: Deuda['sentido']) => abiertas
    .filter((d) => d.sentido === s)
    .reduce((t, d) => t + aGuaranies(d.resta, d.moneda, tasas[d.moneda] ?? 0), 0)
  const hayVencidas = abiertas.some((d) => d.vence && d.vence < hoy())
  const charla = useMemo(() => elegirLinea(hayVencidas ? 'promesaVencida' : 'promesas'), [hayVencidas])

  const tarjeta = (d: DeudaCompleta) => {
    const dias = d.vence ? diasHasta(d.vence) : null
    return (
      <div className={`card promesa ${d.saldada || d.resta <= 0 ? 'apagada' : ''}`} key={d.id}>
        <div className="mana-top">
          <span className="l">{d.persona}</span>
          <span className={`pill ${d.sentido === 'meDeben' ? 'ok' : 'er'}`}>
            {d.sentido === 'meDeben' ? tr("te debe") : tr("le debés")}
          </span>
        </div>
        <p className="cuenta-saldo num">{plata(d.resta, d.moneda)}</p>
        <p className="lb">
          {d.pagado > 0 ? tr("devuelto {p0} de {p1} · ", { p0: plata(d.pagado, d.moneda), p1: plata(d.monto, d.moneda) }) : ''}{tr("desde el")}{" "}{fechaCorta(d.fecha)}
          {dias !== null && !d.saldada && d.resta > 0 && (
            <span className={dias < 0 ? 'neg' : ''}>
              {' · '}{dias < 0 ? tr("venció hace {p0} días", { p0: -dias }) : dias === 0 ? tr("vence hoy") : tr("vence {p0}", { p0: fechaCorta(d.vence!) })}
            </span>
          )}
        </p>
        {d.nota && <p className="lb" style={{ marginTop: 2 }}>“{d.nota}”</p>}
        {d.pagado > 0 && <div style={{ marginTop: 8 }}><BarraMana usado={d.pagado} limite={d.monto} /></div>}
        <div className="botones" style={{ marginTop: 12 }}>
          {!d.saldada && d.resta > 0 && (
            <button className="btn chico fuerte" onClick={() => setAbonando(d)}>
              {d.sentido === 'meDeben' ? tr("Me devolvió") : tr("Le pagué")}
            </button>
          )}
          <button className="btn chico" onClick={() => setEditando(d)}>{tr("Editar")}</button>
        </div>
      </div>
    )
  }

  const meDeben = abiertas.filter((d) => d.sentido === 'meDeben')
  const debo = abiertas.filter((d) => d.sentido === 'debo')

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Deudas y préstamos')}</h1>
        <button className="btn fuerte" onClick={() => setEditando('nueva')}>{tr("Nueva promesa")}</button>
      </div>

      <div className="tiles" style={{ marginBottom: 16 }}>
        <Tile etiqueta={tr("Te deben")} tono="up" valor={plata(total('meDeben')).replace('Gs. ', '')}
              sub={tr("Personas: {n}", { n: meDeben.length })} />
        <Tile etiqueta={tr("Debés")} tono="down" valor={plata(total('debo')).replace('Gs. ', '')}
              sub={tr("Deudas: {n}", { n: debo.length })} />
        <Tile etiqueta={tr("Balance")} tono="key" valor={plata(total('meDeben') - total('debo')).replace('Gs. ', '')} />
      </div>

      <div style={{ marginBottom: 16 }}>
        <Charla quien={charla.quien} cara={charla.cara} nombre={NOMBRES[charla.quien]} rol={ROLES[charla.quien]}>
          “{charla.linea}”
        </Charla>
      </div>

      {abiertas.length === 0 ? (
        <div className="card">
          <Vacio quien="eisen" cara="neutral" titulo={tr("Ninguna promesa pendiente")}
                 texto={tr("Cuando prestes plata o te presten, anotalo acá. Eisen no se olvida de nada.")} />
        </div>
      ) : (
        <>
          {meDeben.length > 0 && <h3 className="seccion">{tr("Te deben")}</h3>}
          <div className="grid g2">{meDeben.map(tarjeta)}</div>
          {debo.length > 0 && <h3 className="seccion">{tr("Debés")}</h3>}
          <div className="grid g2">{debo.map(tarjeta)}</div>
        </>
      )}

      {saldadas.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <button className="btn chico" onClick={() => setVerSaldadas(!verSaldadas)}>
            {tr(verSaldadas ? "Ocultar deudas saldadas ({n})" : "Ver deudas saldadas ({n})", { n: saldadas.length })}
          </button>
          {verSaldadas && <div className="grid g2" style={{ marginTop: 12 }}>{saldadas.map(tarjeta)}</div>}
        </div>
      )}

      {editando && <EditorDeuda deuda={editando === 'nueva' ? undefined : deudas.find(d => d.id === editando.id) ?? editando} alCerrar={() => setEditando(null)} />}
      {abonando && <Abonar deuda={deudas.find(d => d.id === abonando.id) ?? abonando} alCerrar={() => setAbonando(null)} />}
    </>
  )
}

function EditorDeuda({ deuda, alCerrar }: { deuda?: DeudaCompleta; alCerrar: () => void }) {
  const cuentas = useCuentas()
  const tasas = useTasas()
  const [persona, setPersona] = useState(deuda?.persona ?? '')
  const [sentido, setSentido] = useState<Deuda['sentido']>(deuda?.sentido ?? 'meDeben')
  const monedas = useMonedas()
  const [moneda, setMoneda] = useState<Moneda>(deuda?.moneda ?? BASE)
  const [texto, setTexto] = useState(deuda ? deUnidad(deuda.monto, deuda.moneda) : '')
  const [fecha, setFecha] = useState(deuda?.fecha ?? hoy())
  const [vence, setVence] = useState(deuda?.vence ?? '')
  const [nota, setNota] = useState(deuda?.nota ?? '')
  const [cuentaId, setCuentaId] = useState(deuda?.cuentaId ?? 0)
  const monto = interpretarMonto(texto)
  const unidad = monto === null ? 0 : aUnidad(monto, moneda)
  const listo = !!persona.trim() && Number.isSafeInteger(unidad) && unidad > 0 && !!fecha
  const monedaFija = !!deuda?.abonos.length

  async function guardar() {
    if (!listo) return
    const datos: Deuda = {
      persona: persona.trim(), sentido, moneda, monto: aUnidad(monto!, moneda), fecha,
      vence: vence || undefined, nota: nota.trim(), cuentaId: cuentaId || undefined,
      saldada: deuda?.saldada ?? false,
      // la cotización del día del préstamo; si se corrige la moneda, la de hoy
      cotizacion: deuda?.cotizacion && deuda.moneda === moneda ? deuda.cotizacion : tasas[moneda] ?? 1,
    }
    try { await guardarDeudaSegura(db, datos, deuda?.id, tasas) }
    catch (error) { avisarErrorDeuda(error); return }
    avisar(deuda ? tr("Promesa guardada.") : tr("Promesa anotada."))
    alCerrar()
  }

  async function saldar() {
    if (!deuda?.id) return
    await db.deudas.update(deuda.id, { saldada: !deuda.saldada, fechaSaldada: deuda.saldada ? undefined : hoy() })
    avisar(deuda.saldada ? tr("Reabierta.") : elegirLinea('promesaCumplida').linea)
    alCerrar()
  }

  async function borrar() {
    if (!deuda?.id || !confirm(tr("¿Borrar la promesa con {p0} y sus pagos?", { p0: deuda.persona }))) return
    await db.transaction('rw', db.deudas, db.abonos, async () => {
      await db.abonos.where('deudaId').equals(deuda.id!).delete()
      await db.deudas.delete(deuda.id!)
    })
    avisar(tr("Promesa borrada."))
    alCerrar()
  }

  return (
    <Modal titulo={deuda ? tr("Editar promesa") : tr("Nueva promesa")} alCerrar={alCerrar}>
      <div className="botones segmentos">
        <button className={`btn ingreso ${sentido === 'meDeben' ? 'on' : ''}`} disabled={monedaFija} onClick={() => setSentido('meDeben')}>{tr("Yo presté")}</button>
        <button className={`btn gasto ${sentido === 'debo' ? 'on' : ''}`} disabled={monedaFija} onClick={() => setSentido('debo')}>{tr("Me prestaron")}</button>
      </div>
      <label className="campo">
        <span className="lb">{sentido === 'meDeben' ? tr("¿A quién?") : tr("¿Quién?")}</span>
        <input type="text" value={persona} onChange={(e) => setPersona(e.target.value)} placeholder={tr("Nombre")} autoFocus={!deuda} />
      </label>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("¿Cuánto?")}</span>
          <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} inputMode="decimal" />
        </label>
        <label className="campo">
          <span className="lb">{tr("Moneda")}</span>
          {monedaFija ? <input aria-label={tr('Moneda')} readOnly value={moneda} /> : <SelectorMoneda valor={moneda} cambiar={setMoneda} monedas={monedas} />}
        </label>
      </div>
      {monedaFija && <p className="lb">{tr('La moneda y el sentido quedan fijos porque esta deuda tiene pagos.')}</p>}
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Fecha")}</span>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label className="campo">
          <span className="lb">{tr("Para cuándo (opcional)")}</span>
          <input type="date" value={vence} onChange={(e) => setVence(e.target.value)} />
        </label>
      </div>
      <label className="campo">
        <span className="lb">{sentido === 'meDeben' ? tr("¿De qué cuenta salió?") : tr("¿A qué cuenta entró?")}</span>
        <SelectorLila value={cuentaId} onValueChange={(e) => setCuentaId(Number(e))}>
          <option value={0}>{tr("De ninguna (solo recordarlo)")}</option>
          {cuentas.filter((c) => !c.archivada || c.id === cuentaId).map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </SelectorLila>
        <span className="lb">{tr("Si elegís una cuenta, su saldo se ajusta. No cuenta como gasto ni como ingreso.")}</span>
      </label>
      <label className="campo">
        <span className="lb">{tr("Nota")}</span>
        <input type="text" value={nota} onChange={(e) => setNota(e.target.value)} placeholder={tr("Para qué fue")} />
      </label>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Guardar")}</button>
      {deuda && (
        <div className="botones">
          <button className="btn" style={{ flex: 1 }} onClick={saldar}>{deuda.saldada ? tr("Reabrir") : tr("Marcar como cumplida")}</button>
          <button className="btn peligro" style={{ flex: 1 }} onClick={borrar}>{tr("Borrar")}</button>
        </div>
      )}
      {deuda && deuda.abonos.length > 0 && (
        <div className="campo">
          <span className="lb">{tr("Pagos")}</span>
          <div className="rows">
            {deuda.abonos.map((a) => (
              <div className="row" key={a.id}>
                <span className="nm"><b>{plata(a.monto, deuda.moneda)}</b><span>{fechaCorta(a.fecha)}</span></span>
                <button className="quitar" aria-label={tr("Borrar pago")}
                        onClick={async () => {
                          try { await borrarAbonoSeguro(db, a.id!); avisar(tr("Pago borrado.")) }
                          catch (error) { avisarErrorDeuda(error) }
                        }}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  )
}

function Abonar({ deuda, alCerrar }: { deuda: DeudaCompleta; alCerrar: () => void }) {
  const cuentas = useCuentas()
  const tasas = useTasas()
  const [texto, setTexto] = useState(deUnidad(deuda.resta, deuda.moneda))
  const [fecha, setFecha] = useState(hoy())
  const [cuentaId, setCuentaId] = useState(deuda.cuentaId ?? 0)
  const monto = interpretarMonto(texto)
  const unidad = monto === null ? 0 : aUnidad(monto, deuda.moneda)
  const listo = Number.isSafeInteger(unidad) && unidad > 0 && unidad <= deuda.resta && !!fecha

  async function guardar() {
    if (!listo) return
    let saldada: boolean
    try {
      const resultado = await guardarAbonoSeguro(db, { deudaId: deuda.id!, fecha, monto: unidad, cuentaId: cuentaId || undefined, cotizacion: tasas[deuda.moneda] ?? 1 }, tasas)
      saldada = resultado.saldada
    } catch (error) { avisarErrorDeuda(error); return }
    if (saldada) {
      avisar(tr("Eisen: “{p0}”", { p0: elegirLinea('promesaCumplida').linea }))
    } else {
      avisar(tr("Pago anotado."))
    }
    alCerrar()
  }

  return (
    <Modal titulo={deuda.sentido === 'meDeben' ? tr("{p0} te devolvió", { p0: deuda.persona }) : tr("Le pagaste a {p0}", { p0: deuda.persona })} alCerrar={alCerrar}>
      <label className="campo">
        <span className="lb">{tr("¿Cuánto? Falta")}{" "}{plata(deuda.resta, deuda.moneda)}</span>
        <input type="text" className="monto-grande" value={texto} onChange={(e) => setTexto(e.target.value)}
               inputMode="decimal" autoFocus />
      </label>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Fecha")}</span>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label className="campo">
          <span className="lb">{deuda.sentido === 'meDeben' ? tr("Entró a") : tr("Salió de")}</span>
          <SelectorLila value={cuentaId} onValueChange={(e) => setCuentaId(Number(e))}>
            <option value={0}>{tr("Ninguna")}</option>
            {cuentas.filter((c) => !c.archivada).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </SelectorLila>
        </label>
      </div>
      {unidad > deuda.resta && <p className="lb neg" role="alert">{tr('El pago supera lo que queda pendiente. Revisá el importe.')}</p>}
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Anotar pago")}</button>
    </Modal>
  )
}

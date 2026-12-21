import { etiquetaCategoria } from '../ui/nombresCategorias'
import { SelectorLila } from '../ui/SelectorLila'
import { cuentaAdmiteMetodo } from '../datos/metodosPago'
import { t as tr } from '../i18n'
import { useMemo, useState } from 'react'
import { db } from '../datos/db'
import { useAjustes, useCategorias, useCuentas, useMovimientos, useRituales, useTasas } from '../datos/consultas'
import { movimientoDe, porMes, saltarRitual, siguiente } from '../datos/rituales'
import { fechaFinancieraValida, importeEnUnidades } from '../datos/validacionesFinancieras'
import {
  aGuaranies, aUnidad, BASE, deUnidad, diasHasta, fechaCorta, hoy, interpretarMonto, plata, sumarMeses,
} from '../datos/moneda'
import type { Frecuencia, Movimiento, Ritual, TipoMovimiento } from '../datos/tipos'
import { elegirLinea, NOMBRES, ROLES } from '../personajes/elenco'
import { avisar } from '../ui/avisos'
import { Charla, Icono, Modal, Tile, Vacio } from '../ui/piezas'

export function Rituale({ nuevoMovimiento }: { nuevoMovimiento: (base: Partial<Movimiento>) => void }) {
  const rituales = useRituales()
  const categorias = useCategorias()
  const cuentas = useCuentas()
  const ajustes = useAjustes()
  const [editando, setEditando] = useState<Ritual | 'nuevo' | null>(null)
  const tasas = useTasas()
  const movs = useMovimientos()

  const activos = rituales.filter((r) => r.activo)
  const gs = (r: Ritual) => aGuaranies(porMes(r), r.moneda, tasas[r.moneda] ?? 0)
  const pactosMes = activos.filter((r) => r.suscripcion && r.tipo === 'gasto').reduce((s, r) => s + gs(r), 0)
  const fijosMes = activos.filter((r) => !r.suscripcion && r.tipo === 'gasto').reduce((s, r) => s + gs(r), 0)
  const entradasMes = activos.filter((r) => r.tipo === 'ingreso').reduce((s, r) => s + gs(r), 0)

  const caro = !!ajustes?.sueldoMensual && pactosMes > ajustes.sueldoMensual * 0.08
  const charla = useMemo(() => elegirLinea(caro ? 'pactoCaro' : 'pactos'), [caro])

  const suscripciones = rituales.filter((r) => r.suscripcion)
  const otros = rituales.filter((r) => !r.suscripcion)

  const fila = (r: Ritual) => {
    const cat = categorias.find((c) => c.id === r.categoriaId)
    const cuenta = cuentas.find((c) => c.id === r.cuentaId)
    const dias = diasHasta(r.proxima)
    const pendiente = r.activo && r.modo === 'aviso' && dias <= 0
    return (
      <div className={`row ${r.activo ? '' : 'apagada'}`} key={r.id}>
        <span className="ico"><Icono nombre={cat?.icono ?? 'hourglass'} /></span>
        <span className="nm tocable" onClick={() => setEditando(r)} role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter') setEditando(r) }}>
          <b>{r.nombre}</b>
          <span>
            {tr(r.frecuencia === 'semanal' ? (r.cada === 1 ? 'cada semana' : 'cada {n} semanas') : r.frecuencia === 'anual' ? (r.cada === 1 ? 'cada año' : 'cada {n} años') : (r.cada === 1 ? 'cada mes' : 'cada {n} meses'), { n: Math.max(1, r.cada) })} · {cuenta?.nombre}
            {r.activo
              ? ` · ${dias === 0 ? 'hoy' : dias < 0 ? `venció hace ${-dias} días` : `próximo ${fechaCorta(r.proxima)}`}`
              : tr(" · en pausa")}
            <span className="marca">{r.modo === 'auto' ? tr("se anota solo") : tr("con aviso")}</span>
            {r.veces && <span className="marca">{movs.filter((m) => m.ritualId === r.id).length}{" "}{tr("de")}{" "}{r.veces}</span>}
          </span>
        </span>
        <span className={`amt ${r.tipo === 'ingreso' ? 'pos' : r.tipo === 'gasto' ? 'neg' : ''}`}>
          {r.tipo === 'ingreso' ? '+' : r.tipo === 'gasto' ? '−' : ''}{plata(r.monto, r.moneda).replace('Gs. ', '')}
          {r.frecuencia !== 'mensual' && <em>{plata(Math.round(porMes(r)), r.moneda).replace('Gs. ', '')}{" "}{tr("por mes")}</em>}
        </span>
        {pendiente && (
          <span className="botones" style={{ flexWrap: 'nowrap' }}>
            <button className="btn chico" onClick={() => nuevoMovimiento(movimientoDe(r, r.proxima, tasas, cuentas.find(c => c.id === r.cuentaDestinoId)?.moneda))}>{tr("Anotar")}</button>
            <button className="btn chico" onClick={async () => { try { await saltarRitual(r); avisar(tr("Salteado esta vez.")) } catch (e) { avisar(e instanceof Error ? e.message : tr('Revisá los importes, las fechas y las cuentas.')) } }}>{tr("Saltar")}</button>
          </span>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Pagos recurrentes')}</h1>
        <button className="btn fuerte" onClick={() => setEditando('nuevo')}>{tr("Nuevo ritual")}</button>
      </div>

      <div className="tiles" style={{ marginBottom: 16 }}>
        <Tile etiqueta={tr("Pactos por mes")} tono="key" valor={plata(Math.round(pactosMes)).replace('Gs. ', '')}
              sub={tr("{p0} por año", { p0: plata(Math.round(pactosMes * 12)) })} />
        <Tile etiqueta={tr("Otros fijos por mes")} tono="down" valor={plata(Math.round(fijosMes)).replace('Gs. ', '')}
              sub={tr("alquiler, servicios, cuotas")} />
        <Tile etiqueta={tr("Entradas fijas")} tono="up" valor={plata(Math.round(entradasMes)).replace('Gs. ', '')}
              sub={tr("por mes")} />
      </div>

      <div style={{ marginBottom: 16 }}>
        <Charla quien={charla.quien} cara={charla.cara} nombre={NOMBRES[charla.quien]} rol={ROLES[charla.quien]}>
          “{charla.linea}”
        </Charla>
      </div>

      {rituales.length === 0 ? (
        <div className="card">
          <Vacio quien="heiter" cara="smug" titulo={tr("Ningún ritual todavía")}
                 texto={tr("Anotá acá lo que se repite: el sueldo, el alquiler, Netflix. Se cargan solos cuando llega el día.")} />
        </div>
      ) : (
        <div className="grid g2">
          <div className="card">
            <h3 style={{ marginBottom: 6 }}>{tr("Pactos")}</h3>
            <p className="lb" style={{ marginBottom: 8 }}>{tr("Suscripciones: lo que se renueva solo aunque no lo uses.")}</p>
            {suscripciones.length === 0
              ? <p className="lb">{tr("Ninguna. Heiter está orgulloso.")}</p>
              : <div className="rows">{suscripciones.map(fila)}</div>}
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 6 }}>{tr("Otros rituales")}</h3>
            <p className="lb" style={{ marginBottom: 8 }}>{tr("Sueldo, alquiler, servicios, ahorro automático.")}</p>
            {otros.length === 0
              ? <p className="lb">{tr("Nada por acá.")}</p>
              : <div className="rows">{otros.map(fila)}</div>}
          </div>
        </div>
      )}

      {editando && (
        <EditorRitual ritual={editando === 'nuevo' ? undefined : editando} alCerrar={() => setEditando(null)} />
      )}
    </>
  )
}

function EditorRitual({ ritual, alCerrar }: { ritual?: Ritual; alCerrar: () => void }) {
  const categorias = useCategorias()
  const cuentas = useCuentas()
  const [nombre, setNombre] = useState(ritual?.nombre ?? '')
  const [tipo, setTipo] = useState<TipoMovimiento>(ritual?.tipo ?? 'gasto')
  const [cuentaId, setCuentaId] = useState(ritual?.cuentaId ?? 0)
  const cuenta = cuentas.find((c) => c.id === cuentaId) ?? cuentas.find((c) => !c.archivada)
  const [texto, setTexto] = useState(ritual ? deUnidad(ritual.monto, ritual.moneda) : '')
  const [categoriaId, setCategoriaId] = useState(ritual?.categoriaId ?? 0)
  const [destinoId, setDestinoId] = useState(ritual?.cuentaDestinoId ?? 0)
  const [frecuencia, setFrecuencia] = useState<Frecuencia>(ritual?.frecuencia ?? 'mensual')
  const [cada, setCada] = useState(ritual?.cada ?? 1)
  const [proxima, setProxima] = useState(ritual?.proxima ?? sumarMeses(hoy(), 1))
  const [hasta, setHasta] = useState(ritual?.hasta ?? '')
  const [veces, setVeces] = useState(ritual?.veces ? String(ritual.veces) : '')
  const [modo, setModo] = useState<'auto' | 'aviso'>(ritual?.modo ?? 'auto')
  const [suscripcion, setSuscripcion] = useState(ritual?.suscripcion ?? true)

  const monto = interpretarMonto(texto)
  const delTipo = categorias.filter((c) => c.tipo === tipo && !c.archivada)
  const madres = delTipo.filter((c) => !c.padreId)
  const destino = cuentas.find((c) => c.id === destinoId && c.id !== cuenta?.id)
  const listo = !!nombre.trim() && !!monto && !!cuenta
    && importeEnUnidades(texto, cuenta.moneda) !== null && fechaFinancieraValida(proxima)
    && (!hasta || (fechaFinancieraValida(hasta) && hasta >= proxima))
    && (tipo === 'transferencia' ? !!destino : delTipo.some((c) => c.id === categoriaId))

  // con una cantidad de veces, la última fecha sale sola
  const nVeces = Math.max(0, Math.round(Number(veces) || 0))
  let hastaFinal = hasta
  if (nVeces > 0 && !ritual?.id) {
    hastaFinal = proxima
    for (let i = 1; i < nVeces; i++) hastaFinal = siguiente(hastaFinal, frecuencia, Math.max(1, cada), Number(proxima.slice(8, 10)))
  }

  async function guardar() {
    if (!listo || !cuenta) return
    // Editing other fields must not reinterpret historical payment metadata.
    // A deliberate account change may clear a method the new account cannot use.
    const metodoPago = tipo === 'gasto' && ritual?.metodoPago &&
      (cuenta.id === ritual.cuentaId || cuentaAdmiteMetodo(cuenta, ritual.metodoPago))
      ? ritual.metodoPago : undefined
    const datos: Ritual = {
      nombre: nombre.trim(), tipo, monto: aUnidad(monto!, cuenta.moneda), moneda: cuenta.moneda,
      cuentaId: cuenta.id!, categoriaId: tipo === 'transferencia' ? 0 : categoriaId,
      cuentaDestinoId: tipo === 'transferencia' ? destino!.id : undefined,
      lugar: ritual?.lugar, etiquetas: ritual?.etiquetas,
      metodoPago,
      metodoPagoDetalle: metodoPago === 'otro' ? ritual?.metodoPagoDetalle : undefined,
      frecuencia, cada: Math.max(1, cada), proxima, dia: ritual?.proxima === proxima ? ritual.dia ?? Number(proxima.slice(8, 10)) : Number(proxima.slice(8, 10)),
      hasta: hastaFinal || undefined, veces: nVeces || ritual?.veces || undefined, modo, suscripcion: tipo === 'gasto' && suscripcion,
      activo: ritual?.activo ?? true,
    }
    if (ritual?.id) await db.rituales.put({ ...datos, id: ritual.id })
    else await db.rituales.add(datos)
    avisar(ritual ? tr("Ritual guardado.") : tr("Ritual creado."))
    alCerrar()
  }

  async function pausar() {
    if (!ritual?.id) return
    await db.rituales.update(ritual.id, { activo: !ritual.activo })
    avisar(ritual.activo ? tr("En pausa. No se va a anotar hasta que lo reanudes.") : tr("Reanudado."))
    alCerrar()
  }

  async function borrar() {
    if (!ritual?.id || !confirm(tr("¿Borrar \"{p0}\"? Lo que ya se anotó queda en la crónica.", { p0: ritual.nombre }))) return
    await db.rituales.delete(ritual.id)
    avisar(tr("Ritual borrado."))
    alCerrar()
  }

  return (
    <Modal titulo={ritual ? tr("Editar ritual") : tr("Nuevo ritual")} alCerrar={alCerrar}>
      <div className="botones segmentos">
        {(['gasto', 'ingreso', 'transferencia'] as const).map((t) => (
          <button key={t} className={`btn ${t} ${tipo === t ? 'on' : ''}`} onClick={() => { setTipo(t); setCategoriaId(0) }}>
            {t === 'gasto' ? tr("Gasto") : t === 'ingreso' ? tr("Ingreso") : tr("Transferencia")}
          </button>
        ))}
      </div>
      <label className="campo">
        <span className="lb">{tr("Nombre")}</span>
        <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)}
               placeholder={tr("Netflix, alquiler, sueldo")} autoFocus={!ritual} />
      </label>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Monto")}</span>
          <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} inputMode="decimal" />
        </label>
        <label className="campo">
          <span className="lb">{tipo === 'transferencia' ? tr("Sale de") : tr("Cuenta")}</span>
          <SelectorLila value={cuenta?.id ?? ''} onValueChange={(e) => setCuentaId(Number(e))}>
            {cuentas.filter((c) => !c.archivada || c.id === cuentaId).map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}{c.moneda !== BASE ? ` (${c.moneda})` : ''}</option>
            ))}
          </SelectorLila>
        </label>
      </div>
      {tipo === 'transferencia' ? (
        <label className="campo">
          <span className="lb">{tr("Entra a")}</span>
          <SelectorLila value={destino?.id ?? ''} onValueChange={(e) => setDestinoId(Number(e))}>
            <option value="">{tr("Elegí una cuenta")}</option>
            {cuentas.filter((c) => c.id !== cuenta?.id && !c.archivada).map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </SelectorLila>
        </label>
      ) : (
        <label className="campo">
          <span className="lb">{tr("Categoría")}</span>
          <SelectorLila value={categoriaId} onValueChange={(e) => setCategoriaId(Number(e))}>
            <option value={0}>{tr("Elegí una")}</option>
            {madres.map((m) => (
              <optgroup key={m.id} label={etiquetaCategoria(m)}>
                <option value={m.id}>{etiquetaCategoria(m)}</option>
                {delTipo.filter((h) => h.padreId === m.id).map((h) => (
                  <option key={h.id} value={h.id}>{etiquetaCategoria(m)} › {etiquetaCategoria(h)}</option>
                ))}
              </optgroup>
            ))}
          </SelectorLila>
        </label>
      )}
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Se repite")}</span>
          <SelectorLila value={frecuencia} onValueChange={(e) => setFrecuencia(e as Frecuencia)}>
            <option value="semanal">{tr("Por semana")}</option>
            <option value="mensual">{tr("Por mes")}</option>
            <option value="anual">{tr("Por año")}</option>
          </SelectorLila>
        </label>
        <label className="campo">
          <span className="lb">{tr("Cada cuántas")}</span>
          <input type="number" min={1} max={52} value={cada} onChange={(e) => setCada(Number(e.target.value) || 1)} />
        </label>
      </div>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("Próxima vez")}</span>
          <input type="date" value={proxima} onChange={(e) => setProxima(e.target.value)} />
        </label>
        <label className="campo">
          <span className="lb">{tr("Hasta (opcional)")}</span>
          <input type="date" value={nVeces && !ritual?.id ? hastaFinal : hasta}
                 onChange={(e) => { setHasta(e.target.value); setVeces('') }} />
        </label>
      </div>
      {!ritual?.id && (
        <label className="campo">
          <span className="lb">{tr("¿Cuántas veces? (opcional: 6 cuotas, 12 meses)")}</span>
          <input type="number" min={1} max={120} value={veces} onChange={(e) => setVeces(e.target.value)} placeholder={tr("para siempre")} />
        </label>
      )}
      <div className="campo">
        <span className="lb">{tr("Cuando llega el día")}</span>
        <div className="botones segmentos">
          <button className={`btn ${modo === 'auto' ? 'on' : ''}`} onClick={() => setModo('auto')}>{tr("Se anota solo")}</button>
          <button className={`btn ${modo === 'aviso' ? 'on' : ''}`} onClick={() => setModo('aviso')}>{tr("Me avisa")}</button>
        </div>
        <p className="lb">
          {modo === 'auto'
            ? tr("Para montos fijos: se registra al abrir la app o volver a ella.")
            : tr("Para montos que cambian, como la luz: te aparece en \"Lo que viene\" y lo confirmás con el monto real.")}
        </p>
      </div>
      {tipo === 'gasto' && (
        <label className="check">
          <input type="checkbox" checked={suscripcion} onChange={(e) => setSuscripcion(e.target.checked)} />{tr("Es una suscripción (va a los Pactos)")}</label>
      )}
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Guardar")}</button>
      {ritual && (
        <div className="botones">
          <button className="btn" style={{ flex: 1 }} onClick={pausar}>{ritual.activo ? tr("Pausar") : tr("Reanudar")}</button>
          <button className="btn peligro" style={{ flex: 1 }} onClick={borrar}>{tr("Borrar")}</button>
        </div>
      )}
    </Modal>
  )
}

import { SelectorLila } from '../ui/SelectorLila'
import { BuscarProveedor } from '../ui/BuscarProveedor'
import { t as tr, obtenerLocale } from '../i18n'
import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../datos/db'
import { ajustarSaldoSeguro, borrarCuentaSegura, crearBasePagoTarjeta, cuentaTieneRegistros, guardarCuentaSegura,
  CuentaConRegistrosError, MonedaConRegistrosError, MonedaCuentaDesactualizadaError, SaldoInicialConRegistrosError } from '../datos/cuentasSeguras'
import { useCuentas, useMonedas, useSaldos, useTasas } from '../datos/consultas'
import { aGuaranies, aUnidad, BASE, deUnidad, fechaLarga, hoy, infoMoneda, interpretarMonto, plata, plataCorta } from '../datos/moneda'
import type { Cuenta, Moneda, Movimiento, TipoCuenta } from '../datos/tipos'
import { elegirLinea, NOMBRES, ROLES } from '../personajes/elenco'
import { avisar } from '../ui/avisos'
import { BarraMana, Charla, ElegirIcono, Icono, Modal, SelectorMoneda, Tile } from '../ui/piezas'

export const TIPOS_CUENTA: Record<TipoCuenta, string> = {
  efectivo: 'Efectivo',
  banco: 'Cuenta bancaria',
  tarjeta: 'Tarjeta de crédito',
  billetera: 'Billetera electrónica',
  ahorro: 'Ahorro',
  inversion: 'Inversión',
}

export function Beutel({ nuevoMovimiento }: { nuevoMovimiento: (base: Partial<Movimiento>) => void }) {
  const cuentas = useCuentas()
  const saldos = useSaldos()
  const [editando, setEditando] = useState<Cuenta | 'nueva' | null>(null)
  const [ajustando, setAjustando] = useState<Cuenta | null>(null)
  const [verArchivadas, setVerArchivadas] = useState(false)

  const activas = cuentas.filter((c) => !c.archivada)
  const archivadas = cuentas.filter((c) => c.archivada)
  const saldo = (c: Cuenta) => saldos?.porCuenta.get(c.id!) ?? 0
  const deudaTarjetas = activas.filter((c) => c.tipo === 'tarjeta').some((c) => saldo(c) < 0)
  const charla = useMemo(() => elegirLinea(deudaTarjetas ? 'tarjeta' : 'bolsas'), [deudaTarjetas])
  const patrimonio = (saldos?.totalGs ?? 0) + (saldos?.meDeben ?? 0) - (saldos?.debo ?? 0)
  const tasas = useTasas()
  const porMoneda = [...(saldos?.porMoneda ?? new Map<string, number>()).entries()].filter(([m, v]) => m === BASE || v !== 0)

  function pagarTarjeta(t: Cuenta) {
    const base = crearBasePagoTarjeta(t, saldo(t), activas, tasas)
    if (!base) { avisar(tr('Agregá una cuenta desde la que pagar la tarjeta.')); return }
    nuevoMovimiento({ ...base, nota: tr('Pago de {nombre}', { nombre: t.nombre }) })
    if (base.monto === undefined) avisar(tr('No hay una cotización válida. Indicá cuánto sale de la cuenta.'))
  }

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Cuentas')}</h1>
        <div className="botones">
          <button className="btn" onClick={() => nuevoMovimiento({ tipo: 'transferencia' })}>{tr("Transferir")}</button>
          <button className="btn fuerte" onClick={() => setEditando('nueva')}>{tr("Nueva cuenta")}</button>
        </div>
      </div>

      <div className="tiles" style={{ marginBottom: 16 }}>
        <Tile etiqueta={tr("Patrimonio")} tono="key" valor={plata(patrimonio).replace('Gs. ', '')}
              sub={tr("cuentas + lo que te deben − lo que debés")} />
        {porMoneda.map(([m, v]) => (
          <Tile key={m} etiqueta={tr("En {p0}", { p0: infoMoneda(m).nombre.toLowerCase() })} tono={m === BASE ? undefined : 'up'}
                valor={plata(v, m).replace(infoMoneda(m).simbolo + ' ', '')}
                sub={m === BASE ? undefined : `≈ ${plata(aGuaranies(v, m, tasas[m] ?? 0))}`} />
        ))}
      </div>

      <Reparto cuentas={activas.filter((c) => c.enTotal)} saldoGs={(c) => aGuaranies(saldo(c), c.moneda, tasas[c.moneda] ?? 0)} />

      <div style={{ marginBottom: 16 }}>
        <Charla quien={charla.quien} cara={charla.cara} nombre={NOMBRES[charla.quien]} rol={ROLES[charla.quien]}>
          “{charla.linea}”
        </Charla>
      </div>

      <div className="grid g2">
        {activas.map((c) => (
          <TarjetaCuenta
            key={c.id} c={c} saldo={saldo(c)} futuro={saldos?.futuro.get(c.id!) ?? 0}
            editar={() => setEditando(c)} ajustar={() => setAjustando(c)} pagar={() => pagarTarjeta(c)}
          />
        ))}
      </div>

      {archivadas.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <button className="btn chico" onClick={() => setVerArchivadas(!verArchivadas)}>
            {tr(verArchivadas ? "Ocultar cuentas archivadas ({n})" : "Ver cuentas archivadas ({n})", { n: archivadas.length })}
          </button>
          {verArchivadas && (
            <div className="grid g2" style={{ marginTop: 12 }}>
              {archivadas.map((c) => (
                <TarjetaCuenta key={c.id} c={c} saldo={saldo(c)} futuro={0}
                               editar={() => setEditando(c)} ajustar={() => setAjustando(c)} pagar={() => pagarTarjeta(c)} />
              ))}
            </div>
          )}
        </div>
      )}

      {editando && (
        <EditorCuenta cuenta={editando === 'nueva' ? undefined : editando} orden={cuentas.length + 1}
                      alCerrar={() => setEditando(null)} />
      )}
      {ajustando && (
        <AjustarSaldo cuenta={ajustando} saldo={saldo(ajustando)} alCerrar={() => setAjustando(null)} />
      )}
    </>
  )
}

function TarjetaCuenta({ c, saldo, futuro, editar, ajustar, pagar }: {
  c: Cuenta
  saldo: number
  futuro: number
  editar: () => void
  ajustar: () => void
  pagar: () => void
}) {
  const esTarjeta = c.tipo === 'tarjeta'
  const usado = Math.max(0, -saldo)
  const cuotasFuturas = Math.max(0, -futuro)
  const disponible = (c.limite ?? 0) - usado - cuotasFuturas
  return (
    <div className={`card cuenta ${c.archivada ? 'apagada' : ''}`}>
      <div className="mana-top">
        <span className="l"><Icono nombre={c.icono} tam={20} /> {c.nombre}</span>
        <span className="pill li">{tr(c.instrumento === 'prepago' ? 'Tarjeta prepago' : c.instrumento === 'debito' ? 'Cuenta con tarjeta de débito' : c.instrumento === 'cooperativa' ? 'Cuenta en cooperativa' : TIPOS_CUENTA[c.tipo])}{c.moneda !== BASE ? ` · ${c.moneda}` : ''}</span>
      </div>
      <p className={`cuenta-saldo num ${saldo < 0 ? 'neg' : ''}`}>
        {esTarjeta && saldo <= 0 ? plata(usado, c.moneda) : plata(saldo, c.moneda)}
      </p>
      <p className="lb">
        {esTarjeta ? (saldo <= 0 ? tr("usado de la tarjeta") : tr("saldo a favor")) : c.enTotal ? tr("saldo de hoy") : tr("saldo de hoy · no suma al total")}
      </p>
      {esTarjeta && !!c.limite && (
        <div className="mana" style={{ marginTop: 8 }}>
          <BarraMana usado={usado + cuotasFuturas} limite={c.limite} />
          <div className="mana-top">
            <span className="lb">{tr("Disponible")}{" "}{plata(Math.max(0, disponible), c.moneda)}</span>
            <span className="lb">{tr("de")}{" "}{plata(c.limite, c.moneda)}</span>
          </div>
        </div>
      )}
      {esTarjeta && (c.diaCierre || c.diaVencimiento) && (
        <p className="lb" style={{ marginTop: 4 }}>
          {c.diaCierre ? tr("Cierra el {p0}", { p0: c.diaCierre }) : ''}{c.diaCierre && c.diaVencimiento ? ' · ' : ''}
          {c.diaVencimiento ? tr("vence el {p0}", { p0: c.diaVencimiento }) : ''}
        </p>
      )}
      {!!c.tasaAnual && saldo > 0 && (
        <p className="lb" style={{ marginTop: 4 }}>{tr("Al")}{" "}{c.tasaAnual.toLocaleString(obtenerLocale())}{" "}{tr("% anual rinde ≈")}{" "}<b className="pos">{plata(Math.round((saldo * c.tasaAnual) / 100 / 12), c.moneda)}</b>{" "}{tr("por mes")}</p>
      )}
      {futuro !== 0 && (
        <p className="lb" style={{ marginTop: 4 }}>
          {futuro < 0 ? tr("{p0} en cuotas y pagos que vienen", { p0: plata(-futuro, c.moneda) }) : tr("{p0} por entrar", { p0: plata(futuro, c.moneda) })}
        </p>
      )}
      <div className="botones" style={{ marginTop: 12 }}>
        <button className="btn chico" onClick={editar}>{tr("Editar")}</button>
        <button className="btn chico" onClick={ajustar}>{tr("Ajustar saldo")}</button>
        {esTarjeta && usado > 0 && <button className="btn chico" onClick={pagar}>{tr("Pagar tarjeta")}</button>}
      </div>
    </div>
  )
}

function EditorCuenta({ cuenta, orden, alCerrar }: { cuenta?: Cuenta; orden: number; alCerrar: () => void }) {
  const [nombre, setNombre] = useState(cuenta?.nombre ?? '')
  const [tipo, setTipo] = useState<TipoCuenta>(cuenta?.tipo ?? 'banco')
  const [proveedorId, setProveedorId] = useState(cuenta?.proveedorId)
  const [instrumento, setInstrumento] = useState<Cuenta['instrumento']>(cuenta?.instrumento)
  const [moneda, setMoneda] = useState<Moneda>(cuenta?.moneda ?? 'PYG')
  const [inicial, setInicial] = useState(cuenta ? deUnidad(cuenta.saldoInicial, cuenta.moneda) : '0')
  const [icono, setIcono] = useState(cuenta?.icono ?? 'coin')
  const [enTotal, setEnTotal] = useState(cuenta?.enTotal ?? true)
  const [limite, setLimite] = useState(cuenta?.limite ? deUnidad(cuenta.limite, cuenta.moneda) : '')
  const [cierre, setCierre] = useState(String(cuenta?.diaCierre ?? ''))
  const [vence, setVence] = useState(String(cuenta?.diaVencimiento ?? ''))
  const [tasa, setTasa] = useState(cuenta?.tasaAnual ? String(cuenta.tasaAnual) : '')
  const monedas = useMonedas()
  const tieneRegistros = useLiveQuery(() => cuenta?.id === undefined ? false : cuentaTieneRegistros(db, cuenta.id), [cuenta?.id])
  useEffect(() => { if (tieneRegistros && cuenta) setMoneda(cuenta.moneda) }, [tieneRegistros, cuenta?.moneda])

  async function guardar() {
    if (!nombre.trim()) return
    const dia = (t: string) => { const n = Number(t); return n >= 1 && n <= 31 ? n : undefined }
    // en una tarjeta, lo que ya debías al empezar se anota en negativo
    const ini = interpretarMonto(inicial.replace(/^-/, ''))
    const limiteValor = limite.trim() ? interpretarMonto(limite) : 0
    const tasaValor = tasa.trim() ? interpretarMonto(tasa) : 0
    if (ini === null || (tipo === 'tarjeta' && limiteValor === null) || (['banco', 'ahorro', 'inversion'].includes(tipo) && tasaValor === null)) {
      avisar(tr('Monto inválido. Revisá los separadores.')); return
    }
    const saldoInicial = aUnidad(inicial.trim().startsWith('-') ? -ini : ini, moneda)
    const datos: Cuenta = {
      nombre: nombre.trim(), tipo, moneda, saldoInicial, icono, enTotal, proveedorId, instrumento,
      orden: cuenta?.orden ?? orden, archivada: cuenta?.archivada ?? false,
      limite: tipo === 'tarjeta' ? aUnidad(limiteValor ?? 0, moneda) || undefined : undefined,
      diaCierre: tipo === 'tarjeta' ? dia(cierre) : undefined,
      diaVencimiento: tipo === 'tarjeta' ? dia(vence) : undefined,
      tasaAnual: (tipo === 'ahorro' || tipo === 'inversion' || tipo === 'banco') ? tasaValor || undefined : undefined,
    }
    try {
      await guardarCuentaSegura(db, datos, cuenta?.id)
    } catch (error) {
      avisar(error instanceof MonedaConRegistrosError
        ? tr('La moneda queda fija porque esta cuenta tiene registros vinculados. Creá otra cuenta para usar una moneda diferente.')
        : error instanceof SaldoInicialConRegistrosError
        ? tr('El saldo inicial queda fijo porque esta cuenta tiene registros. Usá Ajustar saldo para corregir el saldo de hoy.')
        : tr('No se pudo guardar la cuenta. Intentá de nuevo.'))
      return
    }
    avisar(cuenta ? tr("Cuenta guardada.") : tr("Cuenta creada."))
    alCerrar()
  }

  async function archivar() {
    if (!cuenta?.id) return
    await db.cuentas.update(cuenta.id, { archivada: !cuenta.archivada })
    avisar(cuenta.archivada ? tr("Cuenta de vuelta.") : tr("Cuenta archivada. Sus movimientos siguen en la crónica."))
    alCerrar()
  }

  async function borrar() {
    if (!cuenta?.id) return
    try {
      if (await cuentaTieneRegistros(db, cuenta.id)) throw new CuentaConRegistrosError()
      if (!confirm(tr("¿Borrar la cuenta \"{p0}\"?", { p0: cuenta.nombre }))) return
      await borrarCuentaSegura(db, cuenta.id)
      avisar(tr("Cuenta borrada."))
      alCerrar()
    } catch (error) {
      avisar(error instanceof CuentaConRegistrosError
        ? tr('Esta cuenta tiene registros vinculados. Archivala en vez de borrarla.')
        : tr('No se pudo borrar la cuenta. Intentá de nuevo.'))
    }
  }

  return (
    <Modal titulo={cuenta ? tr("Editar cuenta") : tr("Nueva cuenta")} alCerrar={alCerrar}>
      <BuscarProveedor cuentas alElegir={p=>{
        setNombre(p.nombre);setProveedorId(p.id);setInstrumento(p.producto ?? (p.tipo === 'cooperativa' ? 'cooperativa' : p.tipo === 'billetera' ? 'billetera' : 'cuenta'))
        setTipo(p.producto === 'credito' || p.tipo === 'tarjeta_credito' ? 'tarjeta' : p.producto === 'prepago' || p.tipo === 'billetera' ? 'billetera' : 'banco')
      }} />
      <label className="campo">
        <span className="lb">{tr("Nombre")}</span>
        <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)}
               placeholder={tr("Itaú, Ueno, Tigo Money, la alcancía")} autoFocus />
      </label>
      <label className="campo">
        <span className="lb">{tr("Tipo")}</span>
        <SelectorLila value={instrumento === 'prepago' || instrumento === 'debito' || instrumento === 'cooperativa' ? instrumento : tipo} onValueChange={(e) => {
          setProveedorId(undefined)
          setInstrumento(e === 'prepago' || e === 'debito' || e === 'cooperativa' ? e : undefined)
          setTipo(e === 'prepago' ? 'billetera' : e === 'debito' || e === 'cooperativa' ? 'banco' : e as TipoCuenta)
        }}>
          {Object.entries(TIPOS_CUENTA).map(([k, v]) => <option key={k} value={k}>{tr(v)}</option>)}
          <option value="prepago">{tr('Tarjeta prepago')}</option><option value="debito">{tr('Cuenta con tarjeta de débito')}</option><option value="cooperativa">{tr('Cuenta en cooperativa')}</option>
        </SelectorLila>
      </label>
      {instrumento === 'debito' && <p className="lb">{tr('La tarjeta de débito usa el saldo de su cuenta. Si ya la registraste, editá esa cuenta para evitar contar el saldo dos veces.')}</p>}
      <div className="campo">
        <span className="lb">{tr("Moneda")}</span>
        {cuenta?.id !== undefined && tieneRegistros !== false
          ? <input type="text" readOnly aria-label={tr('Moneda')} aria-describedby="cuenta-moneda-fija" value={`${infoMoneda(cuenta.moneda).nombre} (${cuenta.moneda})`} />
          : <SelectorMoneda valor={moneda} cambiar={setMoneda} monedas={monedas} />}
        {cuenta?.id !== undefined && tieneRegistros !== false && <p className="lb" id="cuenta-moneda-fija">{tr(tieneRegistros
          ? 'La moneda queda fija porque esta cuenta tiene registros vinculados. Creá otra cuenta para usar una moneda diferente.'
          : 'Comprobando los registros de esta cuenta…')}</p>}
      </div>
      <label className="campo">
        <span className="lb">{tipo === 'tarjeta' ? tr("Lo que ya debías al empezar (en negativo, ej. -500000)") : tr("Saldo al empezar a usar Skyward")}</span>
        <input type="text" value={inicial} onChange={(e) => setInicial(e.target.value)} inputMode="decimal"
          readOnly={cuenta?.id !== undefined && tieneRegistros !== false}
          aria-describedby={tieneRegistros ? 'cuenta-saldo-inicial-fijo' : undefined} />
        {tieneRegistros && <span className="lb" id="cuenta-saldo-inicial-fijo">{tr('El saldo inicial queda fijo porque esta cuenta tiene registros. Usá Ajustar saldo para corregir el saldo de hoy.')}</span>}
      </label>
      {tipo === 'tarjeta' && (
        <>
          <label className="campo">
            <span className="lb">{tr("Límite de la tarjeta")}</span>
            <input type="text" value={limite} onChange={(e) => setLimite(e.target.value)} inputMode="decimal" placeholder="8000000" />
          </label>
          <div className="grid dos">
            <label className="campo">
              <span className="lb">{tr("Día de cierre")}</span>
              <input type="number" min={1} max={31} value={cierre} onChange={(e) => setCierre(e.target.value)} />
            </label>
            <label className="campo">
              <span className="lb">{tr("Día de vencimiento")}</span>
              <input type="number" min={1} max={31} value={vence} onChange={(e) => setVence(e.target.value)} />
            </label>
          </div>
        </>
      )}
      {(tipo === 'ahorro' || tipo === 'inversion' || tipo === 'banco') && (
        <label className="campo">
          <span className="lb">{tr("Rendimiento anual en % (opcional)")}</span>
          <input type="text" value={tasa} onChange={(e) => setTasa(e.target.value)} inputMode="decimal" placeholder={tr("por ejemplo, 7,5")} />
        </label>
      )}
      <div className="campo">
        <span className="lb">{tr("Ícono")}</span>
        <ElegirIcono valor={icono} cambiar={setIcono} />
      </div>
      <label className="check">
        <input type="checkbox" checked={enTotal} onChange={(e) => setEnTotal(e.target.checked)} />{tr("Suma al saldo total")}</label>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!nombre.trim()}>{tr("Guardar")}</button>
      {cuenta && (
        <div className="botones">
          <button className="btn" style={{ flex: 1 }} onClick={archivar}>{cuenta.archivada ? tr("Desarchivar") : tr("Archivar")}</button>
          <button className="btn peligro" style={{ flex: 1 }} onClick={borrar}>{tr("Borrar")}</button>
        </div>
      )}
    </Modal>
  )
}

/** Cuando el saldo real (el del banco) no coincide con el de la app. */
function AjustarSaldo({ cuenta, saldo, alCerrar }: { cuenta: Cuenta; saldo: number; alCerrar: () => void }) {
  const [texto, setTexto] = useState(deUnidad(saldo, cuenta.moneda))
  const [guardando, setGuardando] = useState(false)
  const valor = interpretarMonto(texto.replace(/^-/, ''))
  const real = valor === null ? null : aUnidad(texto.trim().startsWith('-') ? -valor : valor, cuenta.moneda)
  const diferencia = real === null ? 0 : real - saldo

  async function guardar() {
    if (real === null || !Number.isSafeInteger(real) || guardando) return
    setGuardando(true)
    try {
      const ajuste = await ajustarSaldoSeguro(db, cuenta.id!, cuenta.moneda, real)
      avisar(ajuste ? tr("Saldo ajustado.") : tr('El saldo ya coincide. No se agregó un ajuste.'))
      alCerrar()
    } catch (error) {
      avisar(error instanceof MonedaCuentaDesactualizadaError
        ? tr('La moneda de la cuenta cambió. Cerrá este ajuste y volvé a abrirlo.')
        : tr('No se pudo ajustar el saldo. Intentá de nuevo.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={tr("Ajustar {p0}", { p0: cuenta.nombre })} alCerrar={alCerrar}>
      <p className="lb">{tr("Escribí el saldo real de hoy, el que figura en el banco o el que tenés en la mano. La diferencia se corrige sin inventar un gasto.")}</p>
      <p className="lb">{tr('El ajuste se registra con la fecha de hoy. No cambia los saldos anteriores ni cuenta como ingreso o gasto.')}</p>
      <p className="lb">{tr('Fecha del ajuste')}: <time dateTime={hoy()}>{fechaLarga(hoy())}</time></p>
      <label className="campo">
        <span className="lb">{tr("Saldo real")}</span>
        <input type="text" className="monto-grande" value={texto} onChange={(e) => setTexto(e.target.value)}
               inputMode="decimal" autoFocus />
      </label>
      {diferencia !== 0 && (
        <p className="lb" style={{ textAlign: 'center' }}>
          {diferencia > 0 ? tr("Suma") : tr("Resta")} {plata(Math.abs(diferencia), cuenta.moneda)}
        </p>
      )}
      <button className="btn fuerte ancho" onClick={guardar} disabled={guardando || real === null || !Number.isSafeInteger(real) || diferencia === 0}>{tr("Ajustar")}</button>
      {!!cuenta.ajustesSaldo?.length && <details>
        <summary>{tr('Ajustes anteriores')}</summary>
        <ul>{[...cuenta.ajustesSaldo].reverse().map(ajuste => <li key={ajuste.id}>
          <time dateTime={ajuste.fecha}>{fechaLarga(ajuste.fecha)}</time>: {ajuste.importe > 0 ? '+' : ''}{plata(ajuste.importe, cuenta.moneda)}
        </li>)}</ul>
      </details>}
    </Modal>
  )
}

const COLORES = ['#9066e0', '#4fae82', '#e07aa6', '#d9a441', '#5f9fe0', '#c97a4a', '#b56cc9', '#44aaa6']

/** Dónde está tu plata: una dona con lo que hay en cada cuenta. */
function Reparto({ cuentas, saldoGs }: { cuentas: Cuenta[]; saldoGs: (c: Cuenta) => number }) {
  const partes = cuentas
    .map((c) => ({ c, v: saldoGs(c) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v)
  const total = partes.reduce((s, x) => s + x.v, 0)
  if (partes.length < 2 || total <= 0) return null
  const r = 60
  const circ = 2 * Math.PI * r
  let hecho = 0
  return (
    <div className="card reparto" style={{ marginBottom: 16 }}>
      <svg viewBox="0 0 160 160" className="dona chica" role="img" aria-label={tr("Plata por cuenta")}>
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--bg-2)" strokeWidth="24" />
        {partes.map((x, i) => {
          const largo = (x.v / total) * circ
          const offset = -hecho
          hecho += largo
          return (
            <circle key={x.c.id} cx="80" cy="80" r={r} fill="none" stroke={COLORES[i % COLORES.length]} strokeWidth="24"
                    strokeDasharray={`${Math.max(0, largo - 1.5)} ${circ}`} strokeDashoffset={offset} transform="rotate(-90 80 80)">
              <title>{x.c.nombre}: {plata(x.v)}</title>
            </circle>
          )
        })}
        <text x="80" y="76" textAnchor="middle" className="dona-lb">{tr("con saldo")}</text>
        <text x="80" y="96" textAnchor="middle" className="dona-v">{plataCorta(total)}</text>
      </svg>
      <div className="rows" style={{ flex: 1, minWidth: 0 }}>
        {partes.map((x, i) => (
          <div className="row" key={x.c.id}>
            <span className="punto" style={{ background: COLORES[i % COLORES.length] }} />
            <span className="nm"><b>{x.c.nombre}</b><span>{((x.v / total) * 100).toFixed(0)} %</span></span>
            <span className="amt">{plataCorta(x.v)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

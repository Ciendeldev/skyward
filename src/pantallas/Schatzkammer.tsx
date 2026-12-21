import { t as tr } from '../i18n'
import { useState } from 'react'
import { db } from '../datos/db'
import { aportarMeta, guardarMeta } from '../datos/metas'
import { fechaFinancieraValida, importeEnUnidades } from '../datos/validacionesFinancieras'
import { useAjustes, useMetas, useMonedas, useTasas } from '../datos/consultas'
import {
  aGuaranies, BASE, deTexto, deUnidad, fechaLarga, hoy, infoMoneda, plata, zeitwert,
} from '../datos/moneda'
import type { Meta, Moneda } from '../datos/tipos'
import { avisar } from '../ui/avisos'
import { t } from '../i18n'
import { BarraMana, ElegirIcono, Icono, Modal, Retrato, SelectorMoneda, Vacio } from '../ui/piezas'

/** Meses enteros que faltan hasta una fecha (mínimo uno). */
function mesesHasta(fecha: string): number {
  const a = deTexto(hoy())
  const b = deTexto(fecha)
  return Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth())
}

export function Schatzkammer() {
  const metas = useMetas()
  const ajustes = useAjustes()
  const tasas = useTasas()
  const [editando, setEditando] = useState<Meta | 'nueva' | null>(null)
  const [aportando, setAportando] = useState<{ meta: Meta; signo: 1 | -1 } | null>(null)

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Metas')}</h1>
        <button className="btn fuerte" onClick={() => setEditando('nueva')}>{tr("Nueva meta")}</button>
      </div>

      {metas.length === 0 ? (
        <div className="card">
          <Vacio
            titulo={tr("Todavía no hay metas")}
            texto={tr("Una meta es un viaje largo con un número al final. Poné la primera y la app calcula cuánto juntar por mes.")}
            quien="stark" cara="neutral"
          />
        </div>
      ) : (
        <div className="grid g2">
          {metas.map((m) => {
            const pct = Math.round((m.acumulado / m.objetivo) * 100)
            const listo = m.acumulado >= m.objetivo
            const falta = Math.max(0, m.objetivo - m.acumulado)
            const faltaGs = aGuaranies(falta, m.moneda, tasas[m.moneda] ?? 0)
            const vencida = !!m.fechaObjetivo && m.fechaObjetivo < hoy()
            const porMes = m.fechaObjetivo && !vencida ? Math.ceil(falta / mesesHasta(m.fechaObjetivo)) : 0
            return (
              <div className="card" key={m.id}>
                <div className="mana">
                  <div className="mana-top">
                    <span className="l tocable" onClick={() => setEditando(m)} role="button" tabIndex={0}
                          onKeyDown={(e) => { if (e.key === 'Enter') setEditando(m) }}>
                      <Icono nombre={m.icono} tam={20} /> {m.nombre}
                    </span>
                    <span className={`pill ${listo ? 'ok' : pct >= 50 ? 'wr' : 'li'}`}>{pct} %</span>
                  </div>
                  <BarraMana usado={m.acumulado} limite={m.objetivo} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <span className="lb">{plata(m.acumulado, m.moneda)}{" "}{tr("de")}{" "}{plata(m.objetivo, m.moneda)}</span>
                    {!listo && ajustes && (
                      <span className="lb">{tr("faltan")}{" "}{zeitwert(faltaGs, ajustes.sueldoMensual, ajustes.horasPorMes)}{" "}{tr("de trabajo")}</span>
                    )}
                  </div>
                  {!listo && m.fechaObjetivo && (
                    <p className="lb">
                      {vencida
                        ? <span className="neg">{tr("La fecha (")}{fechaLarga(m.fechaObjetivo)}{tr(") ya pasó. Podés moverla.")}</span>
                        : <>{tr("Para el")}{" "}{fechaLarga(m.fechaObjetivo)}: <b style={{ color: 'var(--li)' }}>{plata(porMes, m.moneda)}{" "}{tr("por mes")}</b></>}
                    </p>
                  )}
                  {listo ? (
                    <div className="charla companero-celebracion" style={{ marginTop: 6, gap: 11 }}>
                      <Retrato quien="stark" cara="cheer" tam={48} />
                      <p className="charla-dice" style={{ fontSize: 14 }}>
                        {t('¡Meta cumplida! Cada aporte contó.')}
                      </p>
                    </div>
                  ) : null}
                    <div className="botones" style={{ marginTop: 4 }}>
                      <button className="btn chico fuerte" onClick={() => setAportando({ meta: m, signo: 1 })}>{tr("Guardar plata")}</button>
                      <button className="btn chico" onClick={() => setAportando({ meta: m, signo: -1 })}>{tr("Sacar")}</button>
                    </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editando && <EditorMeta meta={editando === 'nueva' ? undefined : editando} alCerrar={() => setEditando(null)} />}
      {aportando && <Aportar {...aportando} alCerrar={() => setAportando(null)} />}
    </>
  )
}

function Aportar({ meta, signo, alCerrar }: { meta: Meta; signo: 1 | -1; alCerrar: () => void }) {
  const [texto, setTexto] = useState('')
  const monto = importeEnUnidades(texto, meta.moneda)
  const listo = monto !== null && (signo > 0 || monto <= meta.acumulado)

  async function guardar() {
    if (!listo || monto === null) return
    try {
    const { antes, acumulado: nuevo } = await aportarMeta(meta.id!, monto, signo)
    if (nuevo >= antes.objetivo && antes.acumulado < antes.objetivo) {
      avisar(t('Meta cumplida.'), undefined, 'metaCompletada')
    } else {
      avisar(signo > 0 ? t('Guardado en el tesoro.') : t('Sacado del tesoro.'), undefined, signo > 0 ? 'metaAporte' : 'metaRetiro')
    }
    alCerrar()
    } catch (e) { avisar(e instanceof Error ? e.message : tr('Revisá los importes, las fechas y las cuentas.')) }
  }

  return (
    <Modal titulo={signo > 0 ? tr("Guardar para {p0}", { p0: meta.nombre }) : tr("Sacar de {p0}", { p0: meta.nombre })} alCerrar={alCerrar}>
      <input type="text" className="monto-grande" value={texto} onChange={(e) => setTexto(e.target.value)}
             placeholder="0" inputMode="decimal" autoFocus aria-label={tr("Monto")} />
      <p className="lb" style={{ textAlign: 'center' }}>{tr("En")}{" "}{infoMoneda(meta.moneda).nombre.toLowerCase()}{" "}{tr("· hay")}{" "}{plata(meta.acumulado, meta.moneda)}
      </p>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{signo > 0 ? tr("Guardar") : tr("Sacar")}</button>
    </Modal>
  )
}

function EditorMeta({ meta, alCerrar }: { meta?: Meta; alCerrar: () => void }) {
  const [nombre, setNombre] = useState(meta?.nombre ?? '')
  const monedas = useMonedas()
  const [moneda, setMoneda] = useState<Moneda>(meta?.moneda ?? BASE)
  const [objetivo, setObjetivo] = useState(meta ? deUnidad(meta.objetivo, meta.moneda) : '')
  const [acumulado, setAcumulado] = useState(meta ? deUnidad(meta.acumulado, meta.moneda) : '0')
  const [fecha, setFecha] = useState(meta?.fechaObjetivo ?? '')
  const [icono, setIcono] = useState(meta?.icono ?? 'flower')
  const obj = importeEnUnidades(objetivo, moneda)
  const saldo = importeEnUnidades(acumulado, moneda, true)
  const listo = !!nombre.trim() && obj !== null && saldo !== null && (!fecha || fechaFinancieraValida(fecha))

  async function guardar() {
    if (!listo) return
    try {
    const datos: Meta = {
      id: meta?.id, nombre: nombre.trim(), moneda, objetivo: obj!, acumulado: saldo!,
      fechaObjetivo: fecha || undefined, icono,
    }
    await guardarMeta(datos)
    avisar(meta ? t('Meta guardada.') : t('Meta creada.'), undefined, meta ? 'movimientoEditado' : 'metaCreada')
    alCerrar()
    } catch (e) { avisar(e instanceof Error ? e.message : tr('Revisá los importes, las fechas y las cuentas.')) }
  }

  async function borrar() {
    if (!meta?.id || !confirm(tr("¿Borrar la meta \"{p0}\"?", { p0: meta.nombre }))) return
    await db.metas.delete(meta.id)
    avisar(tr("Meta borrada."))
    alCerrar()
  }

  return (
    <Modal titulo={meta ? tr("Editar meta") : tr("Nueva meta")} alCerrar={alCerrar}>
      <label className="campo">
        <span className="lb">{tr("¿Para qué estás juntando?")}</span>
        <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={tr("Viaje al norte")} autoFocus={!meta} />
      </label>
      <div className="campo">
        <span className="lb">{tr("Moneda")}</span>
        <SelectorMoneda valor={moneda} cambiar={setMoneda} monedas={monedas} />
      </div>
      <div className="grid dos">
        <label className="campo">
          <span className="lb">{tr("¿Cuánto necesitás?")}</span>
          <input type="text" value={objetivo} onChange={(e) => setObjetivo(e.target.value)} placeholder="15000000" inputMode="decimal" />
        </label>
        <label className="campo">
          <span className="lb">{tr("Ya tenés")}</span>
          <input type="text" value={acumulado} onChange={(e) => setAcumulado(e.target.value)} inputMode="decimal" />
        </label>
      </div>
      <label className="campo">
        <span className="lb">{tr("¿Para cuándo? (opcional)")}</span>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>
      <div className="campo">
        <span className="lb">{tr("Ícono")}</span>
        <ElegirIcono valor={icono} cambiar={setIcono} />
      </div>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!listo}>{tr("Guardar")}</button>
      {meta && <button className="btn ancho peligro" onClick={borrar}>{tr("Borrar meta")}</button>}
    </Modal>
  )
}

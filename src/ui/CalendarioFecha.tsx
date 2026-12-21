import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { diaSemana, obtenerLocale, t, useIdioma } from '../i18n'
import { moverMes, nombreMes } from '../datos/moneda'
import { Modal } from './piezas'
import { celdasMes, desdeFechaLocal, fechaEnMes, inicioSemana, moverDia } from './fechasCalendario'
import './calendario-fecha.css'

export function fechaCompleta(fecha: string): string {
  return new Intl.DateTimeFormat(obtenerLocale(), {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(desdeFechaLocal(fecha))
}

export function CalendarioFecha({ fecha, actual, elegir, alCerrar }: {
  fecha: string; actual: string; elegir: (fecha: string) => void; alCerrar: () => void
}) {
  useIdioma()
  const [foco, setFoco] = useState(fecha)
  const mes = foco.slice(0, 7)
  const celdas = celdasMes(mes)
  const botones = useRef(new Map<string, HTMLButtonElement>())
  useEffect(() => {
    const id = requestAnimationFrame(() => botones.current.get(foco)?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(id)
  }, [foco])
  const seleccionar = (valor: string) => { elegir(valor); alCerrar() }
  function teclado(evento: KeyboardEvent<HTMLButtonElement>, valor: string) {
    let destino: string | undefined
    if (evento.key === 'ArrowLeft') destino = moverDia(valor, -1)
    if (evento.key === 'ArrowRight') destino = moverDia(valor, 1)
    if (evento.key === 'ArrowUp') destino = moverDia(valor, -7)
    if (evento.key === 'ArrowDown') destino = moverDia(valor, 7)
    if (evento.key === 'Home') destino = inicioSemana(valor)
    if (evento.key === 'End') destino = moverDia(inicioSemana(valor), 6)
    if (evento.key === 'PageUp' || evento.key === 'PageDown') {
      destino = fechaEnMes(valor, moverMes(mes, (evento.key === 'PageUp' ? -1 : 1) * (evento.shiftKey ? 12 : 1)))
    }
    if (destino) { evento.preventDefault(); setFoco(destino) }
  }
  return <Modal titulo={t('Elegir fecha')} alCerrar={alCerrar} ancho={410}>
    <div className="calendario-fecha">
      <div className="calendario-fecha-mes">
        <button type="button" className="btn" aria-label={t('Mes anterior')} onClick={() => setFoco(fechaEnMes(foco, moverMes(mes, -1)))}>‹</button>
        <strong aria-live="polite">{nombreMes(mes)}</strong>
        <button type="button" className="btn" aria-label={t('Mes siguiente')} onClick={() => setFoco(fechaEnMes(foco, moverMes(mes, 1)))}>›</button>
      </div>
      <p className="calendario-fecha-ayuda">{t('Usá las flechas para recorrer los días y Enter para elegir.')}</p>
      <table role="grid" aria-label={nombreMes(mes)} className="calendario-fecha-dias">
        <thead><tr>{Array.from({ length: 7 }, (_, i) => <th key={i} scope="col" aria-label={diaSemana((i + 1) % 7)}>{diaSemana((i + 1) % 7, true)}</th>)}</tr></thead>
        <tbody>{Array.from({ length: celdas.length / 7 }, (_, fila) => <tr key={fila}>
          {celdas.slice(fila * 7, fila * 7 + 7).map((valor, col) => <td key={valor ?? `v${col}`} role="gridcell" aria-selected={valor ? valor === fecha : undefined}>
            {valor && <button type="button" ref={(nodo) => { if (nodo) botones.current.set(valor, nodo); else botones.current.delete(valor) }}
              tabIndex={valor === foco ? 0 : -1} aria-label={fechaCompleta(valor)} aria-current={valor === actual ? 'date' : undefined}
              className={`${valor === fecha ? 'elegido' : ''} ${valor === actual ? 'hoy' : ''}`}
              onFocus={() => setFoco(valor)} onKeyDown={(evento) => teclado(evento, valor)} onClick={() => seleccionar(valor)}>
              {Number(valor.slice(8))}
            </button>}
          </td>)}
        </tr>)}</tbody>
      </table>
      <button type="button" className="btn ancho" onClick={() => seleccionar(actual)}>{t('Volver a hoy')}</button>
    </div>
  </Modal>
}

import { useEffect, useId, useRef, useState } from 'react'
import { plata } from '../datos/moneda'
import { numero, t, useIdioma } from '../i18n'
import type { SeleccionGastoCategoria } from '../ui/GastosCategoria'
import { NombreCategoria } from '../ui/NombreCategoria'
import { SelectorLila } from '../ui/SelectorLila'
import type { Quien } from '../ui/piezas'
import { NOMBRES } from './elenco'
import { FRASES_GASTOS } from './frasesGastos'
import { RetratoAnimado } from './RetratoAnimado'
import {
  COMPANEROS_GASTOS, contextoDelGasto, elegirReaccionGasto,
  type ReaccionGastoElegida,
} from './reaccionesGastos'
import { TEXTOS_REACCION, textoReaccion } from './textosReaccion'
import { usePausaPersonaje } from './usePausaPersonaje'
import { siguienteTurnoGrupo } from './turnosReaccion'
import './reaccion-gasto.css'

/** Reactions are local presentation state. No account, movement or category is changed. */
export function ReaccionGasto({ seleccion, inicial = 'frieren', animaciones = true }: {
  seleccion: SeleccionGastoCategoria | null
  inicial?: Quien
  animaciones?: boolean
}) {
  const idioma = useIdioma()
  const textos = TEXTOS_REACCION[idioma]
  const id = useId()
  const pausado = usePausaPersonaje(animaciones)
  const [fijo, setFijo] = useState<Quien | undefined>()
  const [reaccion, setReaccion] = useState<ReaccionGastoElegida | null>(null)
  const [pulso, setPulso] = useState(0)
  const memoria = useRef<{ anterior?: ReaccionGastoElegida; ultimas: Partial<Record<Quien, string>> }>({ ultimas: {} })
  const turnos = useRef<Quien[]>([])
  const pedidoAtendido = useRef('')
  const contexto = contextoDelGasto(seleccion?.categoria)
  const pedido = seleccion ? `${seleccion.id}:${seleccion.solicitud}` : ''

  function reaccionar(personaje?: Quien) {
    let elegido = personaje
    if (!elegido) {
      const turno = siguienteTurnoGrupo(turnos.current, memoria.current.anterior?.quien)
      turnos.current = turno.pendientes
      elegido = turno.quien
    } else if (!fijo) {
      // A direct choice counts as that member's turn, while keeping the whole group visible.
      const ronda = turnos.current.length ? turnos.current : [...COMPANEROS_GASTOS]
      turnos.current = ronda.filter(p => p !== elegido)
    }
    const siguiente = elegirReaccionGasto({ contexto, personaje: elegido, ...memoria.current })
    memoria.current = { anterior: siguiente, ultimas: { ...memoria.current.ultimas, [siguiente.quien]: siguiente.fraseId } }
    setReaccion(siguiente)
    setPulso((n) => n + 1)
  }

  useEffect(() => {
    if (!pedido) {
      if (pedidoAtendido.current) {
        pedidoAtendido.current = ''
        setReaccion(null)
      }
      return
    }
    if (pedidoAtendido.current === pedido) return
    pedidoAtendido.current = pedido
    reaccionar(fijo)
  // A new chart selection should react once, never in response to its own state updates.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, contexto, fijo])

  const quien = reaccion?.quien ?? fijo ?? inicial
  const frase = reaccion && FRASES_GASTOS[quien].find((f) => f.id === reaccion.fraseId)?.[idioma]
  const porcentaje = seleccion && Number.isFinite(seleccion.porcentaje) && seleccion.porcentaje >= 0.1 && seleccion.porcentaje <= 100
    ? `${numero(seleccion.porcentaje, { maximumFractionDigits: 1 })} %` : ''

  return <section className={`card reaccion-gasto${fijo ? '' : ' reaccion-gasto-grupo'}`} aria-labelledby={`${id}-titulo`} data-personaje={reaccion || fijo ? quien : undefined} data-modo={fijo ? 'individual' : 'grupo'}>
    {fijo ? <div className="reaccion-gasto-escena" aria-hidden="true">
      <RetratoAnimado key={pulso} quien={quien} tam={192} estado={reaccion?.gesto ?? 'reposo'} pausado={pausado} alternar={false} />
    </div> : <div className="reaccion-gasto-companeros" role="group" aria-label={textos.automatico}>
      {COMPANEROS_GASTOS.map(personaje => {
        const hablando = reaccion?.quien === personaje
        return <button type="button" key={personaje} className={`reaccion-gasto-personaje${hablando ? ' hablando' : ''}`}
          aria-label={t('Escuchar a {nombre}', { nombre: NOMBRES[personaje] })} aria-pressed={hablando}
          aria-describedby={hablando ? `${id}-voz` : undefined} onClick={() => reaccionar(personaje)}>
          <RetratoAnimado key={hablando ? `${personaje}-${pulso}` : personaje} quien={personaje} tam={96}
            estado={hablando ? reaccion.gesto : 'reposo'} pausado={pausado || !hablando} alternar={false} />
          <span className="reaccion-gasto-nombre">{NOMBRES[personaje]}</span>
          {hablando ? <span className="reaccion-gasto-voz" aria-hidden="true">●</span> : null}
        </button>
      })}
    </div>}
    <div className="reaccion-gasto-contenido">
      <p className="finance-eyebrow" id={`${id}-titulo`}>{textos.titulo}</p>
      <div className="reaccion-gasto-frase" aria-live="polite" aria-atomic="true">
        <h3>{reaccion || fijo ? NOMBRES[quien] : textos.automatico}{reaccion ? <span id={`${id}-voz`} className="reaccion-gasto-hablando">{t('Está hablando')}</span> : null}</h3>
        <p>“{frase || textos.inicial}”</p>
      </div>
      {seleccion ? <div className="reaccion-gasto-dato">
        <span>{seleccion.categoria ? <NombreCategoria categoria={seleccion.categoria} /> : textos.sinCategoria}</span>
        <b>{plata(seleccion.monto)}</b>
        <small>{textoReaccion(porcentaje ? textos.proporcion : textos.anotado, { porcentaje, periodo: seleccion.periodo })}</small>
      </div> : <p className="reaccion-gasto-pista">{textos.pista}</p>}
      {!fijo ? <p className="reaccion-gasto-pista">{t('Los seis están aquí. Tocá a uno para escucharlo.')}</p> : null}
      <div className="reaccion-gasto-controles">
        <div className="reaccion-gasto-selector">
          <SelectorLila value={fijo ?? ''} aria-label={textos.grupo} onValueChange={(valor) => {
            const personaje = (valor || undefined) as Quien | undefined
            setFijo(personaje)
            // Reset only the speaking round; the selected category and phrase memory survive.
            turnos.current = []
            reaccionar(personaje)
          }}>
            <option value="">{textos.automatico}</option>
            {COMPANEROS_GASTOS.map((p) => <option key={p} value={p}>{NOMBRES[p]}</option>)}
          </SelectorLila>
        </div>
        <button type="button" className="btn chico" onClick={() => reaccionar(fijo)}>{textos.otro} <span aria-hidden="true">↻</span></button>
      </div>
    </div>
  </section>
}

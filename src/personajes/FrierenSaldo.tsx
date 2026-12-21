import { useRef, useState } from 'react'
import { t } from '../i18n'
import { RetratoAnimado } from './RetratoAnimado'
import { RUTINAS, siguienteGesto, type EstadoAnimacion } from './actuaciones'
import './frieren-saldo.css'

/** Starts with her staff spell; subsequent gestures are available without waiting. */
export function FrierenSaldo({ animaciones = true }: { animaciones?: boolean }) {
  const [gesto, setGesto] = useState<EstadoAnimacion>('magia')
  const [pulso, setPulso] = useState(0)
  const ultimaActuacion = useRef<EstadoAnimacion>('magia')
  return <button type="button" className="frieren-saldo" aria-label={`${t('Otra animación')} · Frieren`}
    title={t('Otra animación')} onClick={() => { setGesto(siguienteGesto(RUTINAS.frieren, ultimaActuacion.current)); setPulso(n => n + 1) }}>
    <RetratoAnimado key={pulso} quien="frieren" tam={192} estado={gesto} pausado={!animaciones} alternar
      onActuacion={actual => { ultimaActuacion.current = actual }} />
    <span className="frieren-saldo-pista" aria-hidden="true">✦ ↻</span>
  </button>
}

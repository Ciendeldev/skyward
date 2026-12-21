import { useEffect, useState } from 'react'
import { useAjustes } from '../datos/consultas'
import { AMBIENTES, type ModoFondo } from './ambientes'
import { fondoPorHora } from './horarioFondo'
import { PaisajeVivo, usePausaPaisaje } from './PaisajeVivo'
import './ambiente-demo.css'

const indicePorHora = () => Math.max(0, AMBIENTES.findIndex(a => a.id === fondoPorHora(new Date().getHours())))

/** Elección aprobada: pradera y cambio según la hora. La URL permite comparar variantes. */
export function AmbienteDemo() {
  const ajustes = useAjustes()
  const parametros = new URLSearchParams(window.location.search)
  const inicial = Math.max(0, AMBIENTES.findIndex(a => a.id === (parametros.get('paisaje') ?? ajustes?.fondoId ?? 'rio-azuluna')))
  const modoUrl = parametros.get('ambiente')
  const modo: ModoFondo = modoUrl === 'rotacion' || modoUrl === 'fijo' || modoUrl === 'hora' ? modoUrl : ajustes?.modoFondo ?? 'hora'
  const pausa = usePausaPaisaje()
  const [escena, setEscena] = useState(() => {
    const activa = modo === 'hora' ? indicePorHora() : inicial
    return { activa, anterior: -1 }
  })
  useEffect(() => {
    document.documentElement.dataset.ambienteDemo = 'true'
    return () => { delete document.documentElement.dataset.ambienteDemo }
  }, [])
  useEffect(() => {
    setEscena(previa => {
      const activa = modo === 'hora' ? indicePorHora() : inicial
      return activa === previa.activa ? previa : { activa, anterior: previa.activa }
    })
  }, [modo, inicial])
  useEffect(() => {
    if (modo === 'fijo') return
    const actualizar = () => {
      if (document.hidden || document.querySelector('[role="dialog"]') || document.activeElement?.matches('input,textarea,[role="combobox"]')) return
      if (modo === 'rotacion' && pausa) return
      setEscena(previa => {
        const activa = modo === 'rotacion' ? (previa.activa + 1) % AMBIENTES.length : indicePorHora()
        return activa === previa.activa ? previa : { activa, anterior: previa.activa }
      })
    }
    const alVolver = () => { if (modo === 'hora') actualizar() }
    document.addEventListener('visibilitychange', alVolver)
    const reloj = window.setInterval(actualizar, modo === 'rotacion' ? 120000 : 30000)
    return () => { window.clearInterval(reloj); document.removeEventListener('visibilitychange', alVolver) }
  }, [modo, pausa])
  useEffect(() => {
    if (escena.anterior < 0) return
    const quitar = window.setTimeout(() => setEscena(previa => ({ ...previa, anterior: -1 })), 1500)
    return () => window.clearTimeout(quitar)
  }, [escena.activa, escena.anterior])
  return <div className="demo-paisajes" aria-hidden="true">{AMBIENTES.map((a, i) => <div key={a.id} data-visible={i === escena.activa}>
    {(i === escena.activa || i === escena.anterior) && <PaisajeVivo id={a.id} imagen={a.imagen} pausado={pausa || ajustes?.fondoAnimado === false || i !== escena.activa} />}
  </div>)}</div>
}

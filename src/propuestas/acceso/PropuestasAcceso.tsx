import { useEffect, useState } from 'react'
import { PantallaAcceso } from '../../acceso/PantallaAcceso'
import { SelectorLila } from '../../ui/SelectorLila'
import type { AmbienteAcceso } from '../../acceso/horarioAcceso'
import { OPCIONES_BIENVENIDA } from './textosAcceso'
import flores from '../fondos/azuluna-pixel-v3.png'
import estrellas from '../fondos/meteoritos-pixel-v3.png'
import './acceso.css'

/** Compara la misma pantalla real; no proporciona onSubmit ni abre bases de datos. */
export function PropuestasAcceso() {
  const [ambiente, setAmbiente] = useState<AmbienteAcceso>('auto')
  const [dispositivo, setDispositivo] = useState<'pc' | 'telefono'>('pc')
  const [bienvenida, setBienvenida] = useState(OPCIONES_BIENVENIDA[0].id)
  useEffect(() => {
    const anterior = document.title
    document.title = 'Skyward · Tu bienvenida'
    return () => { document.title = anterior }
  }, [])
  return <main className="acceso-propuestas">
    <header className="acceso-editor-cab">
      <div><p className="acceso-eyebrow">SKYWARD · TU PUERTA DE ENTRADA</p><h1>Tu bienvenida.</h1><p>Flores de día. Estrellas de noche.</p></div>
      <a href="/?vista=preview">Volver a la app <span aria-hidden="true">↗</span></a>
    </header>
    <div className="acceso-opciones" role="group" aria-label="Horario del fondo">
      <button type="button" aria-pressed={ambiente === 'auto'} onClick={() => setAmbiente('auto')}><span className="acceso-auto" aria-hidden="true">06 / 18</span><span><strong>Según tu hora</strong><small>Día de 06:00 a 18:00 · noche el resto</small></span></button>
      <button type="button" aria-pressed={ambiente === 'dia'} onClick={() => setAmbiente('dia')}><img src={flores} alt="" /><span><strong>Ver de día</strong><small>Flores de azuluna</small></span></button>
      <button type="button" aria-pressed={ambiente === 'noche'} onClick={() => setAmbiente('noche')}><img src={estrellas} alt="" /><span><strong>Ver de noche</strong><small>Bajo las estrellas</small></span></button>
    </div>
    <div className="acceso-herramientas">
      <div role="group" aria-label="Tamaño de la propuesta"><button type="button" aria-pressed={dispositivo === 'pc'} onClick={() => setDispositivo('pc')}>PC</button><button type="button" aria-pressed={dispositivo === 'telefono'} onClick={() => setDispositivo('telefono')}>Teléfono</button></div>
      <label>Bienvenida<SelectorLila aria-label="Mensaje de bienvenida" value={bienvenida} onValueChange={setBienvenida}>{OPCIONES_BIENVENIDA.map(o => <option key={o.id} value={o.id}>{o.textos.es}</option>)}</SelectorLila></label>
      <p>Vista de diseño · usá datos ficticios</p>
    </div>
    <div className="acceso-marco" data-dispositivo={dispositivo}>
      <PantallaAcceso ambiente={ambiente} bienvenida={bienvenida} integrada />
    </div>
    <p className="acceso-notas">El formulario queda centrado en ambos tamaños. Los pétalos y luceros se pueden pausar y respetan la preferencia de movimiento reducido. Esta galería no crea cuentas ni envía correos.</p>
  </main>
}


import { useId, useRef, useState } from 'react'
import { db } from '../datos/db'
import { FONDOS_IDS, type Ajustes, type FondoId } from '../datos/tipos'
import { t } from '../i18n'
import { SelectorLila } from '../ui/SelectorLila'
import { AMBIENTES } from './ambientes'
import './ajustes-fondo.css'

const NUEVOS = ['rio-azuluna', 'lago-estrellas', 'bosque-memorias', 'biblioteca-lluvia'] as const
type PreferenciaFondo = Pick<Ajustes, 'modoFondo' | 'fondoId' | 'fondoAnimado'>

/** Sólo preferencias visuales. Las miniaturas no montan animaciones ni temporizadores. */
export function AjustesFondo({ ajustes }: { ajustes?: Ajustes }) {
  const id = useId()
  const guardando = useRef(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(false)
  const modo = ajustes?.modoFondo ?? 'hora'
  const elegido = ajustes?.fondoId ?? 'rio-azuluna'
  const miniaturas = AMBIENTES.filter(a => (NUEVOS as readonly string[]).includes(a.id))
  const deshabilitado = !ajustes || ocupado

  async function guardar(cambio: PreferenciaFondo) {
    if (!ajustes || guardando.current) return
    guardando.current = true
    setOcupado(true); setError(false)
    const base = db
    try {
      if (await base.ajustes.update(1, cambio) !== 1) throw new Error('Preferencias no disponibles')
    } catch { setError(true) }
    finally { guardando.current = false; setOcupado(false) }
  }

  function fijar(valor: string) {
    if (!(FONDOS_IDS as readonly string[]).includes(valor)) return
    void guardar({ modoFondo: 'fijo', fondoId: valor as FondoId })
  }

  return <div className="ajustes-fondo" role="group" aria-labelledby={`${id}-titulo`} aria-busy={ocupado}>
    <div className="ajustes-fondo-cab">
      <h3 id={`${id}-titulo`}>{t('Paisaje de fondo')}</h3>
      <p className="lb">{t('Un paisaje para acompañar tu diario.')}</p>
    </div>
    <div className="ajustes-fondo-controles">
      <label className="campo">
        <span className="lb">{t('Cómo cambia el fondo')}</span>
        <SelectorLila value={modo} disabled={deshabilitado} onValueChange={valor => {
          if (valor === 'hora' || valor === 'rotacion' || valor === 'fijo') void guardar({ modoFondo: valor })
        }} aria-describedby={`${id}-modo`}>
          <option value="hora">{t('Según la hora')}</option>
          <option value="rotacion">{t('Van cambiando')}</option>
          <option value="fijo">{t('Fijo')}</option>
        </SelectorLila>
      </label>
      <label className="campo">
        <span className="lb">{t('Todos los paisajes')}</span>
        <SelectorLila value={modo === 'fijo' ? elegido : ''} disabled={deshabilitado} onValueChange={fijar}
          placeholder={t('Elegir un paisaje fijo')}>
          {AMBIENTES.map(a => <option key={a.id} value={a.id}>{t(a.nombre)}</option>)}
        </SelectorLila>
      </label>
    </div>
    <p id={`${id}-modo`} className="lb ajustes-fondo-explicacion">
      {modo === 'hora' ? t('El paisaje acompaña la hora de tu dispositivo.')
        : modo === 'rotacion' ? t('Los paisajes van cambiando mientras usás la app.')
        : t('Este paisaje se mantiene hasta que elijas otro.')}
    </p>
    <div className="ajustes-fondo-miniaturas" role="group" aria-label={t('Elegí un paisaje para dejarlo fijo')}>
      {miniaturas.map(a => <button key={a.id} type="button" className="ajustes-fondo-opcion"
        disabled={deshabilitado} aria-pressed={modo === 'fijo' && elegido === a.id}
        onClick={() => fijar(a.id)}>
        <img src={a.imagen} alt="" loading="lazy" decoding="async" width="240" height="135" />
        <span>{t(a.nombre)}</span>
        {modo === 'fijo' && elegido === a.id && <span className="ajustes-fondo-elegido" aria-hidden="true">✓</span>}
      </button>)}
    </div>
    <label className="opcion-check ajustes-fondo-movimiento">
      <input type="checkbox" checked={ajustes?.fondoAnimado !== false} disabled={deshabilitado}
        onChange={e => { void guardar({ fondoAnimado: e.target.checked }) }} />
      <span><b>{t('Animar el fondo')}</b><small>{t('Pausá el paisaje sin detener a los personajes. Se respeta el movimiento reducido de tu dispositivo.')}</small></span>
    </label>
    {error && <p className="ajustes-fondo-error" role="alert">{t('No se pudo guardar el fondo. Volvé a intentarlo.')}</p>}
  </div>
}

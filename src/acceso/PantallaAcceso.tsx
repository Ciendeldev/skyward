import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { LogoFrieren } from '../ui/LogoFrieren'
import { SelectorLila } from '../ui/SelectorLila'
import { usePausaPersonaje } from '../personajes/usePausaPersonaje'
import { FrierenLibro } from './FrierenLibro'
import { useAmbienteAcceso } from './useAmbienteAcceso'
import type { AmbienteAcceso } from './horarioAcceso'
import flores from '../propuestas/fondos/rio-azuluna-pixel-v4.png'
import estrellas from '../propuestas/fondos/lago-estrellas-pixel-v4.png'
import { PaisajeVivo } from '../propuestas/PaisajeVivo'
import { OPCIONES_BIENVENIDA, TEXTOS_ACCESO, TEXTOS_FORMULARIO_ACCESO, type IdiomaAcceso } from '../propuestas/acceso/textosAcceso'
import './pantalla-acceso.css'

export type DatosAcceso = {
  modo: 'entrar' | 'crear' | 'recuperar' | 'actualizar'
  identidad: string
  usuario: string
  clave: string
  idioma: IdiomaAcceso
}
export interface PantallaAccesoProps {
  onSubmit?: (datos: DatosAcceso) => Promise<{ mensaje?: string; error?: string }>
  recuperando?: boolean
  idioma?: IdiomaAcceso
  configuracionPendiente?: boolean
  /** Comparación en la galería; el acceso normal sigue la hora local. */
  ambiente?: AmbienteAcceso
  integrada?: boolean
  bienvenida?: string
}

/** La pantalla no conoce la base local ni el proveedor de identidad. Sin onSubmit es una demostración. */
export function PantallaAcceso({ onSubmit, recuperando = false, idioma: idiomaInicial = 'es', configuracionPendiente = false,
  ambiente = 'auto', integrada = false, bienvenida = OPCIONES_BIENVENIDA[0].id }: PantallaAccesoProps) {
  const [idioma, setIdioma] = useState(idiomaInicial)
  const [tema, setTema] = useState<'claro' | 'sistema' | 'oscuro'>('sistema')
  const [sistemaOscuro, setSistemaOscuro] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const [pantalla, setPantalla] = useState<DatosAcceso['modo']>('entrar')
  const modo = recuperando ? 'actualizar' : pantalla
  const [identidad, setIdentidad] = useState('')
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [secreto, setSecreto] = useState(false)
  const [pendiente, setPendiente] = useState(false)
  const [respuesta, setRespuesta] = useState<{ mensaje?: string; error?: string }>({})
  const [pausaElegida, setPausaElegida] = useState(false)
  const pausado = usePausaPersonaje() || pausaElegida
  const momento = useAmbienteAcceso(ambiente)
  const oscuro = tema === 'oscuro' || tema === 'sistema' && sistemaOscuro
  const formulario = useRef<HTMLFormElement>(null)
  const enviando = useRef(false)
  const montada = useRef(false)
  const solicitud = useRef(0)
  const modoAnterior = useRef(modo)
  const id = useId()
  const textos = TEXTOS_ACCESO[idioma]
  const ui = TEXTOS_FORMULARIO_ACCESO[idioma]
  const saludo = OPCIONES_BIENVENIDA.find(o => o.id === bienvenida)?.textos[idioma] ?? OPCIONES_BIENVENIDA[0].textos[idioma]
  const titulo = secreto ? textos.fraseClave : modo === 'crear' ? textos.bienvenidaRegistro
    : modo === 'recuperar' ? textos.bienvenidaRecuperar : modo === 'actualizar' ? ui.bienvenidaActualizar : saludo
  const accion = modo === 'crear' ? textos.crear : modo === 'recuperar' ? textos.enviarEnlace : modo === 'actualizar' ? ui.actualizar : textos.entrar
  useEffect(() => { setIdioma(idiomaInicial) }, [idiomaInicial])
  useEffect(() => {
    const raiz = document.documentElement
    const anterior = raiz.lang
    raiz.lang = idioma
    return () => { raiz.lang = anterior }
  }, [idioma])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const actualizar = () => setSistemaOscuro(media.matches)
    media.addEventListener('change', actualizar)
    return () => media.removeEventListener('change', actualizar)
  }, [])
  useEffect(() => {
    const raiz = document.documentElement
    const anterior = raiz.dataset.tema
    raiz.dataset.tema = oscuro ? 'oscuro' : 'claro'
    return () => { if (anterior === undefined) delete raiz.dataset.tema; else raiz.dataset.tema = anterior }
  }, [oscuro])
  useEffect(() => {
    // El acceso no hereda una pausa de la cuenta anterior; conserva la preferencia del sistema.
    const raiz = document.documentElement
    const anterior = raiz.dataset.animaciones
    raiz.dataset.animaciones = 'true'
    return () => { if (anterior === undefined) delete raiz.dataset.animaciones; else raiz.dataset.animaciones = anterior }
  }, [])
  useEffect(() => { montada.current = true; return () => { montada.current = false; solicitud.current++ } }, [])
  useEffect(() => {
    if (modoAnterior.current === modo) return
    modoAnterior.current = modo
    solicitud.current++
    enviando.current = false
    setPendiente(false)
    setClave('')
    setVerClave(false)
    setSecreto(false)
    setRespuesta({})
    formulario.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [modo])

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (enviando.current || configuracionPendiente) return
    enviando.current = true
    const turno = ++solicitud.current
    setPendiente(true)
    setSecreto(false)
    setRespuesta({})
    const datos: DatosAcceso = { modo, identidad: modo === 'actualizar' ? '' : identidad.trim(),
      usuario: modo === 'crear' ? usuario.trim() : '', clave: modo === 'recuperar' ? '' : clave, idioma }
    try {
      const resultado = onSubmit ? await onSubmit(datos) : { mensaje: textos.resultado }
      if (!montada.current || turno !== solicitud.current) return
      setRespuesta(resultado.error ? { error: resultado.error } : { mensaje: resultado.mensaje || ui.listo })
      if (!resultado.error) setClave('')
    } catch {
      if (montada.current && turno === solicitud.current) setRespuesta({ error: ui.errorEnvio })
    } finally {
      if (montada.current && turno === solicitud.current) { enviando.current = false; setPendiente(false) }
    }
  }

  return <section className="pantalla-acceso" data-integrada={integrada} data-ambiente={momento} data-tono={oscuro ? 'oscuro' : 'claro'} data-pausa={pausado}
    lang={idioma} aria-labelledby={`${id}-titulo`} style={{ '--paisaje-acceso': `url("${momento === 'dia' ? flores : estrellas}")` } as CSSProperties}>
    <div className="pa-paisaje" aria-hidden="true">
      <PaisajeVivo id={momento === 'dia' ? 'rio-azuluna' : 'lago-estrellas'} imagen={momento === 'dia' ? flores : estrellas} pausado={pausado} />
    </div>
    <header className="pa-cabecera">
      <div className="pa-marca"><LogoFrieren tam={44} /><span><b>Skyward</b><small>{textos.lema}</small></span></div>
      <div className="pa-idioma"><SelectorLila aria-label={textos.idioma} value={idioma} onValueChange={valor => setIdioma(valor as IdiomaAcceso)}>
        <option value="es">Español</option><option value="pt">Português</option><option value="en">English</option><option value="ja">日本語</option>
      </SelectorLila></div>
    </header>
    <div className="pa-centro"><div className="pa-panel">
      <div className="pa-bienvenida"><div className="pa-personaje"><FrierenLibro ocultarOjos={secreto} tam={192} /></div><h1 id={`${id}-titulo`}>{titulo}</h1></div>
      {modo === 'recuperar' && <p className="pa-ayuda">{textos.ayudaRecuperar}</p>}
      {(modo === 'entrar' || modo === 'crear') && <div className="pa-tabs" role="group" aria-label={`${textos.entrar} / ${textos.crear}`}>
        <button type="button" disabled={pendiente} aria-pressed={modo === 'entrar'} onClick={() => setPantalla('entrar')}>{textos.entrar}</button>
        <button type="button" disabled={pendiente} aria-pressed={modo === 'crear'} onClick={() => setPantalla('crear')}>{textos.crear}</button>
      </div>}
      <form ref={formulario} onSubmit={enviar} aria-busy={pendiente}>
        {modo === 'crear' && <div className="pa-campo">
          <label htmlFor={`${id}-usuario`}>{textos.usuario}</label><input id={`${id}-usuario`} name="usuario" value={usuario} onChange={e => setUsuario(e.target.value)}
            autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="tu_nombre" pattern="[a-zA-Z0-9_]{3,32}" minLength={3} maxLength={32}
            aria-describedby={`${id}-ayuda-usuario`} disabled={pendiente} required />
          <p id={`${id}-ayuda-usuario`} className="pa-ayuda">{ui.ayudaUsuario}</p>
        </div>}
        {modo !== 'actualizar' && <div className="pa-campo">
          <label htmlFor={`${id}-identidad`}>{modo === 'entrar' ? textos.correoUsuario : textos.correo}</label>
          <input id={`${id}-identidad`} name="identidad" type={modo === 'entrar' ? 'text' : 'email'} autoComplete={modo === 'entrar' ? 'username' : 'email'}
            autoCapitalize="none" spellCheck={false} value={identidad} onChange={e => setIdentidad(e.target.value)} disabled={pendiente} required />
        </div>}
        {modo !== 'recuperar' && <div className="pa-campo">
          <label htmlFor={`${id}-clave`}>{modo === 'actualizar' ? ui.nuevaClave : textos.clave}</label>
          <div className="pa-clave" onFocusCapture={() => setSecreto(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSecreto(false) }}>
            <input id={`${id}-clave`} name="clave" type={verClave ? 'text' : 'password'} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
              value={clave} onChange={e => setClave(e.target.value)} minLength={modo === 'entrar' ? 1 : 10} disabled={pendiente} required
              aria-describedby={modo !== 'entrar' ? `${id}-ayuda-clave` : undefined} />
            <button type="button" aria-pressed={verClave} aria-controls={`${id}-clave`} disabled={pendiente} onClick={() => setVerClave(v => !v)}>{verClave ? textos.ocultar : textos.mostrar}</button>
          </div>
          {modo !== 'entrar' && <p id={`${id}-ayuda-clave`} className="pa-ayuda">{textos.ayudaClave}</p>}
        </div>}
        {modo === 'entrar' && <button type="button" className="pa-enlace" disabled={pendiente} onClick={() => setPantalla('recuperar')}>{textos.olvidaste}</button>}
        {configuracionPendiente && <p className="pa-respuesta" role="status">{ui.configuracion}</p>}
        <button className="pa-principal" type="submit" disabled={pendiente || configuracionPendiente}>{pendiente ? ui.esperando : accion}</button>
        {modo === 'crear' && <p className="pa-ayuda pa-nota">{textos.notaRegistro}</p>}
        {modo === 'recuperar' && <button type="button" className="pa-enlace pa-volver" disabled={pendiente} onClick={() => setPantalla('entrar')}>{textos.volver}</button>}
      </form>
      {pendiente && <p className="pa-sr" role="status">{ui.esperando}</p>}
      {respuesta.error && <p className="pa-respuesta pa-error" role="alert">{respuesta.error}</p>}
      {respuesta.mensaje && <p className="pa-respuesta" role="status">{respuesta.mensaje}</p>}
      {!onSubmit && !configuracionPendiente && <p className="pa-demo">{textos.demo}</p>}
    </div></div>
    <footer className="pa-pie"><span>{momento === 'dia' ? ui.dia : ui.noche}</span>
      <div className="pa-tema"><SelectorLila aria-label={ui.tema} value={tema} onValueChange={valor => setTema(valor as typeof tema)}>
        <option value="claro">{ui.claro}</option><option value="sistema">{ui.sistema}</option><option value="oscuro">{ui.oscuro}</option>
      </SelectorLila></div><button type="button" aria-pressed={pausaElegida}
      onClick={() => setPausaElegida(v => !v)}>{pausaElegida ? ui.animar : ui.pausar}</button></footer>
  </section>
}

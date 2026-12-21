import { useEffect, useRef, useState } from 'react'
import { CATEGORIAS_PROPUESTAS, PROVEEDORES, TIPOS_PROVEEDOR, type CategoriaPropuesta } from '../catalogos/proveedores'
import { SelectorLila } from '../ui/SelectorLila'
import { IconoPropuesta, FAMILIAS_ICONO, type FamiliaIcono } from './IconosPropuesta'
import { AMBIENTES, type AmbienteId, type ModoFondo } from './ambientes'
import { GaleriaAnimacion, EscenaAnimacion, type PropuestaAnimacionId } from './animacion/GaleriaAnimacion'
import { TONOS } from './frases'
import './propuestas.css'

const CLAVE = 'skyward-propuestas-visuales-v1'
interface Eleccion { catalogoVersion: number; fondo: AmbienteId | ''; modo: ModoFondo; iconos: FamiliaIcono | ''; animacion: PropuestaAnimacionId | ''; tono: string; categorias: string[]; proveedores: string[]; iconosIndividuales: Record<string, FamiliaIcono> }
const VACIA: Eleccion = { catalogoVersion:3, fondo:'pradera', modo:'hora', iconos:'inventario', animacion:'mimico', tono:'', categorias:CATEGORIAS_PROPUESTAS.map(c=>c.id), proveedores:PROVEEDORES.map(p=>p.id), iconosIndividuales:{} }
function leerEleccion(): Eleccion {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Partial<Eleccion> | null
    if (!v || typeof v !== 'object') return VACIA
    return { catalogoVersion:2, fondo:AMBIENTES.some(a => a.id === v.fondo) ? v.fondo! : '', modo:['fijo','rotacion','hora'].includes(v.modo ?? '') ? v.modo! : 'fijo',
      iconos:FAMILIAS_ICONO.some(f => f.id === v.iconos) ? v.iconos! : '', animacion:['tranquila','mimico','magia'].includes(v.animacion ?? '') ? v.animacion! : '',
      tono:TONOS.some(t => t.id === v.tono) ? v.tono! : '', categorias:Array.isArray(v.categorias) ? v.categorias.filter(id => CATEGORIAS_PROPUESTAS.some(c => c.id === id)) : [],
      proveedores:v.catalogoVersion !== 3 ? PROVEEDORES.map(p=>p.id) : Array.isArray(v.proveedores) ? v.proveedores.filter(id => PROVEEDORES.some(p => p.id === id)) : PROVEEDORES.map(p=>p.id),
      iconosIndividuales:Object.fromEntries(Object.entries(v.iconosIndividuales ?? {}).filter(([c,f]) => CATEGORIAS_PROPUESTAS.some(x=>x.id===c) && FAMILIAS_ICONO.some(x=>x.id===f))) }
  } catch { return VACIA }
}
function cambiarElemento(lista:string[], id:string) { return lista.includes(id) ? lista.filter(x=>x!==id) : [...lista,id] }
const normalizar = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()

function MarcoInteractivo({ movil, fondo, modo }: {movil:boolean; fondo:AmbienteId; modo:ModoFondo}) {
  const contenedor = useRef<HTMLDivElement>(null)
  const [espacio,setEspacio] = useState(movil?340:780)
  const ancho = movil ? 390 : 1440, alto = movil ? 844 : 980
  useEffect(() => {
    if (!contenedor.current) return
    const observador = new ResizeObserver(([e]) => setEspacio(e.contentRect.width))
    observador.observe(contenedor.current)
    return () => observador.disconnect()
  }, [])
  const escala = Math.min(1, espacio / ancho)
  const url = `/?demo=skyward-preview-v1&marco=1&paisaje=${fondo}&ambiente=${modo}`
  return <article className={`propuesta-marco ${movil?'marco-movil':'marco-web'}`}>
    <div className="propuesta-marco-cab"><b>{movil?'Teléfono':'Página web'}</b><span>{ancho} × {alto}</span><a href={url} target="_blank" rel="noreferrer">Ampliar ↗</a></div>
    <div ref={contenedor} className="propuesta-marco-espacio"><div className="propuesta-marco-pantalla" style={{width:ancho*escala,height:alto*escala}}>
      <iframe title={`App interactiva en ${movil?'teléfono':'escritorio'} con fondo de prueba`} src={url} loading="lazy" style={{width:ancho,height:alto,transform:`scale(${escala})`}} />
    </div></div>
    <small>Podés tocar, navegar y registrar gastos en la base de ejemplo.</small>
  </article>
}

export function Propuestas() {
  const [eleccion,setEleccion] = useState<Eleccion>(leerEleccion)
  const [fondoVista,setFondoVista] = useState<AmbienteId>(eleccion.fondo || 'pradera')
  const [familiaVista,setFamiliaVista] = useState<FamiliaIcono>(eleccion.iconos || 'inventario')
  const [categoria,setCategoria] = useState('alimentacion')
  const [tipoCategoria,setTipoCategoria] = useState('gasto')
  const [busquedaCategoria,setBusquedaCategoria] = useState('')
  const [busquedaProveedor,setBusquedaProveedor] = useState('')
  const [rubro,setRubro] = useState('todos')
  const [limiteProveedores,setLimiteProveedores] = useState(60)
  const [tonoVista,setTonoVista] = useState(eleccion.tono || 'seco')
  const [frase,setFrase] = useState(0)
  const [pantallas,setPantallas] = useState('ambas')
  const [aviso,setAviso] = useState('')
  const [mostrarResumen,setMostrarResumen] = useState(false)
  const [oscuro,setOscuro] = useState(false)
  const [pausa,setPausa] = useState(false)
  const [ambienteAnimado,setAmbienteAnimado] = useState(0)
  const [movimientoReducido,setMovimientoReducido] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [vistaPreviaAbierta,setVistaPreviaAbierta] = useState(false)
  const actual = CATEGORIAS_PROPUESTAS.find(c=>c.id===categoria)!
  const fondo = AMBIENTES.find(a=>a.id===fondoVista)!
  const tono = TONOS.find(t=>t.id===tonoVista)!
  const actualizar = (cambio:Partial<Eleccion>) => setEleccion(e=>({...e,...cambio}))
  useEffect(() => { document.title = 'Skyward · Elegí tu próxima aventura' }, [])
  useEffect(() => {
    const anterior = document.documentElement.dataset.tema
    document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro'
    return () => { if (anterior) document.documentElement.dataset.tema = anterior; else delete document.documentElement.dataset.tema }
  }, [oscuro])
  useEffect(() => { try {localStorage.setItem(CLAVE,JSON.stringify(eleccion))} catch {setAviso('No se pudo guardar la selección en este navegador. Podés descargarla.')} }, [eleccion])
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)'); const cambio = () => setMovimientoReducido(m.matches)
    m.addEventListener('change',cambio); return()=>m.removeEventListener('change',cambio)
  }, [])
  useEffect(() => {
    if (pausa || movimientoReducido || eleccion.modo==='fijo') return
    const avanzar = () => {
      if (document.hidden) return
      if (eleccion.modo==='rotacion') setAmbienteAnimado(i=>(i+1)%AMBIENTES.length)
      else {const hora=new Date().getHours();setAmbienteAnimado(hora>=6&&hora<16?0:hora>=16&&hora<20?1:2)}
    }
    if (eleccion.modo==='hora') avanzar()
    const reloj=window.setInterval(avanzar,eleccion.modo==='rotacion'?30000:60000)
    return()=>window.clearInterval(reloj)
  }, [eleccion.modo,pausa,movimientoReducido])
  const categorias = CATEGORIAS_PROPUESTAS.filter(c=> c.tipo===tipoCategoria && normalizar(`${c.nombre} ${c.mote} ${c.subcategorias.map(s=>s.nombre).join(' ')}`).includes(normalizar(busquedaCategoria)))
  const proveedores = PROVEEDORES.filter(p=>(rubro==='todos'||p.tipo===rubro) && normalizar(`${p.nombre} ${TIPOS_PROVEEDOR[p.tipo]}`).includes(normalizar(busquedaProveedor)))
  const nombreCategoria = (id:string) => CATEGORIAS_PROPUESTAS.find(c=>c.id===id)?.nombre ?? id
  const contar = (n:number, singular:string, plural:string) => `${n} ${n===1?singular:plural}`
  const resumenTexto = [
    'Mi elección para Skyward',
    `Fondo: ${AMBIENTES.find(a=>a.id===eleccion.fondo)?.nombre || 'Sin elegir'}`,
    `Cambio de fondo: ${eleccion.modo==='fijo'?'Fijo':eleccion.modo==='rotacion'?'Cada 30 segundos':'Según la hora'}`,
    `Íconos: ${FAMILIAS_ICONO.find(f=>f.id===eleccion.iconos)?.nombre || 'Sin elegir'}`,
    `Animación: ${eleccion.animacion || 'Sin elegir'}`,
    `Frases: ${TONOS.find(t=>t.id===eleccion.tono)?.nombre || 'Sin elegir'}`,
    `Categorías: ${eleccion.categorias.map(nombreCategoria).join(', ') || 'Sin elegir'}`,
    `Entidades: ${eleccion.proveedores.map(id=>PROVEEDORES.find(p=>p.id===id)?.nombre).join(', ') || 'Sin elegir'}`,
    `Íconos personalizados: ${Object.entries(eleccion.iconosIndividuales).map(([id,f])=>`${nombreCategoria(id)}: ${FAMILIAS_ICONO.find(x=>x.id===f)?.nombre}`).join('; ') || 'Ninguno'}`,
  ].join('\n')
  const contarElegidos = [!!eleccion.fondo,!!eleccion.iconos,!!eleccion.animacion,!!eleccion.tono].filter(Boolean).length
  const imagenActual = pausa || eleccion.modo==='fijo' ? fondo.imagen : AMBIENTES[ambienteAnimado].imagen
  const elegirCategoria = (c:CategoriaPropuesta) => { setCategoria(c.id) }
  function descargar() {
    const resumen = { version:1, fecha:new Date().toISOString(), estado:'Selección para revisar; no aplicada a las finanzas personales',
      ...eleccion, nombresCategorias:eleccion.categorias.map(nombreCategoria), nombresProveedores:eleccion.proveedores.map(id=>PROVEEDORES.find(p=>p.id===id)?.nombre) }
    const url=URL.createObjectURL(new Blob([JSON.stringify(resumen,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download='skyward-mi-eleccion.json';a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
    setAviso('Se solicitó la descarga. Si el navegador la bloquea, podés copiar tu selección abajo.')
    setMostrarResumen(true)
  }
  return <main className={`propuestas ${oscuro?'propuestas-noche':''}`}>
    <header className="propuestas-cabecera"><a href="#inicio" className="propuestas-marca"><IconoPropuesta categoria="flores" tam={36}/><span>Skyward<small>Tus cuentas, en equilibrio</small></span></a>
      <nav aria-label="Secciones de las propuestas"><a href="#fondos">Ambientes</a><a href="#iconos">Íconos y categorías</a><a href="#companeros">Animaciones</a><a href="#catalogo">Catálogo</a></nav>
      <a href="#eleccion" className="propuesta-enlace-eleccion">Mi elección <span>{contarElegidos}/4</span></a>
    </header>
    <section className="propuestas-hero" id="inicio" style={{backgroundImage:`linear-gradient(90deg,#252239de,#30224166),url("${fondo.imagen}")`}}>
      <div><p className="propuesta-ceja">UN NUEVO CAPÍTULO PARA TU APP</p><h1>Que cada detalle<br/>se sienta parte del viaje.</h1><p>Ambientes de Frieren, categorías que se entienden y una compañera con algo más que un parpadeo. Mirá, probá y elegí tu combinación.</p><a className="propuesta-boton propuesta-claro" href="#fondos">Explorar las propuestas <span>↓</span></a></div>
      <div className="propuestas-hero-nota"><IconoPropuesta categoria="grimorio" tam={42}/><span>Tu cuaderno de decisiones<small>Tu combinación aprobada ya está en la app. Acá podés seguir comparando variantes.</small></span></div>
    </section>
    <div className="propuestas-contenido">
      <section className="propuesta-seccion" id="fondos">
        <div className="propuesta-titulo"><div><p className="propuesta-ceja">01 · EL MUNDO QUE TE RODEA</p><h2>Un lugar al que quieras volver.</h2><p>Seis paisajes pixel art. Los tres nuevos recorren los meteoros, el bosque de Flamme y las flores azules de Himmel. Tocá uno para compararlo con calma.</p></div><button className="propuesta-boton secundaria" aria-pressed={oscuro} onClick={()=>setOscuro(o=>!o)}>{oscuro?'Ver galería clara':'Ver galería oscura'}</button></div>
        <div className="propuestas-fondos">{AMBIENTES.map(a=><article key={a.id} className="propuesta-fondo" data-elegido={eleccion.fondo===a.id}>
          <button className="propuesta-fondo-imagen" onClick={()=>{setFondoVista(a.id);setPausa(true)}} aria-label={`Previsualizar ${a.nombre}`}><img src={a.imagen} alt={a.descripcion} loading="lazy" decoding="async"/><span>{a.letra}</span></button>
          <div><small>{a.subtitulo}</small><h3>{a.nombre}</h3><p>{a.descripcion}</p>{'fuente' in a && <p><a href={a.fuente} target="_blank" rel="noreferrer">Inspiración en el anime ↗</a></p>}<button className="propuesta-boton" aria-pressed={eleccion.fondo===a.id} onClick={()=>{actualizar({fondo:a.id});setFondoVista(a.id);setPausa(true)}}>{eleccion.fondo===a.id?'✓ Fondo elegido':`Elegir fondo ${a.letra}`}</button></div>
        </article>)}</div>
        <div className="propuesta-ambiente-controles"><label className="campo"><span className="lb">Cómo cambia el fondo</span><SelectorLila value={eleccion.modo} onValueChange={m=>{actualizar({modo:m as ModoFondo});setPausa(false);setAmbienteAnimado(AMBIENTES.findIndex(a=>a.id===fondoVista))}}>
          <option value="fijo">Fijo · siempre mi paisaje</option><option value="rotacion">Rotación lenta · cada 30 segundos</option><option value="hora">Según la hora · mañana, tarde y noche</option>
        </SelectorLila></label><button className="propuesta-boton secundaria" aria-pressed={pausa} onClick={()=>setPausa(p=>!p)}>{pausa?'Reanudar ambiente':'Pausar ambiente'}</button><span>La rotación se pausa al ocultar la página y respeta movimiento reducido.</span></div>
        <div className={`propuesta-escenario ${oscuro?'escenario-oscuro':''}`}>
          <div className="propuesta-paisajes" aria-hidden="true">{AMBIENTES.map(a=><div key={a.id} data-visible={a.imagen===imagenActual} style={{backgroundImage:`url("${a.imagen}")`}}/>)}</div>
          <div className="propuesta-muestra-cuentas"><span className="propuesta-ceja">ASÍ RESPIRAN LOS DATOS SOBRE EL PAISAJE</span><h3>Tus cuentas, en equilibrio.</h3><p>Septiembre · muestra visual</p><div className="propuesta-saldo"><span>Disponible</span><strong>₲ 2.280.820</strong><small>Ingresos ₲ 4.800.000 · gastos ₲ 2.350.000</small></div>
            <div className="propuesta-categorias-muestra">{[{id:'alimentacion',nombre:'Supermercado y alimentos',monto:'₲ 720.000',pct:80},{id:'vivienda',nombre:'Alquiler y vivienda',monto:'₲ 600.000',pct:65},{id:'salud',nombre:'Salud y farmacia',monto:'₲ 210.000',pct:30}].map(c=><div key={c.id}><IconoPropuesta categoria={c.id} familia={eleccion.iconosIndividuales[c.id]||familiaVista} tam={38}/><span><b>{CATEGORIAS_PROPUESTAS.find(p=>p.id===c.id)?.mote}</b><small>({c.nombre})</small><i><b style={{width:`${c.pct}%`}}/></i></span><strong>{c.monto}</strong></div>)}</div>
          </div><div className="propuesta-companera-muestra"><div className="propuesta-globo"><span>FRIEREN</span><p>«{tono.frases[frase % tono.frases.length]}»</p><button onClick={()=>setFrase(f=>(f+1)%tono.frases.length)}>Otra frase ↻</button></div><EscenaAnimacion id={eleccion.animacion || 'tranquila'} pausa={pausa}/></div>
        </div>
        <button className="propuesta-boton propuesta-abrir-preview" aria-expanded={vistaPreviaAbierta} onClick={()=>setVistaPreviaAbierta(v=>!v)}>{vistaPreviaAbierta?'Cerrar comparación interactiva':'Probar este fondo en teléfono y página web'} <span>{vistaPreviaAbierta?'−':'+'}</span></button>
        {vistaPreviaAbierta && <div className="propuesta-preview-app"><div className="propuesta-linea"><div><h3>La app real, con datos de ejemplo.</h3><p>Estas vistas incluyen los fondos pixel art, las categorías, los números corregidos y la animación elegida.</p></div><label className="campo"><span className="lb">Dispositivos</span><SelectorLila value={pantallas} onValueChange={setPantallas}><option value="ambas">Ambos</option><option value="telefono">Sólo teléfono</option><option value="web">Sólo web</option></SelectorLila></label></div><div className={`propuesta-marcos marcos-${pantallas}`}>
          {pantallas!=='web'&&<MarcoInteractivo movil fondo={fondoVista} modo={pausa?'fijo':eleccion.modo}/>}{pantallas!=='telefono'&&<MarcoInteractivo movil={false} fondo={fondoVista} modo={pausa?'fijo':eleccion.modo}/>}
        </div></div>}
      </section>
      <div className="propuesta-numeros"><div><p className="propuesta-ceja">NÚMEROS CORREGIDOS</p><p>Un 2 con diagonal clara. Un 8 con dos huecos amplios.</p></div><strong className="numero-pixel">₲ 2.280.820</strong><span className="numero-pixel" style={{fontSize:28}}>222 · 888</span></div>
      <section className="propuesta-seccion" id="iconos">
        <div className="propuesta-titulo"><div><p className="propuesta-ceja">02 · CADA COSA EN SU LUGAR</p><h2>Primero se entiende. Después, encanta.</h2><p>Sólo las categorías llevan un nombre temático primero y su significado entre paréntesis. Compará los tres acabados con cualquier categoría.</p></div><span className="propuesta-contador">25 gastos · 8 ingresos · {CATEGORIAS_PROPUESTAS.reduce((n,c)=>n+c.subcategorias.length,0)} subcategorías</span></div>
        <div className="propuesta-familias">{FAMILIAS_ICONO.map(f=><button key={f.id} className="propuesta-familia" data-elegida={eleccion.iconos===f.id} aria-pressed={eleccion.iconos===f.id} onClick={()=>{setFamiliaVista(f.id);actualizar({iconos:f.id})}}>
          <span>{['alimentacion','vivienda','salud','educacion','viajes'].map(c=><IconoPropuesta key={c} categoria={c} familia={f.id} tam={48}/>)}</span><b>{f.nombre}</b><small>{f.detalle}</small><em>{eleccion.iconos===f.id?'✓ Familia elegida':'Elegir esta familia'}</em>
        </button>)}</div>
        <div className="propuesta-catalogo-categorias"><div className="propuesta-lista-categorias"><div className="propuesta-busqueda"><label><span>Buscar categoría o subcategoría</span><input value={busquedaCategoria} onChange={e=>setBusquedaCategoria(e.target.value)} placeholder="Ej.: farmacia, combustible, cursos…"/></label><SelectorLila aria-label="Tipo de categoría" value={tipoCategoria} onValueChange={t=>{setTipoCategoria(t);setCategoria(CATEGORIAS_PROPUESTAS.find(c=>c.tipo===t)!.id)}}><option value="gasto">Gastos (25)</option><option value="ingreso">Ingresos (8)</option></SelectorLila></div>
          <div className="propuesta-categorias-scroll">{categorias.map(c=><button key={c.id} className="propuesta-categoria" aria-pressed={categoria===c.id} onClick={()=>elegirCategoria(c)}><IconoPropuesta categoria={c.id} familia={eleccion.iconosIndividuales[c.id] || familiaVista} tam={40}/><span><b>{c.mote}</b><small>({c.nombre}) · {c.subcategorias.length} subcategorías</small></span>{eleccion.categorias.includes(c.id)&&<em aria-label="Incluida en mi selección">✓</em>}<span aria-hidden="true">›</span></button>)}{categorias.length===0&&<p className="propuesta-sin-resultados">No hay coincidencias. Probá otro nombre.</p>}</div>
        </div><div className="propuesta-detalle-categoria"><p className="propuesta-ceja">EXPLORAR Y PERSONALIZAR</p><h3>{actual.mote}</h3><p className="propuesta-mote">({actual.nombre})</p><div className="propuesta-opciones-icono">{FAMILIAS_ICONO.map(f=><button key={f.id} aria-label={`${f.nombre} para ${actual.nombre}`} aria-pressed={(eleccion.iconosIndividuales[actual.id]||eleccion.iconos)===f.id} onClick={()=>actualizar({iconosIndividuales:{...eleccion.iconosIndividuales,[actual.id]:f.id}})}><IconoPropuesta categoria={actual.id} familia={f.id} tam={72}/><small>{f.nombre}</small></button>)}</div><h4>Subcategorías concretas</h4><ul className="propuesta-subcategorias">{actual.subcategorias.map(s=><li key={s.id}>{s.nombre}</li>)}</ul>
          <h4>Comercios o plataformas sugeridos</h4><div className="propuesta-chips">{PROVEEDORES.filter(p=>p.categorias.includes(actual.id)).map(p=><button key={p.id} aria-pressed={eleccion.proveedores.includes(p.id)} onClick={()=>actualizar({proveedores:cambiarElemento(eleccion.proveedores,p.id)})}>{p.nombre}{eleccion.proveedores.includes(p.id)?' ✓':' +'}</button>)}{!PROVEEDORES.some(p=>p.categorias.includes(actual.id))&&<p>Podés usar tu comercio habitual. No hace falta una marca predeterminada.</p>}</div>
          <button className="propuesta-boton" aria-pressed={eleccion.categorias.includes(actual.id)} onClick={()=>actualizar({categorias:cambiarElemento(eleccion.categorias,actual.id)})}>{eleccion.categorias.includes(actual.id)?'✓ Incluida en mi selección':'Incluir esta categoría'}</button>
        </div></div>
        <div className="propuesta-linea propuesta-nota"><p>Podés empezar con pocas categorías y activar las demás cuando las necesites. Transferencias, ahorro, préstamos y liquidaciones compartidas tienen su propio flujo: no se suman como consumo.</p><button className="propuesta-boton secundaria" onClick={()=>actualizar({categorias:CATEGORIAS_PROPUESTAS.map(c=>c.id)})}>Seleccionar las 33</button></div>
        <div className="propuesta-reliquias"><span>Motivos del mundo de Frieren<br/><small>Para acompañantes, metas y navegación</small></span>{[{id:'baston',n:'Bastón de Frieren'},{id:'grimorio',n:'Grimorio'},{id:'flores',n:'Flores azules'},{id:'anillo',n:'Anillo de flor'}].map(o=><div key={o.id}><IconoPropuesta categoria={o.id} familia={familiaVista} tam={48}/><small>{o.n}</small></div>)}</div>
      </section>
      <section className="propuesta-seccion" id="companeros"><div className="propuesta-titulo"><div><p className="propuesta-ceja">03 · ALGUIEN QUE VIAJA CON VOS</p><h2>Una acción, una pausa, una reacción.</h2><p>Tres pruebas nuevas de Frieren. Compará la actuación; podés detenerte en cada pose. Hechas con LibreSprite, gratuito.</p></div></div>
        <GaleriaAnimacion seleccion={eleccion.animacion} onElegir={id=>actualizar({animacion:id as PropuestaAnimacionId})}/>
        <div className="propuesta-frases"><div><p className="propuesta-ceja">04 · SU FORMA DE HABLAR</p><h3>Un poco de magia. Bastante humor seco.</h3><p>30 frases originales para esta app, inspiradas en los personajes. No son citas del anime.</p><div className="propuesta-tonos">{TONOS.map(t=><button key={t.id} aria-pressed={tonoVista===t.id} onClick={()=>{setTonoVista(t.id);setFrase(0)}}><b>{t.nombre}</b><small>{t.detalle}</small></button>)}</div></div><div className="propuesta-frase-preview"><span>FRIEREN · {tono.nombre}</span><blockquote>«{tono.frases[frase % tono.frases.length]}»</blockquote><small>{frase%10+1} de 10 en este tono</small><div><button className="propuesta-boton secundaria" onClick={()=>setFrase(f=>(f+1)%10)}>Otra frase ↻</button><button className="propuesta-boton" aria-pressed={eleccion.tono===tonoVista} onClick={()=>actualizar({tono:tonoVista})}>{eleccion.tono===tonoVista?'✓ Tono elegido':'Elegir este tono'}</button></div></div></div>
        <p className="propuesta-nota">Las frases acompañan momentos concretos: entrada, pausa, registro y meta cumplida. Sin tapar importes ni aparecer encima de un formulario. La frecuencia y el silencio serán configurables.</p>
      </section>
      <section className="propuesta-seccion" id="catalogo"><div className="propuesta-titulo"><div><p className="propuesta-ceja">05 · TU VIDA REAL, EN PARAGUAY</p><h2>Elegí lo que realmente usás.</h2><p>{PROVEEDORES.length} opciones y referencias documentadas. Todas incluidas en tu selección inicial; podés buscarlas por nombre o tipo.</p></div><span className="propuesta-contador">Revisado · 19 sep 2026</span></div>
        <div className="propuesta-catalogo-total"><button className="propuesta-boton" onClick={()=>actualizar({proveedores:PROVEEDORES.map(p=>p.id)})}>Incluir todas las opciones ({PROVEEDORES.length})</button><span>{eleccion.proveedores.length} incluidas · bancos, tarjetas, cooperativas, salud y comercios</span></div><div className="propuesta-proveedores-filtros"><label><span>Buscar banco, comercio o plataforma</span><input placeholder="Ej.: Itaú, Punto Farma, Netflix…" value={busquedaProveedor} onChange={e=>{setBusquedaProveedor(e.target.value);setLimiteProveedores(60)}}/></label><label className="campo"><span className="lb">Tipo de entidad</span><SelectorLila value={rubro} onValueChange={r=>{setRubro(r);setLimiteProveedores(60)}}><option value="todos">Todos los rubros</option>{Object.entries(TIPOS_PROVEEDOR).map(([id,n])=><option key={id} value={id}>{n}</option>)}</SelectorLila></label><span>{proveedores.length} opciones</span></div>
        <div className="propuesta-proveedores">{proveedores.slice(0,limiteProveedores).map(p=><article key={p.id} data-elegido={eleccion.proveedores.includes(p.id)}><IconoPropuesta categoria={p.categorias[0]||'banco'} familia={familiaVista} tam={36}/><div><b>{p.nombre}</b><small>{TIPOS_PROVEEDOR[p.tipo]}{p.categorias.length ? (normalizar(TIPOS_PROVEEDOR[p.tipo])===normalizar(nombreCategoria(p.categorias[0]))?'':` · ${nombreCategoria(p.categorias[0])}`) : ' · para tus cuentas'}</small><a href={p.url} target="_blank" rel="noreferrer">Consultar fuente oficial ↗</a>{p.registro && <small className={`proveedor-evidencia ${p.verificado?'':'proveedor-pendiente'}`}>{p.verificado ? p.registro : `Referencia histórica · ${p.registro}`}</small>}{p.cobertura&&<small className="proveedor-evidencia">{p.cobertura}</small>}</div><button aria-label={`${eleccion.proveedores.includes(p.id)?'Quitar':'Elegir'} ${p.nombre}`} aria-pressed={eleccion.proveedores.includes(p.id)} onClick={()=>actualizar({proveedores:cambiarElemento(eleccion.proveedores,p.id)})}>{eleccion.proveedores.includes(p.id)?'✓':'+'}</button></article>)}{proveedores.length===0&&<p>No encontré ese nombre en esta selección. La app debe permitir agregar tu propio comercio.</p>}</div>
        {proveedores.length>limiteProveedores&&<button className="propuesta-boton secundaria" onClick={()=>setLimiteProveedores(l=>l+60)}>Mostrar más opciones ({limiteProveedores} de {proveedores.length})</button>}
        <p className="propuesta-nota">Incluye las nóminas bancarias y de aseguradoras del BCP, productos con fuente del emisor y referencias de salud e INCOOP. Las referencias históricas están señaladas y no acreditan una oferta o habilitación vigente. Podés escribir cualquier entidad que falte; no hay un padrón único de todos los comercios y productos del país. Los símbolos ilustran el rubro, no son logotipos de las marcas.</p>
      </section>
      <section className="propuesta-resumen" id="eleccion"><div><p className="propuesta-ceja">TU COMBINACIÓN</p><h2>Tu combinación, reunida.</h2><p>Tu combinación aprobada ya se integró. Los cambios que pruebes acá quedan guardados como propuestas en este navegador.</p></div><dl>
        <div><dt>Fondo</dt><dd>{AMBIENTES.find(a=>a.id===eleccion.fondo)?.nombre||'Sin elegir'} · {eleccion.modo==='fijo'?'fijo':eleccion.modo==='rotacion'?'rotación':'según la hora'}</dd></div><div><dt>Íconos</dt><dd>{FAMILIAS_ICONO.find(f=>f.id===eleccion.iconos)?.nombre||'Sin elegir'}</dd></div><div><dt>Animación</dt><dd>{eleccion.animacion==='tranquila'?'Compañera tranquila':eleccion.animacion==='mimico'?'Comedia chibi':eleccion.animacion==='magia'?'Magia delicada':'Sin elegir'}</dd></div><div><dt>Frases</dt><dd>{TONOS.find(t=>t.id===eleccion.tono)?.nombre||'Sin elegir'}</dd></div><div><dt>Configuración</dt><dd>{contar(eleccion.categorias.length,'categoría','categorías')} · {contar(eleccion.proveedores.length,'entidad','entidades')} · {contar(Object.keys(eleccion.iconosIndividuales).length,'ícono personalizado','íconos personalizados')}</dd></div>
      </dl><div className="propuesta-resumen-acciones"><button className="propuesta-boton" aria-expanded={mostrarResumen} onClick={()=>setMostrarResumen(v=>!v)}>Ver selección para copiar</button><button className="propuesta-boton secundaria" onClick={descargar}>Descargar elección ↓</button><a href="/?vista=preview" className="propuesta-boton secundaria">Abrir app actual ↗</a><p role="status">{aviso || 'Esta galería guarda propuestas; tus cuentas y movimientos se conservan.'}</p></div>
      {mostrarResumen&&<label className="propuesta-resumen-copiable"><span>Tu selección · seleccioná el texto para copiarlo y enviármelo</span><textarea readOnly value={resumenTexto} rows={11} onFocus={e=>e.currentTarget.select()} /></label>}</section>
      <footer className="propuesta-fuentes"><p>Referencias de arte y motivos: <a href="https://frieren-anime.jp/special/gallery/" target="_blank" rel="noreferrer">galería oficial de Frieren</a>, <a href="https://frieren-anime.jp/news/929/" target="_blank" rel="noreferrer">dirección de ambientes</a>, <a href="https://frieren-anime.jp/goods/sundries/5536/" target="_blank" rel="noreferrer">anillo de flor</a>. Ilustraciones e íconos nuevos para esta propuesta; no son recursos oficiales.</p><p>Skyward · tus cuentas, en equilibrio.</p></footer>
    </div>
  </main>
}

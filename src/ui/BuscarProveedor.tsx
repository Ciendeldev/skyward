import { useRef, useState } from 'react'
import { PROVEEDORES, TIPOS_PROVEEDOR, type ProveedorCatalogo } from '../catalogos/proveedores'
import { t } from '../i18n'
import { SelectorLila } from './SelectorLila'
import './buscar-proveedor.css'

const FINANCIEROS = new Set(['banco','financiera','billetera','tarjeta_prepago','tarjeta_debito','tarjeta_credito','cooperativa'])
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Elegir una sugerencia sólo completa el nombre; no abre productos ni registra dinero. */
export function BuscarProveedor({ cuentas = false, alElegir }: { cuentas?: boolean; alElegir: (proveedor: ProveedorCatalogo) => void }) {
  const [busqueda, setBusqueda] = useState('')
  const [tipo, setTipo] = useState('todos')
  const [limite, setLimite] = useState(30)
  const contenedor = useRef<HTMLDetailsElement>(null)
  const disponibles = PROVEEDORES.filter(p => !cuentas || (FINANCIEROS.has(p.tipo) && p.verificado))
  const rubros = [...new Set(disponibles.map(p => p.tipo))]
  const encontrados = disponibles.filter(p => (tipo === 'todos' || p.tipo === tipo) && normalizar(`${p.nombre} ${TIPOS_PROVEEDOR[p.tipo]}`).includes(normalizar(busqueda)))
  return <details className="buscar-proveedor" ref={contenedor}>
    <summary>{t(cuentas ? 'Buscar banco, tarjeta o billetera' : 'Buscar en el catálogo de Paraguay')}</summary>
    <div className="buscar-proveedor-filtros">
      <label className="campo"><span className="lb">{t('Buscar por nombre')}</span><input type="search" value={busqueda} onChange={e=>{setBusqueda(e.target.value);setLimite(30)}} placeholder={cuentas ? 'Eko, Wally, Itaú…' : 'IPS, Asismed, Punto Farma…'} /></label>
      <label className="campo"><span className="lb">{t('Tipo de entidad')}</span><SelectorLila value={tipo} onValueChange={v=>{setTipo(v);setLimite(30)}}><option value="todos">{t('Todos los rubros')}</option>{rubros.map(r=><option key={r} value={r}>{t(TIPOS_PROVEEDOR[r])}</option>)}</SelectorLila></label>
    </div>
    <p className="lb" role="status">{t('{n} opciones disponibles', {n:encontrados.length})}</p>
    <div className="buscar-proveedor-resultados">
      {encontrados.slice(0,limite).map(p=><button type="button" key={p.id} onClick={()=>{alElegir(p);if(contenedor.current){contenedor.current.open=false;contenedor.current.querySelector('summary')?.focus()}}}>
        <span><b>{p.nombre}</b><small>{t(TIPOS_PROVEEDOR[p.tipo])}{!p.verificado && ` · ${t('Referencia histórica; consultar vigencia')}`}</small></span><span aria-hidden="true">＋</span>
      </button>)}
    </div>
    {encontrados.length > limite && <button type="button" className="btn" onClick={()=>setLimite(n=>n+30)}>{t('Mostrar más opciones')}</button>}
    <p className="lb">{t('También podés escribir el nombre de una entidad que no figure.')}</p>
  </details>
}

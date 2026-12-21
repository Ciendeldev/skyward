import { useIdioma } from '../i18n'
import { descripcionCategoria, tituloCategoria, type DatosNombreCategoria } from './nombresCategorias'
import './nombre-categoria.css'

/** Display only: thematic title first, localized everyday meaning underneath. */
export function NombreCategoria({ categoria, className = '' }: {
  categoria: DatosNombreCategoria
  className?: string
}) {
  useIdioma()
  const descripcion = descripcionCategoria(categoria)
  return <span className={`nombre-categoria ${className}`}>
    <b className="nombre-categoria-titulo">{tituloCategoria(categoria)}</b>
    {descripcion && <small className="nombre-categoria-significado">({descripcion})</small>}
  </span>
}

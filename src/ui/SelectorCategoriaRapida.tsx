import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Categoria, Movimiento } from '../datos/tipos'
import { hoy, sumarDias } from '../datos/moneda'
import { t, useIdioma } from '../i18n'
import { NombreCategoria } from './NombreCategoria'
import { etiquetaCategoria } from './nombresCategorias'
import { Icono } from './piezas'
import { buscarCategorias, raizCategoria, seleccionarCategoriasRapidas } from './categoriasRapidas'

export function SelectorCategoriaRapida({ categorias, movimientos, tipo, valor, cambiar }: {
  categorias: Categoria[]; movimientos: Movimiento[]; tipo: Categoria['tipo']
  valor: number | null; cambiar: (id: number) => void
}) {
  const idioma = useIdioma()
  const id = useId()
  const [todas, setTodas] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [subcategorias, setSubcategorias] = useState(false)
  const botonTodas = useRef<HTMLButtonElement>(null)
  const campoBusqueda = useRef<HTMLInputElement>(null)
  const restaurar = useRef(false)
  const actual = categorias.find(c => c.id === valor)
  const madre = raizCategoria(valor, categorias)
  const fechaHoy = hoy()
  const rapidas = useMemo(() => seleccionarCategoriasRapidas({ categorias, movimientos, tipo,
    seleccionId: valor, desde: sumarDias(fechaHoy, -90), hasta: fechaHoy }), [categorias, movimientos, tipo, valor, fechaHoy])
  const encontradas = useMemo(() => buscarCategorias({ categorias, tipo, consulta: busqueda,
    seleccionId: valor, etiqueta: etiquetaCategoria }), [categorias, tipo, busqueda, valor, idioma])
  const hijas = categorias.filter(c => c.padreId === madre?.id && c.padreId !== undefined && (!c.archivada || c.id === valor))

  useEffect(() => {
    if (todas) campoBusqueda.current?.focus()
    else if (restaurar.current) { botonTodas.current?.focus({ preventScroll: true }); restaurar.current = false }
  }, [todas])

  function cerrar() { restaurar.current = true; setTodas(false); setBusqueda('') }
  function elegir(c: Categoria) {
    // Tocar el padre seleccionado no elimina una subcategoría existente; «General» sí lo permite.
    if (c.id !== madre?.id || !actual?.padreId) cambiar(c.id!)
    setSubcategorias(false)
    if (todas) cerrar()
  }

  return <section className="categoria-rapida" aria-labelledby={`${id}-titulo`}>
    <div className="categoria-rapida-cab">
      <span className="lb" id={`${id}-titulo`}>{t('Categoría')}</span>
      <button ref={botonTodas} type="button" className="btn chico" aria-expanded={todas} aria-controls={`${id}-catalogo`}
        onClick={() => todas ? cerrar() : setTodas(true)}>{t(todas ? 'Cerrar búsqueda' : 'Todas las categorías')}</button>
    </div>
    {todas ? <div className="categoria-catalogo" id={`${id}-catalogo`}>
      <label className="campo">
        <span className="lb">{t('Buscar categoría o subcategoría')}</span>
        <input ref={campoBusqueda} type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)}
          placeholder={t('Nombre o significado')} autoComplete="off" />
      </label>
      <div className="categoria-resultados">
        {encontradas.map(c => <button key={c.id} type="button" className={`categoria-resultado ${c.id === valor ? 'on' : ''}`}
          aria-pressed={c.id === valor} onClick={() => elegir(c)}>
          <Icono nombre={c.icono} tam={24} /><span><NombreCategoria categoria={c} />
            {c.padreId && <small className="categoria-padre">{etiquetaCategoria(raizCategoria(c.id!, categorias) ?? c)}</small>}
            {c.archivada && <small>{t('Archivada')}</small>}
          </span>
        </button>)}
        {encontradas.length === 0 && <p role="status" className="lb">{t('No se encontraron categorías.')}</p>}
      </div>
    </div> : <div className="categorias-rapidas">
      {rapidas.map(c => <button key={c.id} type="button" className={`categoria-rapida-boton ${madre?.id === c.id ? 'on' : ''}`}
        aria-pressed={madre?.id === c.id} onClick={() => elegir(c)}>
        <Icono nombre={c.icono} tam={24} /><NombreCategoria categoria={c} />
        {c.archivada && <small>{t('Archivada')}</small>}
      </button>)}
      {rapidas.length === 0 && <p className="lb">{t('No hay categorías disponibles.')}</p>}
    </div>}
    {!todas && madre && hijas.length > 0 && <div className="categoria-subseleccion">
      <button type="button" className="categoria-subabrir" aria-expanded={subcategorias} aria-controls={`${id}-hijas`}
        onClick={() => setSubcategorias(!subcategorias)}>
        <span>{actual?.padreId ? <NombreCategoria categoria={actual} /> : t('Agregar subcategoría (opcional)')}</span>
        <span aria-hidden="true">{subcategorias ? '−' : '+'}</span>
      </button>
      {subcategorias && <div className="categoria-hijas" id={`${id}-hijas`}>
        <button type="button" className={`chip ${valor === madre.id ? 'on' : ''}`} aria-pressed={valor === madre.id}
          onClick={() => { cambiar(madre.id!); setSubcategorias(false) }}>{t('General')}</button>
        {hijas.map(c => <button key={c.id} type="button" className={`chip ${valor === c.id ? 'on' : ''}`} aria-pressed={valor === c.id}
          onClick={() => { cambiar(c.id!); setSubcategorias(false) }}><NombreCategoria categoria={c} />{c.archivada && <small>{t('Archivada')}</small>}</button>)}
      </div>}
    </div>}
  </section>
}

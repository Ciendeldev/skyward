import { etiquetaCategoria } from '../ui/nombresCategorias'
import { NombreCategoria } from '../ui/NombreCategoria'
import { SelectorLila } from '../ui/SelectorLila'
import { t as tr } from '../i18n'
import { useState } from 'react'
import { db } from '../datos/db'
import { useCategorias } from '../datos/consultas'
import { interpretarMonto, plata } from '../datos/moneda'
import type { Categoria } from '../datos/tipos'
import { avisar } from '../ui/avisos'
import { ElegirIcono, Icono, Modal } from '../ui/piezas'

/** Lista de categorías para crear, renombrar, anidar y archivar. */
export function Categorias({ alCerrar }: { alCerrar: () => void }) {
  const categorias = useCategorias()
  const [tipo, setTipo] = useState<'gasto' | 'ingreso'>('gasto')
  const [editando, setEditando] = useState<Partial<Categoria> | null>(null)
  const [verArchivadas, setVerArchivadas] = useState(false)

  const visibles = categorias.filter((c) => c.tipo === tipo && (verArchivadas || !c.archivada))
  const madres = visibles.filter((c) => !c.padreId)

  if (editando) {
    return <EditorCategoria cat={editando} alCerrar={() => setEditando(null)} />
  }

  return (
    <Modal titulo={tr("Categorías")} alCerrar={alCerrar} ancho={520}>
      <div className="botones segmentos">
        <button className={`btn gasto ${tipo === 'gasto' ? 'on' : ''}`} onClick={() => setTipo('gasto')}>{tr("Gastos")}</button>
        <button className={`btn ingreso ${tipo === 'ingreso' ? 'on' : ''}`} onClick={() => setTipo('ingreso')}>{tr("Ingresos")}</button>
      </div>
      <div className="rows">
        {madres.map((m) => (
          <div key={m.id}>
            <FilaCategoria c={m} editar={() => setEditando(m)} />
            {visibles.filter((h) => h.padreId === m.id).map((h) => (
              <FilaCategoria key={h.id} c={h} hija editar={() => setEditando(h)} />
            ))}
            <button className="btn chico sub-nueva"
                    onClick={() => setEditando({ tipo, padreId: m.id, icono: m.icono, limite: 0 })}>
              <span>{tr("+ subcategoría de")}</span>{" "}<NombreCategoria categoria={m} />
            </button>
          </div>
        ))}
      </div>
      <button className="btn fuerte ancho" onClick={() => setEditando({ tipo, icono: 'sparkle', limite: 0 })}>{tr("Nueva categoría")}</button>
      <label className="check">
        <input type="checkbox" checked={verArchivadas} onChange={(e) => setVerArchivadas(e.target.checked)} />{tr("Mostrar archivadas")}</label>
    </Modal>
  )
}

function FilaCategoria({ c, hija, editar }: { c: Categoria; hija?: boolean; editar: () => void }) {
  return (
    <div className={`row tocable ${hija ? 'hija' : ''} ${c.archivada ? 'apagada' : ''}`} onClick={editar}
         role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') editar() }}>
      <span className="ico"><Icono nombre={c.icono} /></span>
      <span className="nm">
        <NombreCategoria categoria={c} />
        {c.archivada && <span>{tr(" · archivada")}</span>}
      </span>
      {c.limite > 0 && <span className="amt">{plata(c.limite).replace('Gs. ', '')}</span>}
    </div>
  )
}

function EditorCategoria({ cat, alCerrar }: { cat: Partial<Categoria>; alCerrar: () => void }) {
  const categorias = useCategorias()
  const [mote, setMote] = useState(cat.mote ?? '')
  const [nombre, setNombre] = useState(cat.nombre ?? '')
  const [icono, setIcono] = useState(cat.icono ?? 'sparkle')
  const [padreId, setPadreId] = useState(cat.padreId ?? 0)
  const [limite, setLimite] = useState(cat.limite ? String(cat.limite) : '')
  const tipo = cat.tipo ?? 'gasto'
  const tieneHijas = !!cat.id && categorias.some((c) => c.padreId === cat.id)
  const posiblesMadres = categorias.filter((c) => c.tipo === tipo && !c.padreId && c.id !== cat.id && !c.archivada)

  async function guardar() {
    if (!mote.trim()) return
    const datos = {
      mote: mote.trim(),
      nombre: nombre.trim() || mote.trim(),
      icono,
      tipo,
      padreId: padreId || undefined,
      limite: !padreId && tipo === 'gasto' ? interpretarMonto(limite) ?? 0 : 0,
    }
    if (cat.id) await db.categorias.update(cat.id, datos)
    else await db.categorias.add({ ...datos, orden: categorias.length + 1 })
    avisar(cat.id ? tr("Categoría guardada.") : tr("Categoría creada."))
    alCerrar()
  }

  async function archivar() {
    if (!cat.id) return
    await db.categorias.update(cat.id, { archivada: !cat.archivada })
    avisar(cat.archivada ? tr("De vuelta.") : tr("Archivada: ya no aparece al cargar, pero sus movimientos quedan."))
    alCerrar()
  }

  async function borrar() {
    if (!cat.id) return
    const usos = await db.movimientos.where('categoriaId').equals(cat.id).count()
      + await db.rituales.filter((r) => r.categoriaId === cat.id).count()
    if (usos > 0 || tieneHijas) {
      avisar(tieneHijas ? tr("Tiene subcategorías: borralas o movelas primero.") : tr("Se usa en {p0} movimientos. Archivala en vez de borrarla.", { p0: usos }))
      return
    }
    if (!confirm(tr("¿Borrar \"{p0}\"?", { p0: cat.mote ?? '' }))) return
    await db.categorias.delete(cat.id)
    avisar(tr("Categoría borrada."))
    alCerrar()
  }

  return (
    <Modal titulo={cat.id ? tr("Editar categoría") : padreId ? tr("Nueva subcategoría") : tr("Nueva categoría")} alCerrar={alCerrar}>
      <label className="campo">
        <span className="lb">{tr("Nombre en Skyward (el que se ve grande)")}</span>
        <input type="text" value={mote} onChange={(e) => setMote(e.target.value)} placeholder={tr("Provisiones, Pociones, Taberna")} autoFocus />
      </label>
      <label className="campo">
        <span className="lb">{tr("Nombre común")}</span>
        <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={tr("Comida y súper")} />
      </label>
      {!tieneHijas && (
        <label className="campo">
          <span className="lb">{tr("Dentro de")}</span>
          <SelectorLila value={padreId} onValueChange={(e) => setPadreId(Number(e))}>
            <option value={0}>{tr("Ninguna (es una categoría principal)")}</option>
            {posiblesMadres.map((m) => <option key={m.id} value={m.id}>{etiquetaCategoria(m)}</option>)}
          </SelectorLila>
        </label>
      )}
      {!padreId && tipo === 'gasto' && (
        <label className="campo">
          <span className="lb">{tr("Presupuesto mensual en Gs. (vacío = sin límite)")}</span>
          <input type="text" value={limite} onChange={(e) => setLimite(e.target.value)} inputMode="numeric" />
        </label>
      )}
      <div className="campo">
        <span className="lb">{tr("Ícono")}</span>
        <ElegirIcono valor={icono} cambiar={setIcono} />
      </div>
      <button className="btn fuerte ancho" onClick={guardar} disabled={!mote.trim()}>{tr("Guardar")}</button>
      {cat.id && (
        <div className="botones">
          <button className="btn" style={{ flex: 1 }} onClick={archivar}>{cat.archivada ? tr("Desarchivar") : tr("Archivar")}</button>
          <button className="btn peligro" style={{ flex: 1 }} onClick={borrar}>{tr("Borrar")}</button>
        </div>
      )}
    </Modal>
  )
}

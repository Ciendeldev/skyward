import { etiquetaCategoria } from '../ui/nombresCategorias'
import { NombreCategoria } from '../ui/NombreCategoria'
import { t as tr } from '../i18n'
import { useMemo, useState } from 'react'
import { db } from '../datos/db'
import { resumir, useCategorias, useMovimientos } from '../datos/consultas'
import { diasDelMes, hoy, interpretarMonto, mesActual, plata, plataCorta } from '../datos/moneda'
import { BarraMana, Charla, Icono, SelectorMes } from '../ui/piezas'
import { Categorias } from './Categorias'
import { avisar } from '../ui/avisos'

export function Vorrat({ mes, setMes }: { mes: string; setMes: (m: string) => void }) {
  const categorias = useCategorias()
  const movs = useMovimientos(mes)
  const resumen = useMemo(() => resumir(movs, categorias), [movs, categorias])
  const [editando, setEditando] = useState<number | null>(null)
  const [valor, setValor] = useState('')
  const [administrar, setAdministrar] = useState(false)

  const gastos = categorias.filter((c) => c.tipo === 'gasto' && !c.padreId && !c.archivada)
  const conLimite = gastos.filter(c => c.limite > 0)
  const totalLimite = conLimite.reduce((s, c) => s + c.limite, 0)
  const totalUsado = conLimite.reduce((s, c) => s + (resumen.porCategoria.get(c.id!) ?? 0), 0)

  // A mitad de mes, lo gastado hasta hoy estirado a todo el mes.
  const esEsteMes = mes === mesActual()
  const diaHoy = Number(hoy().slice(8, 10))
  const factor = esEsteMes && diaHoy < diasDelMes(mes) ? diasDelMes(mes) / Math.max(diaHoy, 1) : 1
  const proyectado = Math.round(totalUsado * factor)
  const seVaAPasar = esEsteMes && totalLimite > 0 && proyectado > totalLimite && totalUsado <= totalLimite

  async function guardarLimite(id: number) {
    const n = interpretarMonto(valor)
    if (n === null || !Number.isSafeInteger(Math.round(n)) || (n > 0 && Math.round(n) === 0)) {
      avisar(tr('Monto inválido. Revisá los separadores.')); return
    }
    await db.categorias.update(id, { limite: Math.round(n) })
    setEditando(null)
  }

  const cara = totalUsado > totalLimite ? 'pout' : seVaAPasar ? 'cold' : 'neutral'
  const frase = totalLimite === 0
    ? tr('Elegí un límite para empezar. Todavía no hay un presupuesto que superar.')
    : totalUsado > totalLimite
    ? tr('Se pasó del total del mes. No hace falta que me lo explique, pero anótelo.')
    : seVaAPasar
      ? tr('A este ritmo termina el mes en {proyectado}. El límite es {limite}. Todavía está a tiempo.', { proyectado: plata(proyectado), limite: plata(totalLimite) })
      : tr('A cada categoría le toca un límite. Cuando el sobre se vacía, se vacía.')

  return (
    <>
      <div className="hoja-cab">
        <h1>{tr('Presupuestos')}</h1>
        <div className="botones" style={{ alignItems: 'center' }}>
          <span className={`pill ${totalUsado > totalLimite ? 'er' : 'li'}`}>
            {totalLimite > 0 ? <>{plataCorta(totalUsado)}{" "}{tr("de")}{" "}{plataCorta(totalLimite)}</> : tr('Sin límites definidos')}
          </span>
          <button className="btn chico" onClick={() => setAdministrar(true)}>{tr("Categorías")}</button>
          <SelectorMes mes={mes} cambiar={setMes} />
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Charla quien="fern" cara={cara} nombre="Fern" rol={tr("la disciplina")}>“{frase}”</Charla>
      </div>

      <div className="grid g2">
        {gastos.map((c) => {
          const usado = resumen.porCategoria.get(c.id!) ?? 0
          const pct = c.limite > 0 ? Math.round((usado / c.limite) * 100) : 0
          const va = Math.round(usado * factor)
          const hijas = categorias
            .filter((h) => h.padreId === c.id)
            .map((h) => ({ h, total: resumen.porSubcategoria.get(h.id!) ?? 0 }))
            .filter((x) => x.total > 0)
          const general = resumen.porSubcategoria.get(c.id!) ?? 0
          return (
            <div className="card" key={c.id}>
              <div className="mana">
                <div className="mana-top">
                  <span className="l"><Icono nombre={c.icono} tam={20} /> <NombreCategoria categoria={c} /></span>
                  {c.limite > 0 && (
                    <span className={`pill ${pct > 100 ? 'er' : pct >= 85 ? 'wr' : 'ok'}`}>{pct} %</span>
                  )}
                </div>
                <BarraMana usado={usado} limite={c.limite} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <span className="lb">
                    {c.limite > 0 && esEsteMes && va > c.limite && usado <= c.limite && (
                      <span className="neg">{" "}{tr("· a este ritmo,")}{" "}{plataCorta(va)}</span>
                    )}
                  </span>
                  {editando === c.id ? (
                    <span style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        value={valor}
                        onChange={(e) => setValor(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') guardarLimite(c.id!) }}
                        style={{ width: 120, padding: '5px 9px', fontSize: 14 }}
                        autoFocus
                        aria-label={tr("Límite de {p0}", { p0: etiquetaCategoria(c) })}
                      />
                      <button className="btn chico" onClick={() => guardarLimite(c.id!)}>{tr("Ok")}</button>
                    </span>
                  ) : (
                    <button
                      className="btn chico"
                      onClick={() => { setEditando(c.id!); setValor(String(c.limite)) }}
                    >
                      {c.limite > 0 ? tr("{p0} de {p1}", { p0: plata(usado), p1: plata(c.limite) }) : usado > 0 ? tr("{p0} · poner límite", { p0: plata(usado) }) : tr("Poner límite")}
                    </button>
                  )}
                </div>
                {hijas.length > 0 && (
                  <div className="desglose">
                    {hijas.map(({ h, total }) => (
                      <span key={h.id}><NombreCategoria categoria={h} /> <b>{plataCorta(total)}</b></span>
                    ))}
                    {general > 0 && <span>{tr("General")}{" "}<b>{plataCorta(general)}</b></span>}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {administrar && <Categorias alCerrar={() => setAdministrar(false)} />}
    </>
  )
}

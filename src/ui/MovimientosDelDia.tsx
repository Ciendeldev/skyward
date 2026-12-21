import type { Categoria, Cuenta, Movimiento } from '../datos/tipos'
import { t } from '../i18n'
import { FilaMovimiento } from '../pantallas/Chronik'
import { fechaCompleta } from './CalendarioFecha'

export function MovimientosDelDia({ fecha, fechaHoy, movimientos, categorias, cuentas, sueldo, horas, editar }: {
  fecha: string; fechaHoy: string; movimientos: Movimiento[]; categorias: Categoria[]; cuentas: Cuenta[]
  sueldo?: number; horas?: number; editar: (movimiento: Movimiento) => void
}) {
  const delDia = movimientos.filter((movimiento) => movimiento.fecha === fecha)
  return <section className="card inicio-dia" aria-labelledby="inicio-dia-titulo">
    <div className="card-cab">
      <h2 id="inicio-dia-titulo">{t('Movimientos del día')}</h2>
      <p><time dateTime={fecha}>{fechaCompleta(fecha)}</time>{fecha > fechaHoy ? ` · ${t('Programados')}` : ''}</p>
    </div>
    {delDia.length > 0 ? <div className="rows">
      {delDia.map((movimiento) => <FilaMovimiento key={movimiento.id} m={movimiento} categorias={categorias} cuentas={cuentas}
        sueldo={sueldo} horas={horas} alTocar={() => editar(movimiento)} />)}
    </div> : <p className="inicio-dia-vacio">{t('No hay movimientos para este día.')}</p>}
  </section>
}

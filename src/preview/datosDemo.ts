import { cargarEjemplo, db, preparar } from '../datos/db'
import * as grupos from '../datos/grupos'
import { hoy, sumarMeses } from '../datos/moneda'
import type { Movimiento } from '../datos/tipos'
import { BASE_PREVIEW } from './entorno'

const VERSION_EJEMPLO = 1
let inicializacion: Promise<void> | undefined

function comprobarAislamiento() {
  if (db.name !== BASE_PREVIEW) throw new Error('La vista de prueba sólo puede usar su base de ejemplo aislada.')
}

async function sembrar(restablecer: boolean): Promise<void> {
  comprobarAislamiento()
  await db.open()
  // La transacción entre todas las tablas también serializa la inicialización
  // cuando dos pestañas abren la demo y el navegador no dispone de Web Locks.
  await db.transaction('rw', db.tables, async () => {
    const ajustes = await db.table('ajustes').get(1)
    if (!restablecer && ajustes?._previewVersion === VERSION_EJEMPLO) {
      // Install new catalogue entries without recreating the example or losing its edits.
      await preparar()
      return
    }
      for (const tabla of db.tables) await tabla.clear()
      await preparar()
      // clear() conserva el contador autoincremental. La app usa ajustes.id=1.
      const base = await db.ajustes.toCollection().first()
      if (!base) throw new Error('No se pudieron preparar los ajustes del ejemplo.')
      await db.ajustes.clear()
      await db.ajustes.put({ ...base, id: 1, idioma: 'es', tema: 'auto', pinHash: undefined, animaciones: true, companeros: true, miNombre: 'Alex' })
      // El ejemplo recibe los grupos ya cargados; importar módulos dentro de
      // IndexedDB puede cerrar la transacción entre eventos del navegador.
      await cargarEjemplo(grupos)
      const cuentas = await db.cuentas.toArray()
      for (const cuenta of cuentas) {
        const inicial = cuenta.tipo === 'efectivo' ? 1_200_000 : cuenta.tipo === 'banco' ? 2_800_000 : cuenta.moneda === 'USD' ? 65_000 : 0
        await db.cuentas.update(cuenta.id!, { saldoInicial: inicial })
      }
      // Historial ficticio para que el informe permita comparar meses desde el inicio.
      const banco = cuentas.find((cuenta) => cuenta.tipo === 'banco')
      const categorias = await db.categorias.toArray()
      if (banco) {
        const movimientos: Movimiento[] = []
        const datos = [
          { catalogoId: 'sueldos', monto: 4_800_000, tipo: 'ingreso' as const, nota: 'Sueldo · ejemplo', dia: '02' },
          { catalogoId: 'vivienda-1', monto: 1_450_000, tipo: 'gasto' as const, nota: 'Alquiler · ejemplo', dia: '04' },
          { catalogoId: 'alimentacion-1', monto: 920_000, tipo: 'gasto' as const, nota: 'Compras del mes · ejemplo', dia: '10' },
          { catalogoId: 'vehiculo-1', monto: 340_000, tipo: 'gasto' as const, nota: 'Combustible · ejemplo', dia: '16' },
          { catalogoId: 'ocio', monto: 260_000, tipo: 'gasto' as const, nota: 'Salidas · ejemplo', dia: '21' },
        ]
        for (let n = 5; n >= 1; n--) for (const dato of datos) {
          const categoria = categorias.find((c) => c.catalogoId === dato.catalogoId)
          if (!categoria) continue
          movimientos.push({ tipo: dato.tipo, monto: dato.monto + (dato.tipo === 'gasto' ? (n % 3) * 35_000 : 0), moneda: 'PYG', cotizacion: 1,
            cuentaId: banco.id!, categoriaId: categoria.id!, fecha: `${sumarMeses(hoy(), -n).slice(0, 7)}-${dato.dia}`, nota: dato.nota,
            lugar: dato.catalogoId === 'alimentacion-1' ? 'Supermercado' : undefined, creado: Date.now() })
        }
        await db.movimientos.bulkAdd(movimientos)
      }
      await db.table('ajustes').update(1, { _previewVersion: VERSION_EJEMPLO })
  })
}

async function conBloqueo(restablecer: boolean) {
  comprobarAislamiento()
  if (typeof navigator !== 'undefined' && navigator.locks) {
    await navigator.locks.request(`${BASE_PREVIEW}:inicializar`, () => sembrar(restablecer))
  } else await sembrar(restablecer)
}

export function prepararDemo(): Promise<void> {
  inicializacion ??= conBloqueo(false).catch((error) => { inicializacion = undefined; throw error })
  return inicializacion
}

export async function restablecerDemo(): Promise<void> {
  await conBloqueo(true)
  inicializacion = Promise.resolve()
}

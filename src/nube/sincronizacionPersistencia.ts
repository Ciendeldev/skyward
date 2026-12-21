import Dexie, { type Table } from 'dexie'
import { exportar, importar, type SkywardDB } from '../datos/db'
import { TABLAS_RESPALDO, validarRespaldo } from '../datos/respaldo'
import { ErrorSync, type ConflictoSync, type MetaSync, type SnapshotSync } from './sincronizacionMotor'

export const MAX_BYTES_SYNC = 10 * 1024 * 1024

function ordenar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(ordenar)
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).sort(([a], [b]) => a.localeCompare(b, 'en')).map(([k, v]) => [k, ordenar(v)]))
  }
  return valor
}

/** La fecha del archivo y el orden de filas/claves no son cambios financieros. */
export async function prepararSnapshot(json: string): Promise<SnapshotSync> {
  let datos: Record<string, unknown>
  try {
    datos = JSON.parse(json)
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error()
  } catch { throw new ErrorSync('La copia no es un archivo JSON válido.', false, false, 'copia_invalida') }
  if (datos.version !== 3) throw new ErrorSync('La versión de la copia en la nube no es compatible con esta app.', false, false, 'version_incompatible')
  const texto = JSON.stringify(datos, null, 2)
  if (new TextEncoder().encode(texto).byteLength > MAX_BYTES_SYNC) {
    throw new ErrorSync('La copia supera 10 MiB. Los datos siguen en este equipo; reducí los adjuntos para sincronizar.', false, false, 'copia_grande')
  }
  validarParaSync(texto)
  const comparable = { ...datos }
  delete comparable.exportado
  for (const tabla of TABLAS_RESPALDO) {
    comparable[tabla] = [...datos[tabla] as { id?: number }[]].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
  }
  const bytes = new TextEncoder().encode(JSON.stringify(ordenar(comparable)))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const huella = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
  return { json: texto, huella }
}

function validarParaSync(json: string) {
  try { validarRespaldo(json) }
  catch (error) { throw new ErrorSync(error instanceof Error ? error.message : 'La copia no pasó la validación.', false, false, 'copia_invalida') }
}

export function crearAlmacenLocal(base: SkywardDB, activo: () => boolean) {
  return {
    leer: () => exportar(base).then(prepararSnapshot),
    async aplicar(esperado: SnapshotSync, nuevo: SnapshotSync): Promise<boolean> {
      // Valida antes de abrir la transacción; ningún clear ocurre antes de validar.
      validarParaSync(nuevo.json)
      return base.transaction('rw', TABLAS_RESPALDO.map(t => base.table(t)), async () => {
        if (!activo()) return false
        // Comparación dentro del mismo bloqueo de escritura: también protege frente
        // a ediciones de otra pestaña. waitFor mantiene viva IDB sólo durante el
        // trabajo local Blob/SHA; jamás espera una petición de red aquí.
        const actual = await Dexie.waitFor(exportar(base).then(prepararSnapshot))
        if (!activo() || actual.huella !== esperado.huella) return false
        await importar(nuevo.json, base)
        return true
      })
    },
  }
}

export class MemoriaSincronizacion extends Dexie {
  estado!: Table<MetaSync & { clave: string }, string>
  archivos!: Table<ConflictoSync, string>
  constructor(nombre: string, private readonly usuarioId: string) {
    super(nombre)
    this.version(1).stores({ estado: '&clave', archivos: '&id,creado' })
  }
  async leer() {
    const m = await this.estado.get('estado')
    if (m && m.usuarioId !== this.usuarioId) throw new ErrorSync('La caché pertenece a otra cuenta.', false, false, 'cache_otra_cuenta')
    return m
  }
  async guardar(meta: MetaSync) {
    if (meta.usuarioId !== this.usuarioId) throw new ErrorSync('La caché pertenece a otra cuenta.', false, false, 'cache_otra_cuenta')
    await this.estado.put({ ...meta, clave: 'estado' })
  }
  async guardarCopia(copia: ConflictoSync) {
    if (copia.usuarioId !== this.usuarioId) throw new ErrorSync('La copia pertenece a otra cuenta.', false, false, 'cache_otra_cuenta')
    await this.archivos.put(copia)
  }
  async copia(id: string) {
    const c = await this.archivos.get(id)
    if (c && c.usuarioId !== this.usuarioId) throw new ErrorSync('La copia pertenece a otra cuenta.', false, false, 'cache_otra_cuenta')
    return c
  }
  copias() { return this.archivos.orderBy('creado').reverse().toArray() }
}

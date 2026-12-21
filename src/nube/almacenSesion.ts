import { identificarProyecto } from '../datos/identidadBase'

type Almacen = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Una generación bloquea escrituras tardías de las pestañas de una sesión cerrada. */
export function crearAlmacenSesion(storage: Almacen, projectURL: string, uuid = () => crypto.randomUUID()) {
  const proyecto = identificarProyecto(projectURL)
  const clave = `skyward-auth-${proyecto}`
  const epoca = `skyward-epoca-${proyecto}`
  let generacion = storage.getItem(epoca) ?? '0'
  let cerrada = false
  const vigente = () => !cerrada && generacion === (storage.getItem(epoca) ?? '0')
  const propias = new Set([clave, `${clave}-user`, `${clave}-code-verifier`])
  return {
    clave, epoca, vigente,
    getItem(nombre: string) { return vigente() ? storage.getItem(nombre) : null },
    setItem(nombre: string, valor: string) { if (vigente()) { propias.add(nombre); storage.setItem(nombre, valor) } },
    removeItem(nombre: string) { if (vigente()) storage.removeItem(nombre) },
    tokenActual(): string | undefined {
      try { return JSON.parse(storage.getItem(clave) ?? 'null')?.access_token } catch { return undefined }
    },
    cerrar() {
      cerrada = true
      storage.setItem(epoca, uuid())
      for (const nombre of propias) storage.removeItem(nombre)
    },
    habilitar() { generacion = storage.getItem(epoca) ?? '0'; cerrada = false },
  }
}

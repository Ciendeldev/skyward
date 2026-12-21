/** Motor independiente del navegador y de Supabase; todas las escrituras remotas son CAS. */
import { clasificarErrorSync, type CodigoSync } from './mensajesSync'
export interface SnapshotSync { json: string; huella: string }
export interface RemotoSync {
  revision: number; mutation_id: string; updated_at: string; user_id: string
  snapshot?: unknown
}
export interface EstadoSync {
  fase: 'cargando' | 'sincronizado' | 'pendiente' | 'conflicto' | 'error'
  mensaje?: string
  codigo?: CodigoSync
}
export interface ConflictoSync {
  id: string; usuarioId: string; creado: string; local: string; remoto: string | null
  revisionRemota: number; huellaLocal: string; huellaRemota: string | null; resuelto?: boolean
}
export interface EnvioSync { id: string; revision: number; snapshot: SnapshotSync }
export interface MetaSync {
  usuarioId: string; revision: number | null; huella: string | null
  envio?: EnvioSync; conflictoId?: string
}
export interface PuertosSync {
  usuarioId: string
  local: {
    leer(): Promise<SnapshotSync>
    aplicar(esperado: SnapshotSync, nuevo: SnapshotSync): Promise<boolean>
  }
  remoto: {
    leer(completo: boolean): Promise<RemotoSync | null>
    guardar(envio: EnvioSync): Promise<RemotoSync & { aceptado: boolean }>
  }
  memoria: {
    leer(): Promise<MetaSync | undefined>
    guardar(meta: MetaSync): Promise<void>
    guardarCopia(copia: ConflictoSync): Promise<void>
    copia(id: string): Promise<ConflictoSync | undefined>
    copias(): Promise<ConflictoSync[]>
  }
  preparar(json: string): Promise<SnapshotSync>
  exclusivo<T>(accion: () => Promise<T>): Promise<T>
  activo(): boolean
  conectado(): boolean
  uuid(): string
  ahora(): string
  estado(estado: EstadoSync): void
  inicial?: SnapshotSync
}

export interface ControlSincronizacion {
  detener(): void
  sincronizar(): Promise<void>
  consultarConflicto(): Promise<ConflictoSync | null>
  resolverConflicto(id: string, eleccion: 'local' | 'remoto'): Promise<void>
  listarCopias(): Promise<ConflictoSync[]>
}

const TEXTO_CONFLICTO = 'Hay cambios distintos en este equipo y en la nube. Conservamos ambas copias para que elijas.'
export class ErrorSync extends Error {
  constructor(message: string, public readonly temporal = false, public readonly rechazado = false,
    public readonly codigo: CodigoSync = temporal ? 'sin_conexion' : 'error_desconocido') { super(message); this.name = 'ErrorSync' }
}

export function crearMotorSync(p: PuertosSync): Omit<ControlSincronizacion, 'detener'> {
  let cola: Promise<void> = Promise.resolve()
  const comprobar = () => { if (!p.activo()) throw new ErrorSync('La sincronización de esta sesión se detuvo.', false, false, 'sesion_cambiada') }
  const notificar = (estado: EstadoSync) => { if (p.activo()) p.estado(estado) }
  const guardar = async (meta: MetaSync) => { comprobar(); await p.memoria.guardar(meta) }
  async function metadata(): Promise<MetaSync> {
    const meta = await p.memoria.leer()
    if (meta && meta.usuarioId !== p.usuarioId) throw new ErrorSync('La caché pertenece a otra cuenta.', false, false, 'cache_otra_cuenta')
    return meta ?? { usuarioId: p.usuarioId, revision: null, huella: null }
  }
  function comprobarRemoto(r: RemotoSync | null) {
    if (r && (r.user_id !== p.usuarioId || !Number.isSafeInteger(r.revision) || r.revision < 1)) {
      throw new ErrorSync('La respuesta de la nube no corresponde a esta cuenta o revisión.', false, false, 'respuesta_invalida')
    }
  }
  async function leerRemoto(completo: boolean) {
    comprobar()
    const r = await p.remoto.leer(completo)
    comprobar(); comprobarRemoto(r)
    return r
  }
  async function cuerpo(r: RemotoSync): Promise<SnapshotSync> {
    if (r.snapshot === undefined) throw new ErrorSync('La nube devolvió una copia incompleta.', false, false, 'copia_invalida')
    return p.preparar(JSON.stringify(r.snapshot))
  }
  async function conflicto(meta: MetaSync, local: SnapshotSync, r: RemotoSync | null, remoto: SnapshotSync | null) {
    const copia: ConflictoSync = {
      id: p.uuid(), usuarioId: p.usuarioId, creado: p.ahora(), local: local.json, remoto: remoto?.json ?? null,
      revisionRemota: r?.revision ?? 0, huellaLocal: local.huella, huellaRemota: remoto?.huella ?? null,
    }
    // Se guarda el contenido ANTES de marcar conflicto o permitir una resolución.
    comprobar(); await p.memoria.guardarCopia(copia)
    await guardar({ ...meta, conflictoId: copia.id })
    notificar({ fase: 'conflicto', codigo: 'conflicto', mensaje: TEXTO_CONFLICTO })
  }
  async function confirmar(meta: MetaSync, r: RemotoSync, snapshot: SnapshotSync) {
    const siguiente: MetaSync = { usuarioId: p.usuarioId, revision: r.revision, huella: snapshot.huella }
    await guardar(siguiente)
    if (meta.conflictoId) {
      const c = await p.memoria.copia(meta.conflictoId)
      if (c) await p.memoria.guardarCopia({ ...c, resuelto: true })
    }
    return siguiente
  }
  async function enviar(meta: MetaSync, snapshot: SnapshotSync, revision: number): Promise<boolean> {
    const envio = meta.envio ?? { id: p.uuid(), revision, snapshot }
    // Si la respuesta se pierde, este UUID y cuerpo exactos sobreviven al reinicio.
    await guardar({ ...meta, envio })
    comprobar()
    let r
    try { r = await p.remoto.guardar(envio) }
    catch (error) {
      // Una negativa explícita del servidor no es un commit incierto. Permite
      // corregir el archivo y enviar el cuerpo nuevo en el siguiente intento.
      if (error instanceof ErrorSync && error.rechazado) await guardar({ ...meta, envio: undefined })
      throw error
    }
    comprobar()
    if (r.user_id !== p.usuarioId || !Number.isSafeInteger(r.revision) || r.revision < 0 || typeof r.aceptado !== 'boolean') {
      throw new ErrorSync('La respuesta de la nube no corresponde a esta cuenta o revisión.', false, false, 'respuesta_invalida')
    }
    if (!r.aceptado) {
      const actual = await leerRemoto(true)
      await conflicto(meta, await p.local.leer(), actual, actual ? await cuerpo(actual) : null)
      return false
    }
    if (r.revision !== envio.revision + 1 || r.mutation_id !== envio.id) {
      throw new ErrorSync('La nube no confirmó la operación enviada.', false, false, 'confirmacion_pendiente')
    }
    await confirmar(meta, r, envio.snapshot)
    const local = await p.local.leer()
    const pendiente = local.huella !== envio.snapshot.huella
    notificar({ fase: pendiente ? 'pendiente' : 'sincronizado' })
    return pendiente
  }
  async function ciclo(): Promise<boolean> {
    comprobar()
    let meta = await metadata()
    if (meta.conflictoId) { notificar({ fase: 'conflicto', codigo: 'conflicto', mensaje: TEXTO_CONFLICTO }); return false }
    if (!p.conectado()) { notificar({ fase: 'pendiente', codigo: 'sin_conexion', mensaje: 'Los cambios quedan guardados en este equipo hasta recuperar la conexión.' }); return false }
    const local = await p.local.leer()
    let r = await leerRemoto(false)
    // Confirmación recuperada de una solicitud cuya respuesta se perdió.
    if (meta.envio && r?.mutation_id === meta.envio.id) {
      if (r.revision !== meta.envio.revision + 1) throw new ErrorSync('La revisión recuperada no coincide con el envío pendiente.', false, false, 'respuesta_invalida')
      meta = await confirmar(meta, r, meta.envio.snapshot)
    }
    if (!r) {
      if (meta.revision !== null && meta.revision > 0) {
        await conflicto(meta, local, null, null); return false
      }
      return enviar(meta, local, 0)
    }
    if (meta.revision === r.revision) {
      if (local.huella === meta.huella && !meta.envio) { notificar({ fase: 'sincronizado' }); return false }
      return enviar(meta, local, r.revision)
    }
    // El sondeo habitual no baja adjuntos: sólo pide el cuerpo si cambió la revisión.
    r = await leerRemoto(true)
    if (!r) { await conflicto(meta, local, null, null); return false }
    const remoto = await cuerpo(r)
    if (remoto.huella === local.huella) {
      await confirmar(meta, r, remoto); notificar({ fase: 'sincronizado' }); return false
    }
    const inicialSinCambios = meta.revision === null && p.inicial?.huella === local.huella
    if ((meta.huella === local.huella && !meta.envio) || inicialSinCambios) {
      comprobar()
      if (inicialSinCambios) {
        // También preserva los valores iniciales al asociar por primera vez este equipo.
        await p.memoria.guardarCopia({ id: p.uuid(), usuarioId: p.usuarioId, creado: p.ahora(),
          local: local.json, remoto: remoto.json, revisionRemota: r.revision,
          huellaLocal: local.huella, huellaRemota: remoto.huella, resuelto: true })
      }
      if (await p.local.aplicar(local, remoto)) {
        comprobar(); await confirmar(meta, r, remoto)
        notificar({ fase: 'sincronizado' }); return false
      }
    }
    await conflicto(meta, await p.local.leer(), r, remoto)
    return false
  }
  function ejecutar(accion: () => Promise<void>): Promise<void> {
    const turno = cola.catch(() => {}).then(() => p.exclusivo(async () => {
      if (!p.activo()) return
      try { await accion() }
      catch (e) {
        if (!p.activo()) return
        const temporal = !p.conectado() || (e instanceof ErrorSync && e.temporal)
        notificar({ fase: temporal ? 'pendiente' : 'error', codigo: clasificarErrorSync(e, p.conectado()), mensaje: e instanceof Error ? e.message : 'No se pudo sincronizar. Los datos locales se conservan.' })
      }
    }))
    cola = turno
    return turno
  }
  const sincronizar = () => ejecutar(async () => {
    // Un cambio realizado durante el envío se sube después, nunca se borra.
    for (let i = 0; i < 3 && await ciclo(); i++) { /* límite finito por turno */ }
  })
  async function consultarConflicto() {
    const meta = await metadata()
    if (!meta.conflictoId) return null
    const c = await p.memoria.copia(meta.conflictoId)
    if (!c || c.usuarioId !== p.usuarioId) throw new ErrorSync('No se encontró la copia de conflicto de esta cuenta.', false, false, 'copia_conflicto_ausente')
    return c
  }
  function resolverConflicto(id: string, eleccion: 'local' | 'remoto') {
    return ejecutar(async () => {
      comprobar()
      if (eleccion !== 'local' && eleccion !== 'remoto') throw new ErrorSync('Elegí qué copia conservar.', false, false, 'conflicto_actualizado')
      const meta = await metadata()
      const c = await consultarConflicto()
      if (!c || c.id !== id) throw new ErrorSync('El conflicto cambió. Revisá las copias actuales antes de elegir.', false, false, 'conflicto_actualizado')
      if (!p.conectado()) throw new ErrorSync('Recuperá la conexión antes de resolver el conflicto.', true)
      const local = await p.local.leer()
      const r = await leerRemoto(true)
      const remoto = r ? await cuerpo(r) : null
      if (local.huella !== c.huellaLocal || remoto?.huella !== (c.huellaRemota ?? undefined) || (r?.revision ?? 0) !== c.revisionRemota) {
        await conflicto(meta, local, r, remoto); return
      }
      if (eleccion === 'local') {
        // La decisión explícita reemplaza un envío antiguo; genera un UUID nuevo.
        await enviar({ ...meta, envio: undefined }, local, c.revisionRemota)
      } else {
        if (!r || !remoto) throw new ErrorSync('No existe una copia remota para restaurar. Tu copia local se conserva.', false, false, 'copia_remota_ausente')
        comprobar()
        if (!(await p.local.aplicar(local, remoto))) {
          await conflicto(meta, await p.local.leer(), r, remoto); return
        }
        await confirmar(meta, r, remoto)
        notificar({ fase: 'sincronizado' })
      }
    })
  }
  return {
    sincronizar, consultarConflicto, resolverConflicto,
    async listarCopias() {
      const copias = await p.memoria.copias()
      if (copias.some(c => c.usuarioId !== p.usuarioId)) throw new ErrorSync('La caché contiene copias de otra cuenta.', false, false, 'cache_otra_cuenta')
      return copias
    },
  }
}

/** Una sesión nula no olvida qué cuenta llegó a abrir esta página. */
export function crearVigilanteIdentidad() {
  let usuario: string | undefined
  return (actual: string | null) => {
    if (!actual) return false
    if (usuario && usuario !== actual) return true
    usuario = actual
    return false
  }
}

/** Los eventos posteriores siempre ganan a una lectura inicial pendiente. */
export function crearEpocaSesion() {
  let valor = 0
  let viva = true
  return {
    tomar: () => valor,
    evento: () => { valor++ },
    vigente: (capturada: number) => viva && capturada === valor,
    activa: () => viva,
    detener: () => { viva = false; valor++ },
  }
}

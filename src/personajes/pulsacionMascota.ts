/** Pulsar 700 ms oculta. Un toque breve abre; arrastrar consume el clic sin ocultar. */
export function crearPulsacionMascota(ocultar: () => void, reloj = {
  programar: (fn: () => void, ms: number) => setTimeout(fn, ms),
  cancelar: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
}) {
  let temporizador: ReturnType<typeof setTimeout> | undefined
  let origen: { id: number; x: number; y: number } | undefined
  let consumida = false
  const cancelar = () => {
    if (temporizador !== undefined) reloj.cancelar(temporizador)
    temporizador = undefined
    origen = undefined
  }
  return {
    iniciar(id: number, x: number, y: number) {
      cancelar()
      consumida = false
      origen = { id, x, y }
      temporizador = reloj.programar(() => {
        temporizador = undefined
        origen = undefined
        consumida = true
        ocultar()
      }, 700)
    },
    mover(id: number, x: number, y: number) {
      if (origen?.id === id && Math.hypot(x - origen.x, y - origen.y) > 10) {
        cancelar()
        consumida = true // Un arrastre tampoco abre el panel al soltar.
      }
    },
    terminar(id: number) { if (origen?.id === id) cancelar() },
    cancelar,
    consumirClick() { const resultado = consumida; consumida = false; return resultado },
  }
}

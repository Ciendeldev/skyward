export type EventoInstalar = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let pendiente: EventoInstalar | null = null
const oyentes = new Set<() => void>()
// El navegador puede ofrecer la instalación antes de abrir Ajustes.
if (import.meta.env.PROD) {
  window.addEventListener('beforeinstallprompt', evento => {
    evento.preventDefault()
    pendiente = evento as EventoInstalar
    oyentes.forEach(avisar => avisar())
  })
  window.addEventListener('appinstalled', () => {
    pendiente = null
    oyentes.forEach(avisar => avisar())
  })
}
export const obtenerInstalacion = () => pendiente
export function observarInstalacion(avisar: () => void) {
  oyentes.add(avisar)
  return () => { oyentes.delete(avisar) }
}
export async function solicitarInstalacion() {
  const evento = pendiente
  if (!evento) return
  pendiente = null
  oyentes.forEach(avisar => avisar())
  await evento.prompt()
  await evento.userChoice
}

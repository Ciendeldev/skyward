import type { DatosPago, MetodoPago } from '../datos/tipos'
import { t } from '../i18n'

const NOMBRES: Record<MetodoPago, string> = {
  efectivo: 'Efectivo', qr: 'QR', credito: 'Crédito', debito: 'Débito', giro: 'Giro', otro: 'Otro',
}

export function nombreMetodoPago(metodo: MetodoPago): string {
  return t(NOMBRES[metodo])
}

export function etiquetaMetodoPago(movimiento: DatosPago): string {
  if (!movimiento.metodoPago) return ''
  const nombre = nombreMetodoPago(movimiento.metodoPago)
  return movimiento.metodoPago === 'otro' && movimiento.metodoPagoDetalle
    ? `${nombre}: ${movimiento.metodoPagoDetalle}` : nombre
}

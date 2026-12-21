import type { Cuenta, DatosPago, MetodoPago } from './tipos'

export const METODOS_PAGO: readonly MetodoPago[] = ['efectivo', 'qr', 'credito', 'debito', 'giro', 'otro']

/** Only a new expense may suggest a method; never infer historical metadata. */
export function sugerirMetodoPago(cuenta?: Cuenta): MetodoPago {
  if (cuenta?.tipo === 'tarjeta' || cuenta?.instrumento === 'credito') return 'credito'
  if (cuenta?.tipo === 'efectivo' || !cuenta) return 'efectivo'
  if (cuenta.tipo === 'inversion') return 'otro'
  return 'debito'
}

/** Editing metadata alone must never move an existing expense to another account. */
export function cuentasParaMetodo(cuentas: Cuenta[], metodo: MetodoPago | '', conservarCuentaId?: number): Cuenta[] {
  return cuentas.filter(cuenta => cuenta.id === conservarCuentaId || cuentaAdmiteMetodo(cuenta, metodo))
}

export function cuentaAdmiteMetodo(cuenta: Cuenta, metodo: MetodoPago | ''): boolean {
  const credito = cuenta.tipo === 'tarjeta' || cuenta.instrumento === 'credito'
  if (!metodo || metodo === 'otro') return true
  if (metodo === 'efectivo') return cuenta.tipo === 'efectivo'
  if (metodo === 'credito') return credito
  // A QR may charge a bank account, wallet or credit card.
  if (metodo === 'qr') return cuenta.tipo !== 'efectivo' && cuenta.tipo !== 'inversion'
  if (metodo === 'giro') return !credito && cuenta.tipo !== 'inversion'
  return !credito && ['banco', 'billetera', 'ahorro'].includes(cuenta.tipo)
}

/** Replacing the pair also clears a previous «other» description. */
export function datosMetodoPago(metodo: MetodoPago | '', detalle: string): DatosPago {
  return { metodoPago: metodo || undefined, metodoPagoDetalle: metodo === 'otro' ? detalle.trim() : undefined }
}

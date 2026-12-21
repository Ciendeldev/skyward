/** Código ISO de la moneda: PYG, USD, BRL, ARS... El guaraní no tiene
 *  centavos, el dólar sí. Todo se guarda en la unidad mínima de su moneda
 *  (Gs enteros, dólares en centavos) para no usar decimales: con floats,
 *  0.1 + 0.2 no da 0.3, y en una app de plata eso se nota. */
export type Moneda = string

/** Una transferencia mueve plata entre cuentas propias: no es gasto ni ingreso
 *  (sacar del cajero, pagar la tarjeta, comprar dólares). */
export type TipoMovimiento = 'gasto' | 'ingreso' | 'transferencia'

export type MetodoPago = 'efectivo' | 'qr' | 'credito' | 'debito' | 'giro' | 'otro'

/** Cómo se pagó un gasto. La cuenta sigue determinando saldo y moneda. */
export interface DatosPago {
  metodoPago?: MetodoPago
  /** Sólo para «otro», entre 1 y 80 caracteres sin espacios en los extremos. */
  metodoPagoDetalle?: string
}

export type TipoCuenta = 'efectivo' | 'banco' | 'tarjeta' | 'billetera' | 'ahorro' | 'inversion'

/** Corrección del saldo desde una fecha, en la unidad mínima de la cuenta.
 * No representa ingreso ni gasto y nunca reemplaza el saldo de apertura. */
export interface AjusteSaldo {
  id: string
  fecha: string
  importe: number
}

export interface Cuenta {
  id?: number
  nombre: string
  moneda: Moneda
  saldoInicial: number
  ajustesSaldo?: AjusteSaldo[]
  icono: string
  orden: number
  tipo: TipoCuenta
  /** Referencia opcional a una entidad sugerida; no crea conexiones bancarias. */
  proveedorId?: string
  /** Instrumento de la cuenta; complementa `tipo` sin reemplazarlo. */
  instrumento?: 'prepago' | 'debito' | 'credito' | 'billetera' | 'cuenta' | 'cooperativa'
  /** Si suma al patrimonio que se muestra arriba. */
  enTotal: boolean
  archivada: boolean
  /** Solo tarjetas de crédito: límite en unidad mínima, día de cierre y de vencimiento. */
  limite?: number
  diaCierre?: number
  diaVencimiento?: number
  /** Cuentas de ahorro o inversión: rendimiento anual en %, para estimar cuánto rinde. */
  tasaAnual?: number
}

export interface Categoria {
  id?: number
  /** Clave estable del catálogo; el ID numérico sigue siendo la referencia del histórico. */
  catalogoId?: string
  nombre: string
  /** El nombre temático, en alemán o del mundo de Frieren. */
  mote: string
  icono: string
  tipo: 'gasto' | 'ingreso'
  /** Límite mensual en guaraníes. 0 = sin presupuesto. */
  limite: number
  orden: number
  /** Subcategoría de otra (Provisiones → Súper, Delivery...). */
  padreId?: number
  archivada?: boolean
}

export interface Movimiento extends DatosPago {
  id?: number
  tipo: TipoMovimiento
  /** En la unidad mínima de `moneda`. */
  monto: number
  moneda: Moneda
  /** Guaraníes por dólar el día del movimiento. Se congela para que el
   *  histórico no se deforme cada vez que se mueve el dólar. */
  cotizacion: number
  cuentaId: number
  /** 0 en las transferencias. */
  categoriaId: number
  /** yyyy-mm-dd */
  fecha: string
  nota: string
  creado: number
  /** Transferencias: a dónde va y cuánto llega (en la moneda de esa cuenta). */
  cuentaDestinoId?: number
  montoDestino?: number
  /** Comercio o persona: Salemma, Biggie, la empresa. */
  lugar?: string
  etiquetas?: string[]
  /** Lo generó un pago recurrente. */
  ritualId?: number
  /** Compras en cuotas: todas las cuotas comparten `grupo`. */
  grupo?: string
  cuota?: { n: number; de: number }
  tieneAdjunto?: boolean
  /** Lo que te descontaron en el momento (el monto ya es lo que pagaste). */
  descuento?: number
  /** Lo que el banco te devuelve después. */
  reintegro?: Reintegro
  /** El beneficio de tarjeta que se usó, para llevar la cuenta del tope. */
  beneficioId?: number
  /** Gasto compartido: tu parte (el monto es el total que pagaste). */
  miParte?: number
  gastoGrupoId?: number
}

/** Un gasto que pagó otra persona no sale de ninguna cuenta tuya. */
export const SIN_CUENTA = 0

export interface Reintegro {
  /** En la moneda del movimiento. */
  monto: number
  estado: 'pendiente' | 'recibido' | 'perdido'
  /** yyyy-mm-dd en que debería llegar. */
  esperado: string
  fechaRecibido?: string
  /** A qué cuenta vuelve (casi siempre la misma tarjeta). */
  cuentaId: number
}

/** Una promo de banco o tarjeta: "Ueno, jueves, 20 % de reintegro en súper, tope Gs. 100.000". */
export interface Beneficio {
  id?: number
  nombre: string
  /** La tarjeta o cuenta con la que hay que pagar. Vacío = cualquiera. */
  cuentaId?: number
  tipo: 'descuento' | 'reintegro'
  porcentaje: number
  /** Tope por mes, en guaraníes. 0 = sin tope. */
  tope: number
  /** Días de la semana (0 = domingo). Vacío = todos. */
  dias: number[]
  /** Categorías donde vale. Vacío = en todas. */
  categoriaIds: number[]
  /** Palabras del comercio: "stock", "superseis". Vacío = en todos. */
  lugares: string[]
  hasta?: string
  /** En cuántos días suele llegar el reintegro. */
  diasAcreditacion?: number
  activo: boolean
  nota?: string
}

/** Vos sos siempre la persona 0 en los grupos. */
export const YO = 0

export interface Persona {
  id?: number
  nombre: string
}

/** Un grupo de gastos compartidos: un viaje, la casa, la cena del viernes. */
export interface Grupo {
  id?: number
  nombre: string
  icono: string
  /** Ids de personas; YO (0) incluido. */
  miembros: number[]
  moneda: Moneda
  archivado: boolean
  creado: number
}

export type ModoDivision = 'iguales' | 'montos' | 'porcentajes' | 'partes'

export interface GastoGrupo {
  id?: number
  grupoId: number
  descripcion: string
  fecha: string
  /** Total, en la moneda del grupo. */
  monto: number
  /** Quién pagó (YO = 0). */
  pagoId: number
  modo: ModoDivision
  /** Cuánto le toca a cada uno, ya calculado. `valor` es lo que se escribió (%, partes o monto). */
  partes: { personaId: number; monto: number; valor?: number }[]
  /** Categoría de tu parte. */
  categoriaId?: number
  /** El movimiento en tus cuentas, si te toca algo o pagaste vos. */
  movimientoId?: number
}

/** Alguien le devuelve plata a otro dentro del grupo. */
export interface PagoGrupo {
  id?: number
  grupoId: number
  deId: number
  aId: number
  /** En la moneda del grupo. */
  monto: number
  fecha: string
  /** Si participás vos: de qué cuenta salió o a cuál entró. */
  cuentaId?: number
  /** Guaraníes por unidad de la moneda del grupo ese día, para que el saldo no cambie después. */
  cotizacion?: number
  /** Importe efectivamente movido, congelado en la moneda de la cuenta. */
  montoCuenta?: number
  monedaCuenta?: Moneda
}

export type Frecuencia = 'semanal' | 'mensual' | 'anual'

/** Un pago o cobro que se repite: sueldo, alquiler, Netflix. */
export interface Ritual extends DatosPago {
  id?: number
  nombre: string
  tipo: TipoMovimiento
  monto: number
  moneda: Moneda
  cuentaId: number
  categoriaId: number
  cuentaDestinoId?: number
  lugar?: string
  etiquetas?: string[]
  frecuencia: Frecuencia
  /** Cada cuántas semanas, meses o años. */
  cada: number
  /** yyyy-mm-dd de la próxima vez. */
  proxima: string
  /** Día del mes elegido al crearlo, para que no se corra después de febrero. */
  dia?: number
  /** Si tiene una cantidad fija de veces (6 cuotas del gimnasio). */
  veces?: number
  /** Última fecha en la que corre; vacío = para siempre. */
  hasta?: string
  /** auto: se anota solo al llegar el día. aviso: te lo recuerda y lo confirmás. */
  modo: 'auto' | 'aviso'
  suscripcion: boolean
  activo: boolean
}

/** Plata prestada: "meDeben" si la prestaste vos, "debo" si te la prestaron. */
export interface Deuda {
  id?: number
  persona: string
  sentido: 'meDeben' | 'debo'
  monto: number
  moneda: Moneda
  fecha: string
  vence?: string
  nota: string
  /** Si la plata salió de (o entró a) una cuenta; así el saldo cuadra. */
  cuentaId?: number
  saldada: boolean
  /** yyyy-mm-dd en que se dio por cumplida: antes de esa fecha la deuda seguía abierta. */
  fechaSaldada?: string
  /** Guaraníes por unidad de la moneda de la deuda el día del préstamo. */
  cotizacion?: number
  /** Importe real del préstamo en la moneda de la cuenta, congelado. */
  montoCuenta?: number
  monedaCuenta?: Moneda
}

export interface Abono {
  id?: number
  deudaId: number
  fecha: string
  /** En la moneda de la deuda. */
  monto: number
  cuentaId?: number
  /** Guaraníes por unidad de la moneda de la deuda el día del pago. */
  cotizacion?: number
  /** Importe real del abono en la moneda de la cuenta, congelado. */
  montoCuenta?: number
  monedaCuenta?: Moneda
}

export interface Meta {
  id?: number
  nombre: string
  objetivo: number
  moneda: Moneda
  acumulado: number
  icono: string
  /** yyyy-mm-dd: para calcular cuánto hay que juntar por mes. */
  fechaObjetivo?: string
}

export interface Adjunto {
  id?: number
  movimientoId: number
  datos: Blob
  tipo: string
}

/** IDs persistidos: independientes de las imágenes y de sus nombres traducidos. */
export const FONDOS_IDS = ['pradera', 'biblioteca', 'norte', 'meteoritos', 'flamme', 'azuluna',
  'rio-azuluna', 'lago-estrellas', 'bosque-memorias', 'biblioteca-lluvia'] as const
export type FondoId = typeof FONDOS_IDS[number]

export interface Ajustes {
  id?: number
  sueldoMensual: number
  horasPorMes: number
  /** Viejo: solo el dólar. Ahora vale `cotizaciones`. */
  cotizacionUSD?: number
  /** Guaraníes por unidad de cada moneda activa. */
  cotizaciones?: Record<string, number>
  /** Monedas en uso además del guaraní. */
  monedas?: string[]
  /** Moneda en la que se muestra la equivalencia al lado del total. Vacío = ninguna. */
  monedaSecundaria?: string
  /** Cómo te llaman en los grupos y en los resúmenes que mandás. */
  miNombre?: string
  /** Racha de días seguidos registrando movimientos. */
  ultimoRegistro: string
  racha: number
  tema?: 'auto' | 'claro' | 'oscuro'
  idioma?: 'es' | 'pt' | 'en' | 'ja'
  /** Preferencias visuales; no afectan movimientos ni cálculos. */
  animaciones?: boolean
  companeros?: boolean
  /** Compañero elegido; ausencia conserva el valor predeterminado de la interfaz. */
  mascota?: 'azar' | 'frieren' | 'fern' | 'stark' | 'himmel' | 'heiter' | 'eisen'
  /** Oculta sólo la mascota flotante, independientemente de los demás personajes. */
  mascotaOculta?: boolean
  /** Sin valor se usa la hora local; elegir un paisaje no afecta los datos financieros. */
  modoFondo?: 'hora' | 'rotacion' | 'fijo'
  fondoId?: FondoId
  /** Movimiento del paisaje, independiente de las animaciones de los personajes. */
  fondoAnimado?: boolean
  /** SHA-256 del PIN. Tapa la pantalla; no cifra los datos. */
  pinHash?: string
}

import type { Cara, Quien } from '../ui/piezas'
import { t } from '../i18n'

export const ROLES: Record<Quien, string> = {
  get frieren() { return t('una mirada tranquila') },
  get fern() { return t('cada detalle cuenta') },
  get stark() { return t('un paso más') },
  get himmel() { return t('el camino compartido') },
  get heiter() { return t('los pequeños rituales') },
  get eisen() { return t('cuentas claras') },
}

export const NOMBRES: Record<Quien, string> = {
  frieren: 'Frieren',
  fern: 'Fern',
  stark: 'Stark',
  himmel: 'Himmel',
  heiter: 'Heiter',
  eisen: 'Eisen',
}

export interface Reaccion {
  quien: Quien
  cara: Cara
  lineas: string[]
}

/** Cada situación tiene su personaje, su cara y varias frases posibles,
 *  para que no aparezca siempre la misma. */
export const REACCIONES = {
  bienvenida: {
    quien: 'frieren', cara: 'neutral',
    lineas: [
      'Otro mes que arranca. Para vos es mucho tiempo. Para mí, un martes cualquiera.',
      'Empezá cuando quieras. Yo tengo mil años; puedo esperar.',
      'Un gasto a la vez. Cada número cuenta una parte del viaje.',
    ],
  },
  primerGasto: {
    quien: 'stark', cara: 'cheer',
    lineas: [
      'El primer paso ya está. Los viajes largos también empiezan así.',
      '¡Anotado! Ya tenemos un punto desde donde seguir.',
    ],
  },
  gastoGrande: {
    quien: 'frieren', cara: 'cold',
    lineas: [
      'Un gasto importante merece espacio en el mapa. Ya quedó anotado.',
      'A veces el viaje necesita una compra grande. Ahora podemos verla con calma.',
      'Anotado. Saber dónde estamos ayuda a elegir el próximo paso.',
    ],
  },
  zoltraak: {
    quien: 'fern', cara: 'pout',
    lineas: [
      'Esta categoría superó lo previsto. Podemos revisar el plan y acomodar lo que queda.',
      'El presupuesto es una guía. Si el mes cambió, también podemos ajustar la ruta.',
      'Hay una diferencia con el plan. Mirémosla con calma, detalle por detalle.',
    ],
  },
  metaCompletada: {
    quien: 'stark', cara: 'cheer',
    lineas: [
      '¡Llegaste! Cada pequeño aporte te trajo hasta acá.',
      '¡Meta cumplida! Guardemos este momento del viaje.',
    ],
  },
  racha: {
    quien: 'frieren', cara: 'smug',
    lineas: [
      'Varios días seguidos anotando. Casi tan constante como yo. Casi.',
      'Otro día en el registro. Las pequeñas costumbres dejan huellas largas.',
    ],
  },
  buenMes: {
    quien: 'himmel', cara: 'happy',
    lineas: [
      'Quedó una reserva para el camino. Puede acercarte a algo que te importe.',
      'El mes deja un poco de margen. Podemos darle un destino cuando quieras.',
    ],
  },
  malMes: {
    quien: 'himmel', cara: 'neutral',
    lineas: [
      'Este mes salió más de lo que entró. Tenemos el mapa para pensar el próximo paso.',
      'Los meses no son todos iguales. Revisemos lo que pasó y sigamos desde acá.',
    ],
  },
  pactos: {
    quien: 'heiter', cara: 'smug',
    lineas: [
      'Hasta un sacerdote paga cuotas. La diosa no cobra suscripción, pero la taberna sí.',
      'Lo que se repite todos los meses es lo que más cuesta. Lo digo por experiencia... y por el vino.',
      'Revisá tus pactos de vez en cuando. Algunos se renuevan solos aunque ya no los uses.',
    ],
  },
  pactoCaro: {
    quien: 'heiter', cara: 'shock',
    lineas: [
      'Estos rituales ocupan una parte del mes. Podemos revisar cuáles siguen sirviendo.',
      'Las pequeñas cuotas también se suman. Ya están juntas para que puedas decidir.',
    ],
  },
  promesas: {
    quien: 'eisen', cara: 'neutral',
    lineas: [
      'Fecha, monto y persona. Con eso, el acuerdo queda claro.',
      'Anotá lo que prestás. La memoria falla; el papel, no.',
      'No hace falta apurarse. Hace falta no olvidarse.',
    ],
  },
  promesaVencida: {
    quien: 'eisen', cara: 'cold',
    lineas: [
      'Pasó la fecha de un acuerdo. Revisar su estado es un buen siguiente paso.',
      'Hay un pago pendiente de revisar. Podemos actualizar el acuerdo si cambió.',
    ],
  },
  promesaCumplida: {
    quien: 'eisen', cara: 'happy',
    lineas: [
      'Cumplida. Así se hace.',
      'Una promesa menos. Se siente más liviano, ¿no?',
    ],
  },
  bolsas: {
    quien: 'eisen', cara: 'neutral',
    lineas: [
      'Cada bolsa en su lugar. Así se sabe con qué contás.',
      'Si el saldo de la app no coincide con el del banco, ajustalo. La verdad primero.',
    ],
  },
  tarjeta: {
    quien: 'fern', cara: 'cold',
    lineas: [
      'La tarjeta no es plata extra. Es plata del mes que viene.',
      'Revisemos el vencimiento y lo que queda por pagar. Cada detalle ayuda.',
    ],
  },
  bendiciones: {
    quien: 'heiter', cara: 'happy',
    lineas: [
      'La diosa no hace descuentos, pero los bancos sí. Anotalos y usalos el día que toca.',
      'Si ya tenías una compra prevista, podemos mirar si le corresponde un beneficio.',
      'Los reintegros llegan, pero tarde. Anotá cuánto te deben devolver y cuándo.',
    ],
  },
  reintegroAtrasado: {
    quien: 'heiter', cara: 'shock',
    lineas: [
      'Hay un reintegro que ya tendría que haber llegado. Revisá el extracto de la tarjeta.',
      'Un reintegro sigue pendiente. El registro puede ayudarte a consultar su estado.',
    ],
  },
  grupo: {
    quien: 'himmel', cara: 'happy',
    lineas: [
      'En un viaje los gastos se reparten entre todos. Así viajábamos nosotros.',
      'Cuentas claras, amistades largas. Hasta Eisen pagaba su parte.',
      'Anotá quién pagó qué. Dentro de diez años no te vas a acordar, y está bien que no importe.',
    ],
  },
  descanso: {
    quien: 'frieren', cara: 'sleepy',
    lineas: [
      '¿Ya es fin de semana? Estaba juntando hierbas. Los gastos pueden esperar diez minutos más.',
      'Es temprano. Los números no se van a ningún lado.',
    ],
  },
  gastoAnotado: {
    quien: 'frieren', cara: 'neutral',
    lineas: ['Anotado. Un pequeño detalle menos que guardar en la memoria.', 'Ya tiene su lugar en el registro. Podemos seguir el viaje.'],
  },
  ingresoAnotado: {
    quien: 'himmel', cara: 'happy',
    lineas: ['Una nueva entrada en el registro. Podemos pensar juntos su próximo destino.', 'Ingreso anotado. Un poco más de claridad para el camino que viene.'],
  },
  transferenciaAnotada: {
    quien: 'eisen', cara: 'neutral',
    lineas: ['Cambió de bolsa. Sigue siendo tu dinero; no es un gasto nuevo.', 'Origen y destino anotados. Todo en su lugar.'],
  },
  cuotasAnotadas: {
    quien: 'fern', cara: 'neutral',
    lineas: ['Las cuotas quedaron en sus fechas. Ahora podemos ver cómo se reparten.', 'Cada pago tiene su lugar en el calendario. El plan está a la vista.'],
  },
  ritualAnotado: {
    quien: 'heiter', cara: 'happy',
    lineas: ['El ritual quedó en el registro. Una cosa menos que recordar.', 'Los pequeños rituales sostienen el viaje. Este ya está anotado.'],
  },
  compartidoAnotado: {
    quien: 'himmel', cara: 'happy',
    lineas: ['Cada compañero tiene su parte. Compartir el camino también es llevar cuentas claras.', 'El gasto quedó repartido. Así todos pueden encontrar su lugar.'],
  },
  beneficioAnotado: {
    quien: 'heiter', cara: 'smug',
    lineas: ['Compra y beneficio anotados. Los reintegros pendientes también tienen su lugar.', 'Hasta los pequeños beneficios merecen una línea en el registro.'],
  },
  movimientoEditado: {
    quien: 'fern', cara: 'neutral',
    lineas: ['Detalle corregido. Un registro también se puede mejorar en el camino.', 'Los cambios quedaron guardados. Seguimos desde acá.'],
  },
  metaAporte: {
    quien: 'stark', cara: 'happy',
    lineas: ['¡Un paso más cerca! Los aportes pequeños también hacen un gran viaje.', 'La meta está un poco más cerca. Este paso ya cuenta.'],
  },
  metaRetiro: {
    quien: 'frieren', cara: 'neutral',
    lineas: ['La reserva está para ayudarte. Podemos continuar desde el nuevo saldo.', 'Los planes cambian. La meta puede acompañar ese cambio.'],
  },
  metaCreada: {
    quien: 'stark', cara: 'happy',
    lineas: ['¡Ya tenemos un destino! Ahora podemos avanzar paso a paso.', 'La meta quedó en el mapa. No hace falta llegar de una sola vez.'],
  },
  presupuestoRevisado: {
    quien: 'fern', cara: 'neutral',
    lineas: ['Un plan claro deja espacio para decidir. Lo revisamos cuando haga falta.', 'Primero observamos los detalles. Después elegimos el próximo paso.'],
  },
} satisfies Record<string, Reaccion>

export type ClaveReaccion = keyof typeof REACCIONES
export interface ReaccionElegida { quien: Quien; cara: Cara; readonly linea: string }

/** Las reacciones acompañan la operación; nunca juzgan una decisión de gasto. */
export function reaccionMovimiento(contexto: {
  tipo: 'gasto' | 'ingreso' | 'transferencia'
  editando: boolean
  primerGasto: boolean
  cuotas: number
  compartido: boolean
  ritual: boolean
  beneficio: boolean
  montoGs: number
  sueldoMensual: number
}): ClaveReaccion {
  if (contexto.editando) return 'movimientoEditado'
  if (contexto.tipo === 'transferencia') return 'transferenciaAnotada'
  if (contexto.tipo === 'ingreso') return 'ingresoAnotado'
  if (contexto.compartido) return 'compartidoAnotado'
  if (contexto.cuotas > 1) return 'cuotasAnotadas'
  if (contexto.ritual) return 'ritualAnotado'
  if (contexto.beneficio) return 'beneficioAnotado'
  if (contexto.primerGasto) return 'primerGasto'
  if (contexto.sueldoMensual > 0 && contexto.montoGs >= contexto.sueldoMensual * 0.2) return 'gastoGrande'
  return 'gastoAnotado'
}

/** Elige una frase, evitando repetir la última que se mostró. */
export function elegirLinea(clave: string): ReaccionElegida {
  const r = Object.prototype.hasOwnProperty.call(REACCIONES, clave)
    ? REACCIONES[clave as ClaveReaccion] : REACCIONES.bienvenida
  const memoria = `skyward.linea.${clave}`
  let previa = -1
  try {
    previa = Number(localStorage.getItem(memoria) ?? -1)
  } catch { /* modo privado: no pasa nada */ }
  let i = Math.floor(Math.random() * r.lineas.length)
  if (r.lineas.length > 1 && i === previa) i = (i + 1) % r.lineas.length
  try {
    localStorage.setItem(memoria, String(i))
  } catch { /* idem */ }
  // Se traduce al leer: una charla memorizada también cambia con el idioma.
  return { quien: r.quien, cara: r.cara, get linea() { return t(r.lineas[i]) } }
}

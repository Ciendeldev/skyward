import type { Quien } from '../ui/piezas'

export const PERSONAJES_MASCOTA: readonly Quien[] = ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']

/** Original lines inspired by each character's personality; never quotations from the anime. */
export const FRASES_MASCOTA: Record<Quien, readonly string[]> = {
  frieren: [
    'Este cofre tiene demasiados dientes.',
    'El interés compuesto necesita paciencia élfica.',
    'Busco un hechizo para ordenar recibos.',
    'Una siesta breve. Unos treinta años.',
    'Este grimorio promete doblar medias.',
    '¿Ese descuento también sirve para grimorios?',
    'El cofre juró que era inofensivo.',
    'Mi bastón no acepta pagos sin contacto.',
  ],
  fern: [
    'El pastel no se pesa con maná.',
    'Frieren, ese cofre acaba de bostezar.',
    'La mirada es gratis. El postre, aparte.',
    'Mis recibos están ordenados. Mis pensamientos, no.',
    'Reservé la última porción. Con mucha anticipación.',
    'El presupuesto sobrevivió. El pastel, veremos.',
    'Stark, respirar también cuenta como preparación.',
    'Mi cara seria vino sin instrucciones.',
  ],
  stark: [
    '¿Ese ruido fue el cofre o yo?',
    'El dragón parecía más chico desde lejos.',
    'Mi presupuesto no incluye dragones. Todavía.',
    'Valiente sí. Despierto, después del desayuno.',
    'El hacha pesa menos que esta charla.',
    'Practiqué mi entrada heroica. Tropecé dos veces.',
    'Conté las monedas. Ahora cuento hasta diez.',
    'Si corro, es parte del entrenamiento.',
  ],
  himmel: [
    'La estatua necesita mi mejor perfil.',
    'Rescaté el recibo. Nadie aplaudió todavía.',
    'Un héroe también compara precios. Con elegancia.',
    'El espejo insiste en acompañarnos.',
    'Dejé espacio para otra estatua. Mentalmente.',
    'Mi retrato necesita un marco heroico.',
    'La pose es gratis. Sostenerla cansa.',
    'Ordené las monedas por brillo heroico.',
  ],
  heiter: [
    'Estas uvas tienen un futuro prometedor.',
    'Mi descanso requiere una silla estratégica.',
    'Bendije los recibos. Siguen siendo recibos.',
    'La paciencia mejora con una buena merienda.',
    'El presupuesto no entiende de milagros.',
    'Estoy meditando. Los ronquidos son opcionales.',
    'Guardé provisiones. Las uvas están bajo vigilancia.',
    'El sermón será breve. La siesta, veremos.',
  ],
  eisen: [
    'El pan duro también sirve de escudo.',
    'Contar monedas fortalece menos que cargar leña.',
    'Disciplina. Desayuno. Disciplina. Otro desayuno.',
    'El hacha no cabe en el presupuesto.',
    'Este camino necesita menos charla y más pan.',
    'Entrené la paciencia. El horno sigue lento.',
    'Los recibos pesan poco. Se acumulan rápido.',
    'La montaña no acepta días de descanso.',
  ],
}

/** Returns a Spanish translation key; pass it to t() at display time. */
export function elegirFraseMascota(quien: Quien, anterior?: string, azar: () => number = Math.random): string {
  const opciones = FRASES_MASCOTA[quien].filter(frase => frase !== anterior)
  const valor = azar()
  const indice = Number.isFinite(valor) ? Math.max(0, Math.min(opciones.length - 1, Math.floor(valor * opciones.length))) : 0
  return opciones[indice]
}

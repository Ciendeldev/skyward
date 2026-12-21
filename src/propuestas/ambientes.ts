import pradera from './fondos/pradera-pixel-v2.png'
import biblioteca from './fondos/biblioteca-pixel-v2.png'
import norte from './fondos/norte-pixel-v2.png'
import meteoritos from './fondos/meteoritos-pixel-v3.png'
import flamme from './fondos/flamme-pixel-v3.png'
import azuluna from './fondos/azuluna-pixel-v3.png'
import rio from './fondos/rio-azuluna-pixel-v4.png'
import lago from './fondos/lago-estrellas-pixel-v4.png'
import bosque from './fondos/bosque-memorias-pixel-v4.png'
import bibliotecaLluvia from './fondos/biblioteca-lluvia-pixel-v4.png'

export const AMBIENTES = [
  {id: 'rio-azuluna', letra:'G', nombre:'El río de las flores azuluna', subtitulo:'Mañana · agua y nubes en movimiento', descripcion:'Flores azuluna junto a un puente medieval. El agua refleja la luz mientras las nubes cruzan el cielo.', imagen:rio, fuente:'https://frieren-anime.jp/story/ep02/'},
  {id: 'lago-estrellas', letra:'H', nombre:'La promesa de las estrellas', subtitulo:'Noche · reflejos y estrellas', descripcion:'Un lago entre ruinas, estrellas que titilan y meteoros ocasionales, inspirado en la promesa de volver a mirar el cielo.', imagen:lago, fuente:'https://frieren-anime.jp/story/ep01/'},
  {id: 'bosque-memorias', letra:'I', nombre:'El bosque de los recuerdos antiguos', subtitulo:'Bosque · cascadas y hojas', descripcion:'Ruinas cubiertas de musgo, pequeñas cascadas y hojas llevadas por el viento, evocando los caminos de Flamme.', imagen:bosque, fuente:'https://frieren-anime.jp/story/ep04/'},
  {id: 'biblioteca-lluvia', letra:'J', nombre:'Grimorios y lluvia', subtitulo:'Biblioteca · lluvia en la ventana', descripcion:'Una biblioteca de hechizos, luz de vela y lluvia tras el ventanal. Un refugio para revisar tus cuentas.', imagen:bibliotecaLluvia, fuente:'https://frieren-anime.jp/news/929/'},
  {id: 'pradera', letra:'A', nombre:'El camino de las flores', subtitulo:'Pradera · luz de mañana', descripcion:'Flores azules, un camino tranquilo y montañas lejanas. La opción más luminosa.', imagen:pradera},
  {id: 'biblioteca', letra:'B', nombre:'Una tarde entre grimorios', subtitulo:'Biblioteca · luz cálida', descripcion:'Madera, libros antiguos y una ventana al atardecer. Un refugio acogedor.', imagen:biblioteca},
  {id: 'norte', letra:'C', nombre:'El refugio del norte', subtitulo:'Invierno · luz de luna', descripcion:'Nieve, montañas y pequeñas ventanas encendidas. La opción más nocturna.', imagen:norte},
  {id: 'meteoritos', letra:'D', nombre:'Promesa bajo las estrellas', subtitulo:'Nuevo · lluvia de meteoros', descripcion:'Estelas lilas sobre un valle tranquilo, inspiradas en la lluvia de meteoros del comienzo del viaje.', imagen:meteoritos, fuente:'https://frieren-anime.jp/story/ep01/'},
  {id: 'flamme', letra:'E', nombre:'El bosque de los recuerdos', subtitulo:'Nuevo · sendero entre árboles', descripcion:'Un claro entre árboles antiguos y piedras cubiertas de musgo, inspirado en la búsqueda del manuscrito de Flamme.', imagen:flamme, fuente:'https://frieren-anime.jp/story/ep04/'},
  {id: 'azuluna', letra:'F', nombre:'Las flores que recordamos', subtitulo:'Nuevo · flores azules al atardecer', descripcion:'Flores azules, una aldea distante y un cielo lavanda, inspirados en las flores de la tierra de Himmel.', imagen:azuluna, fuente:'https://frieren-anime.jp/story/ep02/'},
] as const

export type AmbienteId = typeof AMBIENTES[number]['id']
export type ModoFondo = 'fijo' | 'rotacion' | 'hora'

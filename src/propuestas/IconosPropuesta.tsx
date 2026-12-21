import type { CSSProperties, ReactNode } from 'react'

export type FamiliaIcono = 'inventario' | 'grimorio' | 'insignias'
export const FAMILIAS_ICONO: {id: FamiliaIcono; nombre: string; detalle: string}[] = [
  { id: 'inventario', nombre: 'Inventario del viaje', detalle: 'Objetos a color, píxeles definidos y lectura rápida.' },
  { id: 'grimorio', nombre: 'Grabados del grimorio', detalle: 'Tinta lila y pergamino: más sobrio, como un libro de hechizos.' },
  { id: 'insignias', nombre: 'Insignias de la compañía', detalle: 'Medallones lila y oro con objetos a color. Más decorativo.' },
]
const r = (x:number,y:number,w:number,h:number,c:string) => <rect x={x} y={y} width={w} height={h} fill={`var(--i-${c})`} />
const p = (d:string,c:string) => <path d={d} fill={`var(--i-${c})`} />
const coin = (x=18,y=18) => <>{p(`M${x+2} ${y}h6v2h2v6h-2v2h-6v-2h-2v-6h2z`,'gold')}{r(x+3,y+2,2,6,'light')}{r(x+7,y+3,1,5,'brown')}</>
const book = <>{p('M6 7h8l2 2 2-2h8v18h-8l-2 2-2-2H6z','brown')}{r(7,8,7,15,'light')}{r(18,8,7,15,'light')}{r(15,10,2,15,'gold')}{r(9,11,4,1,'ink')}{r(9,14,4,1,'ink')}{r(9,17,4,1,'ink')}{p('M21 11v3h3v2h-3v4h-2v-4h-2v-2h2v-3z','lilac')}</>
const house = <>{p('M4 14 16 4l12 10v3h-3v11H7V17H4z','brown')}{p('M8 14 16 7l8 7v12H8z','light')}{r(13,17,6,9,'wood')}{r(10,15,3,4,'blue')}{r(20,15,3,4,'blue')}{r(22,7,3,5,'brown')}{r(17,21,1,2,'gold')}</>
const flower = <>{p('M15 15h2v13h-2z','green')}{p('M15 21h-5l-3-4h5zM17 24h5l3-4h-5z','green')}{p('M13 4h6v5h6v6h-5v5h-7v-5H7V9h6z','blue')}{p('M14 7h4v4h4v3h-4v3h-4v-3h-4v-3h4z','sky')}{r(14,11,4,4,'gold')}</>
const staff = <>{p('M12 4h8v2h3v9h-3v3h-3v11h-3V18h-3v-3H8V7h4z','gold')}{r(11,7,9,7,'red')}{r(13,6,5,2,'red')}{r(11,9,2,4,'pink')}{r(14,18,2,10,'wood')}{r(15,5,3,2,'light')}{r(17,11,3,3,'wine')}</>
const bag = <>{p('M9 5h14l-3 7 5 4 2 9-3 4H8l-3-4 2-9 5-4z','wood')}{r(10,11,12,3,'gold')}{p('M10 16h11l3 8-2 3H10l-2-3z','brown')}{coin(12,17)}</>
const glyphs: Record<string,ReactNode> = {
  alimentacion: <>{p('M5 14h22l-3 14H8z','wood')}{r(7,16,18,2,'gold')}{r(10,19,2,7,'brown')}{r(16,19,2,7,'brown')}{r(21,19,2,7,'brown')}{p('M6 13V8l3-3h4l2 3v5z','gold')}{r(9,7,2,4,'light')}{p('M17 14V8h4v6z','red')}{p('M19 8V5h5V3h3v4h-5v2z','green')}</>,
  restaurantes: <>{r(6,21,21,3,'brown')}{p('M8 19v-6l3-4h10l4 4v6z','wood')}{r(10,17,13,2,'gold')}{r(15,6,3,3,'gold')}{p('M11 4h1v3h-1zM21 3h1v4h-1z','lilac')}{r(5,24,23,2,'gold')}</>,
  vivienda: house,
  servicios: <>{p('M15 3h8l-5 10h7L12 30l3-13H8z','gold')}{p('M8 11 3 20v5l3 3h5l3-3v-5z','blue')}{r(5,21,2,4,'sky')}</>,
  telecomunicaciones: <>{r(8,4,16,25,'ink')}{r(10,6,12,19,'lilac')}{r(11,7,10,16,'sky')}{r(14,26,4,1,'gold')}{p('M12 12v-2h8v2zM14 14v-1h4v1zM15 17v-2h2v2z','ink')}</>,
  transporte: <>{p('M5 8h20l2 4v12H4V12z','lilac')}{r(7,10,16,8,'sky')}{r(14,10,2,8,'ink')}{r(7,20,4,2,'light')}{r(21,20,3,2,'gold')}{r(7,24,4,4,'ink')}{r(21,24,4,4,'ink')}{r(10,6,12,2,'gold')}</>,
  vehiculo: <>{p('M8 5h11v23H6V7z','red')}{r(9,8,8,7,'light')}{r(10,9,6,4,'sky')}{r(9,18,7,3,'gold')}{r(5,27,17,2,'brown')}{p('M19 10h4v3h3v12h-2V14h-2v11h-3z','ink')}{r(23,8,3,4,'gold')}</>,
  salud: <>{r(13,3,7,5,'brown')}{r(12,7,9,3,'gold')}{p('M12 10h9v4l5 5v7l-3 3H10l-3-3v-7l5-5z','sky')}{p('M9 20h15v6l-2 1H11l-2-1z','green')}{r(15,17,3,9,'light')}{r(12,20,9,3,'light')}{r(10,16,2,3,'light')}</>,
  'cuidado-personal': <>{p('M9 4h13l4 4v10l-4 4h-5v6h-4v-6H9l-4-4V8z','gold')}{p('M10 6h11l3 3v8l-4 3h-9l-4-3V9z','lilac')}{p('M11 7h9v3h-3v3h-3v4h-5V9z','sky')}{r(13,24,4,3,'brown')}</>,
  ropa: <>{p('M12 5h8l3 4 7 4-4 7-4-2v10H10V18l-4 2-4-7 7-4z','lilac')}{p('M12 5h8v3l-4 4-4-4z','light')}{r(15,12,2,14,'gold')}{r(11,25,10,2,'gold')}{r(6,15,3,2,'wine')}</>,
  educacion: book,
  ocio: <>{p('M4 8h24v16H4z','gold')}{p('M6 9h9v10l-4 4-5-4z','light')}{r(8,12,2,2,'ink')}{r(12,12,2,2,'ink')}{p('M9 17h4v2H9z','red')}{p('M17 6h10v13l-5 4-5-4z','lilac')}{r(19,10,2,2,'ink')}{r(23,10,2,2,'ink')}{p('M20 16h4v1h-4z','light')}</>,
  streaming: <>{p('M4 5h24v23H4z','brown')}{r(6,7,20,18,'wine')}{p('M13 10 22 16 13 22z','light')}{r(4,9,2,3,'gold')}{r(4,17,2,3,'gold')}{r(26,9,2,3,'gold')}{r(26,17,2,3,'gold')}</>,
  software: <>{r(5,5,23,21,'lilac')}{r(7,9,19,14,'sky')}{r(7,6,2,2,'gold')}{r(11,6,2,2,'pink')}{p('M12 12h3l-4 4 4 4h-3l-4-4zM21 12h-3l4 4-4 4h3l4-4z','ink')}{r(15,25,4,3,'gold')}</>,
  tecnologia: <>{r(4,5,24,18,'ink')}{r(6,7,20,13,'blue')}{p('M7 8h14l-5 5H7z','sky')}{r(14,23,4,4,'gold')}{r(10,27,12,2,'brown')}{r(18,17,7,2,'lilac')}</>,
  hogar: <>{p('M4 14h5v-4h14v4h5v14h-4v-3H8v3H4z','lilac')}{r(10,11,6,9,'pink')}{r(17,11,5,9,'pink')}{r(7,20,18,4,'wine')}{r(4,14,4,9,'lilac')}{r(24,14,4,9,'lilac')}{r(5,25,2,3,'gold')}{r(25,25,2,3,'gold')}</>,
  mascotas: <>{p('M9 17h4v-3h6v3h4l3 6-3 4H9l-3-4z','wood')}{r(4,9,5,7,'pink')}{r(11,5,5,7,'pink')}{r(19,5,5,7,'pink')}{r(26,10,4,6,'pink')}{r(12,20,8,4,'light')}</>,
  familia: <>{p('M7 6h6v7H7zM20 5h6v8h-6z','pink')}{p('M4 16h12v10H4z','lilac')}{p('M18 16h11v10H18z','green')}{p('M13 16h6v6h-6z','light')}{r(12,23,8,6,'gold')}</>,
  viajes: <>{r(11,4,11,3,'gold')}{r(10,6,2,4,'brown')}{r(21,6,2,4,'brown')}{p('M5 10h23v17H5z','wood')}{r(9,10,3,17,'gold')}{r(21,10,3,17,'gold')}{r(15,16,4,3,'light')}{r(7,27,3,2,'ink')}{r(23,27,3,2,'ink')}</>,
  seguros: <>{p('M16 3 28 7v11l-4 6-8 6-8-6-4-6V7z','gold')}{p('M16 6 25 9v8l-4 6-5 4-5-4-4-6V9z','blue')}{p('M15 9h3v6h6v3h-6v6h-3v-6H9v-3h6z','light')}</>,
  impuestos: <>{p('M9 4h16v22H9l-3 3H3v-5h5V4z','light')}{r(11,6,11,2,'gold')}{r(12,11,8,1,'brown')}{r(12,14,8,1,'brown')}{r(12,17,6,1,'brown')}{p('M24 18h4v3h3v5h-3v3h-4v-3h-3v-5h3z','red')}{r(24,22,4,3,'gold')}</>,
  regalos: <>{r(5,14,23,14,'lilac')}{r(4,11,25,6,'pink')}{r(14,11,5,17,'gold')}{p('M15 11H8V5h5l3 4 3-4h6v6h-7V8h4V7h-3l-3 4-4-4H10v2h5z','gold')}</>,
  trabajo: <>{r(11,4,11,7,'brown')}{r(13,6,7,4,'light')}{r(4,10,25,18,'wood')}{r(4,10,25,10,'brown')}{r(14,17,5,5,'gold')}{r(15,18,3,2,'light')}</>,
  comisiones: <>{coin(5,5)}{coin(18,18)}{p('M24 4h3L9 29H6z','lilac')}{r(26,5,2,3,'light')}</>,
  'otros-gastos': <>{p('M6 12h21v15H6z','wood')}{p('M6 11V7h3V5h15v2h3v4z','brown')}{r(8,12,3,14,'gold')}{r(22,12,3,14,'gold')}{r(7,12,19,5,'ink')}{p('M9 13h3v3H9zM15 13h3v3h-3zM21 13h3v3h-3z','light')}{r(15,20,4,3,'gold')}</>,
  sueldos: bag,
  honorarios: <>{book}{p('M25 3h4l-2 6-9 10-4 2 2-5z','blue')}{r(16,17,2,3,'gold')}</>,
  ventas: <>{r(6,13,22,16,'wood')}{p('M7 5h19l4 8H3z','wine')}{r(9,5,4,8,'light')}{r(18,5,4,8,'light')}{r(9,18,7,10,'brown')}{r(19,17,6,6,'gold')}</>,
  rendimientos: <>{r(5,25,23,3,'brown')}{r(7,19,4,6,'green')}{r(14,14,4,11,'green')}{r(21,7,4,18,'green')}{p('M6 15v-3l16-9h5v5h-3V6z','gold')}</>,
  alquileres: <>{house}{coin(21,20)}</>,
  pensiones: <>{r(5,6,22,22,'light')}{r(5,6,22,6,'lilac')}{r(9,3,3,6,'gold')}{r(21,3,3,6,'gold')}{r(8,15,4,3,'pink')}{r(14,15,4,3,'pink')}{r(8,21,4,3,'pink')}{coin(20,19)}</>,
  ayudas: <>{p('M3 20h5l3-4h8l3 3h7v4l-8 6H9l-6-3z','pink')}{r(3,20,4,9,'lilac')}{r(11,18,10,3,'light')}{coin(11,3)}</>,
  'otros-ingresos': <>{coin(9,12)}{p('M21 4h7v7h-3V8h-8v3h-3V6h7z','green')}{r(8,27,17,2,'gold')}</>,
  banco: <>{p('M3 11 16 3l13 8v3H3z','lilac')}{r(5,25,23,4,'gold')}{r(7,14,4,11,'light')}{r(14,14,4,11,'light')}{r(22,14,4,11,'light')}{r(14,8,4,3,'gold')}</>,
  baston: staff,
  flores: flower,
  grimorio: <>{r(7,4,19,25,'brown')}{r(9,5,15,21,'wine')}{r(10,7,12,2,'gold')}{r(10,23,12,2,'gold')}{r(10,9,2,14,'gold')}{r(21,9,2,14,'gold')}{p('M16 11h2v4h3v2h-3v4h-2v-4h-3v-2h3z','gold')}{r(8,27,17,2,'light')}{r(5,5,2,22,'wood')}</>,
  anillo: <>{p('M12 11h9l6 6v6l-6 6h-9l-6-6v-6z','gold')}{p('M13 15h7l3 4v3l-4 4h-5l-5-4v-3z','paper')}{p('M11 3h3l2 4 2-4h3v5l-3 4h-4l-3-4z','sky')}{r(14,5,4,5,'light')}</>,
}
export function IconoPropuesta({categoria, familia = 'inventario', tam = 48}: {categoria:string; familia?:FamiliaIcono; tam?:number}) {
  const monocromo = familia === 'grimorio'
  const palette = {ink:'#433446', light:monocromo?'#fbf0d8':'#fff4d9', gold:monocromo?'#a280b7':'#e3b85f', brown:monocromo?'#79518b':'#715247', wood:monocromo?'#b89ac3':'#bc926a', lilac:'#9473b9', blue:monocromo?'#9e83b3':'#647daf', sky:monocromo?'#d6bfdc':'#b2d5dd', green:monocromo?'#9473b9':'#749988', red:monocromo?'#9063a7':'#b54f66', pink:monocromo?'#d5b7db':'#dea8b7', wine:monocromo?'#684078':'#774057', paper:'#f6eedc'}
  const style = Object.fromEntries(Object.entries(palette).map(([k,v])=>[`--i-${k}`,v])) as CSSProperties
  return <svg className={`propuesta-icono icono-${familia}`} width={tam} height={tam} viewBox={familia === 'insignias' ? '-7 -7 46 46' : '-2 -2 36 36'} shapeRendering="crispEdges" aria-hidden="true" style={style}>
    {familia === 'grimorio' && <><path d="M0 0h32v32H0z" fill="#f6eedc"/><path d="M0 5V0h5M27 0h5v5M32 27v5h-5M5 32H0v-5" fill="none" stroke="#b293bd" strokeWidth="1"/></>}
    {familia === 'insignias' && <><path d="M4-6h24l10 10v24L28 38H4L-6 28V4z" fill="#574164"/><path d="M4-4h24l8 8v24l-8 8H4l-8-8V4z" fill="#d6b980"/><path d="M5-2h22l7 7v22l-7 7H5l-7-7V5z" fill="#ede2f1"/><path d="M13-4h6v3h-6zM13 33h6v3h-6z" fill="#faf0cf"/></>}
    <g>{glyphs[categoria] ?? bag}</g>
  </svg>
}

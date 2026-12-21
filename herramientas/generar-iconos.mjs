// Iconos SVG nativos: cuadrícula 24px, contornos enteros, sin filtros ni raster.
// Motivos contrastados con las fichas visuales oficiales; ver docs/ANIMACIONES-Y-PREVIEW.md.
import { writeFileSync } from 'node:fs'
const iconos = {
  staff: [
    ['#65503b', 'M9 1h5v2h-4v1H8v2H7v4h1v2h3v2H8v-1H6v-2H5V5h1V3h3zM17 5h2v6h-1v2h-3v2h-4v-3h4v-1h2z'],
    ['#e6c977', 'M9 2h4v1h-3v1H8v2H7v4h1v2h3v1H8v-1H6V6h1V4h2zM17 6h1v5h-1v2h-4v-1h3v-2h1z'],
    ['#863a43', 'M10 4h4v1h2v5h-2v1h-4v-1H9V6h1zM11 14h3v8h-3z'],
    ['#df4e61', 'M10 5h4v1h1v3h-1v1h-4V9H9V7h1zM12 15h1v6h-1z'],
    ['#fff1d9', 'M11 5h2v1h-2z'], ['#e6c977', 'M11 14h3v2h-3zM11 21h3v2h-3z'],
    ['#b64a53', 'M16 13h1v6h-1zM15 19h3v2h-1v1h-1v-1h-1z'],
  ],
  grimoire: [
    ['#4c3540', 'M4 2h15v1h1v18h-1v1H4v-1H3V3h1z'], ['#784857', 'M5 3h13v16H5z'],
    ['#55353f', 'M4 3h2v17H4z'], ['#cfb072', 'M7 4h10v1H7zM7 5h1v12H7zM16 5h1v12h-1zM7 17h10v1H7z'],
    ['#b99560', 'M11 7h2v3h-2zM9 10h2v2H9zM13 10h2v2h-2zM11 12h2v3h-2z'],
    ['#f2e1bd', 'M6 20h12v1H6z'], ['#bca67d', 'M18 4h1v16h-1z'], ['#bb695c', 'M14 19h2v4h-1v-1h-1z'],
  ],
  flower: [
    ['#426d5a', 'M11 12h2v10h-2zM6 16h3v1h2v3H8v-1H6zM15 15h4v2h-2v2h-4v-2h2z'],
    ['#76a188', 'M7 16h2v1h2v1H8v-1H7zM15 16h3v1h-3z'],
    ['#4d609a', 'M9 2h5v1h1v4h4v1h1v4h-1v1h-4v5h-1v1H9v-1H8v-4H4v-1H3V9h1V8h4V3h1z'],
    ['#8cabdf', 'M9 3h5v4h-1v2h-3V7H9zM4 9h4v1h2v3H5v-1H4zM14 8h5v4h-5v1h-1v-3h1zM10 13h3v1h1v4H9v-4h1z'],
    ['#c5d8f1', 'M10 3h3v2h-3zM4 9h3v1H4zM16 8h3v1h-3zM10 16h3v2h-3z'],
    ['#f5da85', 'M10 9h3v1h1v3h-4z'], ['#a77838', 'M11 11h2v2h-2z'],
  ],
  mimic: [
    ['#4a373e', 'M5 3h14v1h2v2h1v6H2V6h1V4h2zM2 13h20v7h-2v2H4v-2H2z'],
    ['#92614b', 'M5 4h14v1h2v6H3V6h2zM3 14h18v5h-2v2H5v-2H3z'],
    ['#c49662', 'M5 4h2v7H5zM17 4h2v7h-2zM3 17h18v2H3zM5 19h2v2H5zM17 19h2v2h-2z'],
    ['#3c293b', 'M3 10h18v6H3z'],
    ['#f9e8c4', 'M4 10h3v3H6v-1H5v-1H4zM9 10h3v3h-1v-1h-1v-1H9zM16 10h3v3h-1v-1h-1v-1h-1zM6 14h1v2H5v-1h1zM17 14h1v1h1v1h-3v-1h1z'],
    ['#c9657a', 'M10 14h4v2h2v2h-5v-1h-1z'], ['#f0cf7e', 'M10 5h4v4h-4z'], ['#6c4c42', 'M11 6h2v2h-2z'],
  ],
  bag: [
    ['#5a493b', 'M7 2h10v4h-2v2h2v2h2v2h2v7h-2v2H5v-2H3v-7h2v-2h2V8h2V6H7z'],
    ['#b99062', 'M8 3h3v3h2V3h3v3h-2v3h2v2h2v2h2v5h-2v2H6v-2H4v-5h2v-2h2V9h2V6H8z'],
    ['#dec28a', 'M7 12h2v6H6v-4h1zM10 3h1v3h-1z'], ['#745344', 'M8 7h8v2H8zM15 9h2v4h-2z'],
    ['#ead2a3', 'M11 11h3v1h1v2h-2v-1h-1v3h1v-1h2v2h-1v1h-3v-1h-1v-5h1z'],
  ],
  sword: [
    ['#596876', 'M11 1h2v2h2v12H9V3h2z'], ['#d4e4e8', 'M11 3h2v11h-3V5h1z'], ['#94afc6', 'M13 4h1v10h-1z'],
    ['#81744c', 'M5 13h3v1h8v-1h3v4h-6v5h-2v-5H5z'], ['#e4c87f', 'M6 14h2v1h8v-1h2v2H6zM10 21h4v2h-4z'],
    ['#566da3', 'M11 17h2v4h-2z'], ['#8eacdc', 'M11 18h1v2h-1z'],
  ],
  ring: [
    ['#7a858c', 'M7 9h10v1h2v2h1v6h-1v2h-2v1H7v-1H5v-2H4v-6h1v-2h2z'],
    ['#d8e2e4', 'M7 10h10v1h2v7h-1v2H6v-2H5v-5h1v-2h1z'], ['#758390', 'M9 12h6v1h2v4h-1v2H8v-2H7v-4h2z'],
    ['#e8eddf', 'M10 13h4v1h2v3h-1v1H9v-1H8v-3h2z'], ['#687eae', 'M10 2h3v3h4v3h-3v3h-4V9H7V5h3z'],
    ['#acc6e4', 'M11 3h1v3h3v1h-3v3h-1V7H8V6h3z'], ['#f0d69a', 'M11 6h2v2h-2z'],
  ],
  journey: [
    ['#59746b', 'M2 5h6V3h8v2h6v16h-7v-2H8v2H2z'], ['#ebdcb1', 'M3 6h5v14H3zM9 4h6v14H9zM16 6h5v14h-5z'],
    ['#c7bc8b', 'M7 6h1v14H7zM14 4h1v14h-1z'], ['#668e78', 'M4 8h2v2H4zM17 16h3v2h-3zM10 5h3v2h-3z'],
    ['#bc8172', 'M4 16h2v1H4zM6 14h2v1H6zM9 12h2v1H9zM12 10h2v1h-2zM16 8h4v1h-4zM17 7h2v3h-2z'],
  ],
}
for (const [nombre, capas] of Object.entries(iconos)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">\n${capas.map(([color, d]) => `  <path fill="${color}" d="${d}"/>`).join('\n')}\n</svg>\n`
  writeFileSync(new URL(`../src/arte/iconos/${nombre}.svg`, import.meta.url), svg)
}
console.log(`${Object.keys(iconos).length} iconos SVG generados.`)

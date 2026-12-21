import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { codigoWorker } from './worker-pwa.mjs'

const assets = await readdir(new URL('../dist/assets/', import.meta.url))
const basicos = assets.filter(nombre => /\.(js|css|png)$/.test(nombre)
  || /(?:pixelify-sans-latin|noto-sans-latin)-.*\.woff2$/.test(nombre))
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
const revision = createHash('sha256').update(html + basicos.join('|')).digest('hex').slice(0, 16)
const rutas = ['/index.html', '/manifest.webmanifest', '/icons/skyward.svg', '/icons/frieren.png', ...basicos.map(n => `/assets/${n}`)]
const worker = codigoWorker(revision, rutas)
await writeFile(new URL('../dist/sw.js', import.meta.url), worker)
process.stdout.write(`PWA ${revision}: ${rutas.length} recursos básicos, datos privados fuera de la caché.\n`)

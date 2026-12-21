/** Pixel regressions for three observed rectangular cuts. No app, browser or database imports. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
import { test } from 'node:test'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const secuencias = JSON.parse(fs.readFileSync(path.join(raiz, 'src/arte/animaciones/secuencias.json'), 'utf8'))

// LibreSprite exports RGBA8 PNGs without interlacing. Decode the five PNG scanline
// filters so alpha can be checked without adding an image-editing dependency.
function leerRgba(archivo) {
  const png = fs.readFileSync(archivo)
  assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  let ancho, alto
  const idat = []
  for (let offset = 8; offset < png.length;) {
    const longitud = png.readUInt32BE(offset)
    const tipo = png.toString('ascii', offset + 4, offset + 8)
    const datos = png.subarray(offset + 8, offset + 8 + longitud)
    if (tipo === 'IHDR') {
      ancho = datos.readUInt32BE(0)
      alto = datos.readUInt32BE(4)
      assert.deepEqual([...datos.subarray(8)], [8, 6, 0, 0, 0], 'Se esperaba PNG RGBA8 sin entrelazado')
    }
    if (tipo === 'IDAT') idat.push(datos)
    offset += longitud + 12
    if (tipo === 'IEND') break
  }
  assert.ok(ancho > 0 && alto > 0 && idat.length > 0)
  const fila = ancho * 4
  const comprimido = inflateSync(Buffer.concat(idat))
  assert.equal(comprimido.length, (fila + 1) * alto)
  const rgba = Buffer.alloc(fila * alto)
  function paeth(a, b, c) {
    const p = a + b - c
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }
  for (let y = 0; y < alto; y++) {
    const inicio = y * (fila + 1)
    const filtro = comprimido[inicio]
    assert.ok(filtro >= 0 && filtro <= 4, 'Filtro PNG válido')
    for (let x = 0; x < fila; x++) {
      const posicion = y * fila + x
      const izquierda = x >= 4 ? rgba[posicion - 4] : 0
      const arriba = y > 0 ? rgba[posicion - fila] : 0
      const diagonal = y > 0 && x >= 4 ? rgba[posicion - fila - 4] : 0
      const predictor = filtro === 0 ? 0 : filtro === 1 ? izquierda : filtro === 2 ? arriba
        : filtro === 3 ? Math.floor((izquierda + arriba) / 2) : paeth(izquierda, arriba, diagonal)
      rgba[posicion] = (comprimido[inicio + 1 + x] + predictor) & 255
    }
  }
  return { ancho, alto, alpha: (x, y) => rgba[(y * ancho + x) * 4 + 3] }
}

const casos = [
  // All coordinates are local to the 96×96 frame, with exclusive right/bottom.
  // These are interior regions of the approved silhouette, not an outline lock.
  { quien: 'eisen', frame: 35, zona: [27, 65, 36, 82], nombre: 'saludar conserva barba y torso detrás del brazo' },
  { quien: 'frieren', frame: 43, zona: [30, 45, 32, 57], nombre: 'leer conserva la unión vertical del cabello' },
  { quien: 'heiter', frame: 67, zona: [62, 68, 70, 76], nombre: 'pensar conserva la continuidad bajo la manga' },
]

for (const { quien, frame, zona, nombre } of casos) {
  test(`${quien}: ${nombre}`, () => {
    const hoja = leerRgba(path.join(raiz, 'src/arte/animaciones', `${quien}.png`))
    const columnas = hoja.ancho / 96
    assert.ok(Number.isInteger(columnas) && columnas > 0)
    const origenX = (frame % columnas) * 96
    const origenY = Math.floor(frame / columnas) * 96
    assert.ok(origenY + 96 <= hoja.alto)
    const cortes = []
    const [izquierda, arriba, derecha, abajo] = zona
    for (let y = arriba; y < abajo; y++) for (let x = izquierda; x < derecha; x++) {
      assert.ok(hoja.alpha(x, y) > 0, `La referencia neutral contiene el interior protegido en ${x},${y}`)
      if (hoja.alpha(origenX + x, origenY + y) === 0) cortes.push([x, y])
    }
    // Colours, fingers and external contours may change; these interior regions
    // must not become transparent rectangles when an arm or prop moves.
    assert.deepEqual(cortes, [], `El frame ${frame} abre un corte transparente en la zona protegida`)
  })
}

for (const quien of secuencias.personajes) {
  test(`${quien}: los ocho fotogramas de Dormir conservan la silueta al cambiar la expresión`, () => {
    const hoja = leerRgba(path.join(raiz, 'src/arte/animaciones', `${quien}.png`))
    // Regression for the reported frame 53 and the rest of the same sequence:
    // the sleeping expression changes eyes and adds Zs, but does not cut apart
    // the head, hair, neck or body. RGB and newly added pixels remain unrestricted.
    const inicio = secuencias.estados.dormir.fila * secuencias.columnas
    for (let frame = inicio; frame < inicio + secuencias.columnas; frame++) {
      const origenX = frame % secuencias.columnas * 96
      const origenY = Math.floor(frame / secuencias.columnas) * 96
      let perdidos = 0
      for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
        if (hoja.alpha(x, y) > 0 && hoja.alpha(origenX + x, origenY + y) === 0) perdidos++
      }
      assert.equal(perdidos, 0, `Dormir frame ${frame} elimina ${perdidos} píxeles opacos del personaje neutral`)
    }
  })
}

for (const quien of secuencias.personajes) {
  test(`${quien}: las actuaciones nativas no añaden partículas o símbolos separados del personaje`, () => {
    const hoja = leerRgba(path.join(raiz, 'src/arte/animaciones', `${quien}.png`))
    for (const [estado, { fila }] of Object.entries(secuencias.estados)) for (let cuadro = 0; cuadro < secuencias.columnas; cuadro++) {
      const visitados = new Uint8Array(96 * 96)
      const dx = estado === 'sorpresa' ? [0, -1, -3, -2, -1, 0, 0, 0][cuadro] : 0
      const alfa = (x, y) => hoja.alpha(cuadro * 96 + x, fila * 96 + y)
      for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
        if (visitados[y * 96 + x] || !alfa(x, y)) continue
        const pendientes = [[x, y]]
        visitados[y * 96 + x] = 1
        let conectado = false
        for (let i = 0; i < pendientes.length; i++) {
          const [cx, cy] = pendientes[i]
          if (cx - dx >= 0 && cx - dx < 96 && hoja.alpha(cx - dx, cy)) conectado = true
          for (let vy = -1; vy <= 1; vy++) for (let vx = -1; vx <= 1; vx++) {
            const nx = cx + vx, ny = cy + vy
            if (nx < 0 || nx >= 96 || ny < 0 || ny >= 96 || visitados[ny * 96 + nx] || !alfa(nx, ny)) continue
            visitados[ny * 96 + nx] = 1
            pendientes.push([nx, ny])
          }
        }
        assert.ok(conectado, `${estado}, cuadro ${cuadro}: objeto flotante nuevo desde ${x},${y}`)
      }
    }
  })
}

// The new expressions redraw eyelids and mouth, and move the free arm or boots.
// They do not move the upper head or slice its hair/helmet into separate pieces.
// Protect opacity only: facial colours, the hand in front and added props can vary.
const limiteCabeza = { frieren: 70, fern: 71, stark: 70, himmel: 55, heiter: 60, eisen: 60 }
for (const quien of secuencias.personajes) {
  test(`${quien}: los seis gestos nuevos no abren huecos en cabeza, pelo o casco`, () => {
    const hoja = leerRgba(path.join(raiz, 'src/arte/animaciones', `${quien}.png`))
    for (const estado of ['reir', 'comer', 'bailar', 'estornudar', 'bostezar', 'presumir']) {
      const fila = secuencias.estados[estado]?.fila
      assert.ok(Number.isInteger(fila), `Falta el estado ${estado}`)
      for (let cuadro = 0; cuadro < secuencias.columnas; cuadro++) {
        const cortes = []
        for (let y = 0; y < limiteCabeza[quien]; y++) for (let x = 0; x < 96; x++) {
          if (hoja.alpha(x, y) > 0 && hoja.alpha(cuadro * 96 + x, fila * 96 + y) === 0) cortes.push([x, y])
        }
        assert.deepEqual(cortes, [], `${estado}, cuadro ${cuadro}: cortes transparentes en la silueta protegida`)
      }
    }
  })
}

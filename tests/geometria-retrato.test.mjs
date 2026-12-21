import assert from 'node:assert/strict'
import fs from 'node:fs'
import { inflateSync } from 'node:zlib'
import { test } from 'node:test'
import ts from 'typescript'

const codigo = ts.transpileModule(fs.readFileSync(new URL('../src/personajes/geometriaRetrato.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const { geometriaRetrato, fotogramaDeProgreso, limitarFotograma } = await import(`data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`)
const secuencias = JSON.parse(fs.readFileSync(new URL('../src/arte/animaciones/secuencias.json', import.meta.url), 'utf8'))
const personajes = ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']
const tamaños = Array.from({ length: 320 - 32 + 1 }, (_, i) => i + 32)
const cerca = (actual, esperado) => assert.ok(Math.abs(actual - esperado) < 1e-8, `${actual} != ${esperado}`)
// Franja central del cuerpo original: omite armas, cuernos y, en Himmel,
// la punta de capa de la última fila, por debajo de las suelas.
const cuerpos = {
  frieren: { ancho: 50, alto: 55, franja: [3, 0, 30, 55], cabeza: 12, pies: 55 },
  fern: { ancho: 38, alto: 44, franja: [4, 0, 28, 44], cabeza: 2, pies: 44 },
  stark: { ancho: 59, alto: 45, franja: [4, 0, 28, 45], cabeza: 0, pies: 44 },
  himmel: { ancho: 50, alto: 80, franja: [8, 0, 42, 79], cabeza: 0, pies: 79 },
  heiter: { ancho: 57, alto: 77, franja: [10, 0, 45, 77], cabeza: 0, pies: 77 },
  eisen: { ancho: 82, alto: 72, franja: [20, 0, 42, 72], cabeza: 8, pies: 72 },
}

test('Frieren conserva escala, caja, ancla y pies al pasar a ambas escenas especiales', () => {
  for (const tam of tamaños) {
    const base = geometriaRetrato('frieren', tam)
    for (const hoja of ['magia', 'mimico']) {
      const escena = geometriaRetrato('frieren', tam, hoja)
      assert.equal(escena.escala, base.escala)
      assert.equal(escena.tamaño, tam)
      assert.equal(escena.anclaX, base.anclaX)
      assert.equal(escena.piesY, base.piesY)
      assert.deepEqual(escena.cajaVisible, base.cajaVisible)
    }
  }
  assert.equal(geometriaRetrato('frieren', 192).escala, 2)
  assert.equal(geometriaRetrato('frieren', 192, 'magia').tamaño, 192)
})

test('los mismos píxeles del cuerpo coinciden: origen nativo23/33, magia36/29 y mímico20/29', () => {
  for (const tam of tamaños) {
    const base = geometriaRetrato('frieren', tam)
    const x = base.izquierda + 23 * base.escala
    const y = base.arriba + 33 * base.escala
    for (const [hoja, origenX] of [['magia', 36], ['mimico', 20]]) {
      const escena = geometriaRetrato('frieren', tam, hoja)
      cerca(escena.izquierda + origenX * escena.escala, x)
      cerca(escena.arriba + 29 * escena.escala, y)
      cerca(escena.arriba + 84 * escena.escala, base.arriba + 88 * base.escala)
    }
  }
})

test('la envolvente completa cabe y las escalas enteras mantienen posiciones enteras', () => {
  for (const quien of personajes) for (const tam of tamaños) {
    const g = geometriaRetrato(quien, tam)
    const [x0, y0, x1, y1] = g.cajaVisible
    assert.ok(x0 >= -1e-8 && y0 >= -1e-8 && x1 <= tam + 1e-8 && y1 <= tam + 1e-8, `${quien}/${tam}: ${g.cajaVisible}`)
    if (Number.isInteger(g.escala) && Number.isInteger(g.piesY)) {
      assert.ok(Number.isInteger(g.izquierda))
      assert.ok(Number.isInteger(g.arriba))
    }
  }
})

test('Eisen es más bajo y todos comparten la línea de suelas entre 32 y 320px', () => {
  for (const tam of tamaños) {
    const referencia = geometriaRetrato('frieren', tam)
    const alturaReferencia = 43 * referencia.escala
    for (const quien of personajes) {
      const g = geometriaRetrato(quien, tam), cuerpo = cuerpos[quien]
      const altura = (cuerpo.pies - cuerpo.cabeza) * g.escala
      const objetivo = alturaReferencia * (quien === 'eisen' ? 0.72 : 1)
      assert.ok(Math.abs(altura - objetivo) / objetivo <= 0.03 + 1e-8,
        `${quien}/${tam}: ${altura}px frente a ${objetivo}px`)
      cerca(g.piesY, referencia.piesY)
      // Los originales se colocan con su borde inferior en88. Las suelas de
      // Stark/Himmel terminan un píxel antes y deben compensarse en el encuadre.
      cerca(g.arriba + (88 - cuerpo.alto + cuerpo.pies) * g.escala, referencia.piesY)
      if (tam === 192) assert.ok(quien === 'eisen' ? altura >= 61 && altura <= 63 : altura >= 84 && altura <= 90, `${quien}: ${altura}px`)
      if (quien === 'eisen') {
        // Incluso con los cuernos (79px originales), sigue por debajo del cuerpo de Frieren.
        assert.ok(79 * g.escala < alturaReferencia, `Eisen/${tam}: el casco vuelve a hacerlo más alto`)
      }
    }
  }
})

test('normalizar reduce a los grandes sin ampliar las referencias Frieren y Stark', () => {
  for (const tam of tamaños) {
    for (const [quien, ancho, alto] of [['frieren', 96, 76], ['stark', 68, 64]]) {
      const maximaAnterior = Math.min(tam / ancho, tam / alto)
      const anterior = maximaAnterior >= 1 ? Math.floor(maximaAnterior) : maximaAnterior
      assert.ok(geometriaRetrato(quien, tam).escala <= anterior + 1e-8, `${quien}/${tam} se agrandó`)
    }
  }
  assert.equal(geometriaRetrato('frieren', 192).escala, 2)
  assert.equal(geometriaRetrato('stark', 192).escala, 2)
  assert.equal(geometriaRetrato('fern', 192).escala, 2)
  for (const quien of ['himmel', 'heiter', 'eisen']) assert.ok(geometriaRetrato(quien, 192).escala < 2)
})

test('el paso a paso alcanza el primero y el último tanto en 8 como en 24 fotogramas', () => {
  for (const cantidad of [8, 24]) {
    assert.equal(fotogramaDeProgreso(0, cantidad), 0)
    assert.equal(fotogramaDeProgreso(1, cantidad), cantidad - 1)
    assert.equal(fotogramaDeProgreso(-10, cantidad), 0)
    assert.equal(fotogramaDeProgreso(10, cantidad), cantidad - 1)
    assert.equal(fotogramaDeProgreso(NaN, cantidad), 0)
    for (let i = 0; i < cantidad; i++) assert.equal(fotogramaDeProgreso(i / (cantidad - 1), cantidad), i)
  }
})

test('un fotograma previo de escena de 24 nunca selecciona otra fila en una pose de 8', () => {
  assert.equal(limitarFotograma(23, 8), 7)
  assert.equal(limitarFotograma(-1, 8), 0)
  assert.equal(limitarFotograma(7, 24), 7)
})

/** Sólo lectura: canal alfa PNG RGBA8 exportado por LibreSprite, sin dependencias. */
function cajasAlfa(ruta, celdaAncho, celdaAlto, franja = [0, 0, celdaAncho, celdaAlto]) {
  const archivo = fs.readFileSync(new URL(ruta, import.meta.url))
  assert.equal(archivo.subarray(1, 4).toString(), 'PNG')
  assert.equal(archivo[24], 8, 'bit depth RGBA8')
  assert.equal(archivo[25], 6, 'color type RGBA')
  assert.equal(archivo[28], 0, 'PNG sin interlace')
  const ancho = archivo.readUInt32BE(16), alto = archivo.readUInt32BE(20)
  const trozos = []
  for (let i = 8; i < archivo.length;) {
    const longitud = archivo.readUInt32BE(i)
    if (archivo.subarray(i + 4, i + 8).toString() === 'IDAT') trozos.push(archivo.subarray(i + 8, i + 8 + longitud))
    i += longitud + 12
  }
  const datos = inflateSync(Buffer.concat(trozos))
  const alfa = new Uint8Array(ancho * alto)
  const paso = ancho * 4 + 1
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    const tipo = datos[y * paso], a = x ? alfa[y * ancho + x - 1] : 0
    const b = y ? alfa[(y - 1) * ancho + x] : 0, c = x && y ? alfa[(y - 1) * ancho + x - 1] : 0
    assert.ok(tipo <= 4)
    const previo = tipo === 0 ? 0 : tipo === 1 ? a : tipo === 2 ? b : tipo === 3 ? Math.floor((a + b) / 2) : paeth(a, b, c)
    alfa[y * ancho + x] = (datos[y * paso + 1 + x * 4 + 3] + previo) & 255
  }
  assert.equal(ancho % celdaAncho, 0)
  assert.equal(alto % celdaAlto, 0)
  const cajas = []
  for (let fila = 0; fila < alto / celdaAlto; fila++) for (let col = 0; col < ancho / celdaAncho; col++) {
    const caja = [Infinity, Infinity, 0, 0]
    for (let y = franja[1]; y < franja[3]; y++) for (let x = franja[0]; x < franja[2]; x++) {
      if (!alfa[(fila * celdaAlto + y) * ancho + col * celdaAncho + x]) continue
      caja[0] = Math.min(caja[0], x); caja[1] = Math.min(caja[1], y)
      caja[2] = Math.max(caja[2], x + 1); caja[3] = Math.max(caja[3], y + 1)
    }
    assert.ok(Number.isFinite(caja[0]), `fotograma vacío ${fila}/${col}`)
    cajas.push(caja)
  }
  return cajas
}

test('las alturas corporales usadas para normalizar coinciden con los píxeles originales', () => {
  for (const quien of personajes) {
    const cuerpo = cuerpos[quien]
    const [caja] = cajasAlfa(`../src/arte/chibi/${quien}.png`, cuerpo.ancho, cuerpo.alto, cuerpo.franja)
    assert.equal(caja[1], cuerpo.cabeza, `${quien}: cabeza`)
    assert.equal(caja[3], cuerpo.pies, `${quien}: suelas`)
  }
})

test('ningún píxel de todas las actuaciones nativas y 48 especiales queda fuera del encuadre', () => {
  const hojas = personajes.map(quien => ({ quien, hoja: 'normal', ancho: 96, cantidad: secuencias.filas * secuencias.columnas,
    ruta: `../src/arte/animaciones/${quien}.png` }))
  hojas.push(...['magia', 'mimico'].map(hoja => ({ quien: 'frieren', hoja, ancho: 112, cantidad: 24,
    ruta: `../src/propuestas/animacion/arte/${hoja}.png` })))
  for (const { quien, hoja, ancho, cantidad, ruta } of hojas) {
    const cajas = cajasAlfa(ruta, ancho, 96)
    assert.equal(cajas.length, cantidad)
    for (const tam of tamaños) {
      const g = geometriaRetrato(quien, tam, hoja)
      cajas.forEach(([x0, y0, x1, y1], i) => {
        assert.ok(g.izquierda + x0 * g.escala >= -1e-8 && g.arriba + y0 * g.escala >= -1e-8 &&
          g.izquierda + x1 * g.escala <= tam + 1e-8 && g.arriba + y1 * g.escala <= tam + 1e-8,
        `${quien}/${hoja} frame${i} a${tam}px recortado`)
      })
    }
  }
})

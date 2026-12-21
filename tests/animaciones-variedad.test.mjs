/** Animation selection and on-disk contracts only: no browser, timers or IndexedDB. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()
function cargar(archivo) {
  let ruta = path.resolve(raiz, archivo)
  if (!path.extname(ruta)) ruta += '.ts'
  if (ruta.endsWith('.json')) return JSON.parse(fs.readFileSync(ruta, 'utf8'))
  assert.ok(ruta.startsWith(path.join(raiz, 'src', 'personajes') + path.sep), 'La selección de actuaciones debe ser independiente de IndexedDB y de la UI')
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }
  cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, resolveJsonModule: true, esModuleInterop: true },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(nombre => cargar(path.resolve(path.dirname(ruta), nombre)), modulo, modulo.exports)
  return modulo.exports
}

const { GESTOS_ANIMADOS, RUTINAS, siguienteGesto, gestosDeSeccion } = cargar('src/personajes/actuaciones.ts')
const { elegirReaccionGasto, contextoDelGasto } = cargar('src/personajes/reaccionesGastos.ts')
const secuencias = JSON.parse(fs.readFileSync(path.join(raiz, 'src/arte/animaciones/secuencias.json'), 'utf8'))
const personajes = ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']
const acciones = GESTOS_ANIMADOS.filter(gesto => gesto !== 'reposo')
const categorias = [
  ['alimentacion', 'comida'], ['vivienda', 'hogar'], ['viajes', 'viaje'],
  ['salud', 'bienestar'], ['educacion', 'aprendizaje'], ['ocio', 'ocio'], ['comisiones', 'general'],
]

test('el reparto tiene seis personajes y todas las acciones registradas además del reposo', () => {
  assert.deepEqual(Object.keys(RUTINAS).sort(), [...personajes].sort())
  assert.equal(GESTOS_ANIMADOS.length, Object.keys(secuencias.estados).length)
  assert.equal(new Set(GESTOS_ANIMADOS).size, GESTOS_ANIMADOS.length)
  assert.equal(acciones.length, GESTOS_ANIMADOS.length - 1)
  assert.deepEqual(Object.keys(secuencias.estados).sort(), [...GESTOS_ANIMADOS].sort())
})

for (const quien of personajes) {
  test(`${quien}: recorre todas sus acciones sin repetir hasta agotar la rutina`, () => {
    const opciones = Object.freeze([...RUTINAS[quien]])
    assert.equal(opciones.length, acciones.length)
    assert.deepEqual([...new Set(opciones)].sort(), [...acciones].sort())
    const visitadas = []
    let anterior
    for (let n = 0; n < opciones.length * 2; n++) {
      const siguiente = siguienteGesto(opciones, anterior)
      assert.notEqual(siguiente, anterior)
      assert.ok(acciones.includes(siguiente))
      visitadas.push(siguiente)
      anterior = siguiente
    }
    assert.equal(new Set(visitadas.slice(0, acciones.length)).size, acciones.length)
    assert.deepEqual(visitadas.slice(acciones.length), visitadas.slice(0, acciones.length), 'Sólo repetir después de completar la vuelta')
    assert.deepEqual(opciones, RUTINAS[quien], 'No mutar el catálogo durante la reproducción')
  })
}

test('las secciones ofrecen al menos seis actuaciones y nunca quedan en una alternancia A/B', () => {
  const secciones = ['aussicht', 'chronik', 'beutel', 'vorrat', 'schatzkammer', 'rituale', 'segen', 'gefaehrten', 'versprechen', 'zauberbuch', 'zirkel', 'desconocida']
  for (const seccion of secciones) {
    const opciones = gestosDeSeccion(seccion)
    assert.ok(opciones.length >= 6, seccion)
    assert.equal(new Set(opciones).size, opciones.length, `${seccion}: no duplicar estados para aparentar variedad`)
    assert.ok(opciones.every(gesto => acciones.includes(gesto)), `${seccion}: sólo acciones dibujadas`)
    const vistos = new Set()
    let anterior
    for (let n = 0; n < opciones.length; n++) {
      const siguiente = siguienteGesto(opciones, anterior)
      assert.notEqual(siguiente, anterior)
      assert.equal(vistos.has(siguiente), false, `${seccion}: agotar opciones antes de repetir`)
      vistos.add(siguiente)
      anterior = siguiente
    }
  }
})

test('siguienteGesto resuelve comienzo, cierre de vuelta y opciones vacías sin valores indefinidos', () => {
  assert.equal(siguienteGesto([], 'hablar'), 'reposo')
  assert.equal(siguienteGesto(['leer']), 'leer')
  assert.equal(siguienteGesto(['leer'], 'leer'), 'leer')
  const lista = Object.freeze(['leer', 'saludar', 'pensar'])
  assert.equal(siguienteGesto(lista), 'leer')
  assert.equal(siguienteGesto(lista, 'dormir'), 'leer')
  assert.equal(siguienteGesto(lista, 'leer'), 'saludar')
  assert.equal(siguienteGesto(lista, 'pensar'), 'leer')
})

for (const quien of personajes) {
  test(`${quien}: repetir diez veces la misma categoría muestra al menos cinco gestos sin repeticiones consecutivas`, () => {
    for (const [catalogoId, esperado] of categorias) {
      const contexto = contextoDelGasto({ catalogoId })
      assert.equal(contexto, esperado)
      let anterior
      const gestos = []
      const ultimas = {}
      for (let n = 0; n < 10; n++) {
        // Even fixed randomness must not collapse the gesture rotation into A/B.
        const siguiente = elegirReaccionGasto({ contexto, personaje: quien, anterior, ultimas, azar: () => 0 })
        assert.equal(siguiente.quien, quien)
        assert.notEqual(siguiente.gesto, anterior?.gesto, `${quien}/${contexto}: gesto consecutivo`)
        assert.notEqual(siguiente.fraseId, anterior?.fraseId)
        assert.ok(acciones.includes(siguiente.gesto), `${quien}/${contexto}: acción inexistente`)
        gestos.push(siguiente.gesto)
        ultimas[quien] = siguiente.fraseId
        anterior = siguiente
      }
      assert.ok(new Set(gestos).size >= 5, `${quien}/${contexto}: ${gestos.join(', ')}`)
      assert.equal(new Set(gestos.slice(0, 5)).size, 5, `${quien}/${contexto}: no repetir antes de mostrar cinco actuaciones`)
    }
  })
}

test('los metadatos describen ocho columnas, una fila por estado y secuencias temporizadas válidas', () => {
  assert.equal(secuencias.columnas, 8)
  assert.equal(secuencias.filas, GESTOS_ANIMADOS.length)
  assert.equal(secuencias.anchoFotograma, 96)
  assert.equal(secuencias.altoFotograma, 96)
  assert.deepEqual([...secuencias.personajes].sort(), [...personajes].sort())
  assert.deepEqual(Object.values(secuencias.estados).map(s => s.fila).sort((a, b) => a - b), [...Array(GESTOS_ANIMADOS.length).keys()])
  for (const [gesto, estado] of Object.entries(secuencias.estados)) {
    assert.equal(estado.duraciones.length, 8, gesto)
    assert.ok(estado.duraciones.every(ms => Number.isInteger(ms) && ms > 0 && ms <= 5000), `${gesto}: tiempos explícitos y finitos`)
    assert.ok(Number.isInteger(estado.repeticiones) && estado.repeticiones >= 0, gesto)
    if (gesto !== 'reposo') assert.ok(estado.repeticiones >= 1 && estado.repeticiones <= 3, `${gesto}: acción finita`)
  }
})

for (const quien of personajes) {
  test(`${quien}: PNG, ASE y metadatos coinciden con el número de fotogramas de 96×96 declarado`, () => {
    const directorio = path.join(raiz, 'src/arte/animaciones')
    const png = fs.readFileSync(path.join(directorio, `${quien}.png`))
    assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    assert.equal(png.readUInt32BE(16), 768, 'Ancho real del PNG')
    assert.equal(png.readUInt32BE(20), secuencias.filas * 96, 'Alto real del PNG')
    const ase = fs.readFileSync(path.join(directorio, `${quien}.aseprite`))
    assert.equal(ase.readUInt16LE(4), 0xa5e0, 'Fuente editable ASE válida')
    assert.equal(ase.readUInt16LE(6), secuencias.filas * 8, 'Todos los fotogramas editables')
    assert.equal(ase.readUInt16LE(8), 96)
    assert.equal(ase.readUInt16LE(10), 96)
    const meta = JSON.parse(fs.readFileSync(path.join(directorio, `${quien}.json`), 'utf8'))
    assert.equal(meta.frames.length, secuencias.filas * 8)
    assert.equal(meta.meta.size.w, 768)
    assert.equal(meta.meta.size.h, secuencias.filas * 96)
    const tags = meta.meta.frameTags
    assert.deepEqual(tags.map(t => t.name).sort(), [...GESTOS_ANIMADOS].sort())
    for (const [indice, frame] of meta.frames.entries()) {
      const fila = Math.floor(indice / 8)
      const estado = Object.values(secuencias.estados).find(s => s.fila === fila)
      assert.deepEqual(frame.frame, { x: indice % 8 * 96, y: fila * 96, w: 96, h: 96 })
      assert.equal(frame.duration, estado.duraciones[indice % 8])
      assert.equal(frame.rotated, false)
      assert.equal(frame.trimmed, false)
    }
    for (const tag of tags) {
      assert.equal(tag.from, secuencias.estados[tag.name].fila * 8)
      assert.equal(tag.to, tag.from + 7)
    }
  })
}

for (const nombre of ['magia', 'mimico']) {
  test(`Frieren ${nombre}: la escena conservada mantiene sus veinticuatro fotogramas y tiempos completos`, () => {
    const directorio = path.join(raiz, 'src/propuestas/animacion')
    const meta = JSON.parse(fs.readFileSync(path.join(directorio, 'secuencias.json'), 'utf8'))
    const png = fs.readFileSync(path.join(directorio, 'arte', `${nombre}.png`))
    const escena = meta.propuestas[nombre]
    assert.equal(meta.ancho, 112)
    assert.equal(meta.alto, 96)
    assert.equal(meta.columnas, 8)
    assert.equal(meta.filas, 3)
    assert.equal(png.readUInt32BE(16), meta.columnas * meta.ancho)
    assert.equal(png.readUInt32BE(20), meta.filas * meta.alto)
    assert.equal(escena.fotogramas, 24)
    assert.equal(escena.duraciones.length, 24)
    assert.ok(escena.duraciones.every(ms => Number.isInteger(ms) && ms > 0 && ms <= 5000))
    assert.equal(escena.duraciones.reduce((suma, ms) => suma + ms, 0), Math.round(escena.segundos * 1000))
  })
}

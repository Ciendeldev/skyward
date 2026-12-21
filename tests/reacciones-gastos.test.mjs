/** Pure character behaviour: no browser, IndexedDB, personal data or network. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()
function cargar(archivo) {
  const ruta = path.resolve(raiz, archivo.endsWith('.ts') ? archivo : `${archivo}.ts`)
  assert.ok(ruta.includes(`${path.sep}personajes${path.sep}`), 'La lógica de reacciones no debe abrir la base personal')
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }
  cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(
    nombre => cargar(path.resolve(path.dirname(ruta), nombre)), modulo, modulo.exports,
  )
  return modulo.exports
}

const { FRASES_GASTOS } = cargar('src/personajes/frasesGastos.ts')
const { contextoDelGasto, elegirReaccionGasto, COMPANEROS_GASTOS, secuenciaDelGesto } = cargar('src/personajes/reaccionesGastos.ts')
const { TEXTOS_REACCION, textoReaccion } = cargar('src/personajes/textosReaccion.ts')
const contextos = ['comida', 'hogar', 'viaje', 'bienestar', 'aprendizaje', 'ocio', 'general']
const idiomas = ['es', 'pt', 'en', 'ja']

test('cada compañero tiene al menos dos frases propias por contexto en cuatro idiomas', () => {
  assert.deepEqual(Object.keys(FRASES_GASTOS).sort(), [...COMPANEROS_GASTOS].sort())
  const ids = []
  for (const quien of COMPANEROS_GASTOS) {
    for (const contexto of contextos) {
      const frases = FRASES_GASTOS[quien].filter(f => f.contextos.includes(contexto))
      assert.ok(frases.length >= 2, `${quien}/${contexto}: alternativas suficientes`)
    }
    for (const frase of FRASES_GASTOS[quien]) {
      ids.push(frase.id)
      for (const idioma of idiomas) {
        assert.ok(frase[idioma]?.trim().length > 20, `${frase.id}/${idioma}`)
        assert.doesNotMatch(frase[idioma], /\{[^}]+\}|\bTODO\b|\ufffd/, 'Sin marcadores ni datos privados pendientes')
      }
      assert.match(frase.ja, /[\u3040-\u30ff\u4e00-\u9fff]/)
    }
  }
  assert.equal(new Set(ids).size, ids.length, 'IDs globalmente únicos')
})

test('el contexto usa sólo IDs de catálogo; nombres personales o desconocidos no se adivinan', () => {
  assert.equal(contextoDelGasto({ catalogoId: 'alimentacion' }), 'comida')
  assert.equal(contextoDelGasto({ catalogoId: 'restaurantes-4' }), 'comida')
  assert.equal(contextoDelGasto({ catalogoId: 'cuidado-personal-5' }), 'bienestar')
  assert.equal(contextoDelGasto({ catalogoId: 'viajes-2' }), 'viaje')
  assert.equal(contextoDelGasto({ catalogoId: 'educacion-3' }), 'aprendizaje')
  assert.equal(contextoDelGasto({ catalogoId: 'comisiones' }), 'general')
  assert.equal(contextoDelGasto({ nombre: 'Farmacia de Ana', mote: 'Provisiones', id: 1 }), 'general')
  assert.equal(contextoDelGasto({ catalogoId: 'mi-categoria' }), 'general')
  assert.equal(contextoDelGasto(), 'general')
})

test('rotación automática nunca repite al personaje anterior ni la última frase de cada uno', () => {
  let anterior
  const ultimas = {}
  let paso = 0
  const azar = () => ((paso++ * 37) % 101) / 101
  for (let vuelta = 0; vuelta < 300; vuelta++) {
    const contexto = contextos[vuelta % contextos.length]
    const siguiente = elegirReaccionGasto({ contexto, anterior, ultimas, azar })
    assert.notEqual(siguiente.quien, anterior?.quien)
    assert.notEqual(siguiente.fraseId, ultimas[siguiente.quien])
    assert.notEqual(siguiente.gesto, anterior?.gesto)
    assert.notEqual(siguiente.escena, anterior?.escena)
    const frase = FRASES_GASTOS[siguiente.quien].find(f => f.id === siguiente.fraseId)
    assert.ok(frase.contextos.includes(contexto), 'La frase corresponde al gasto seleccionado')
    anterior = siguiente
    ultimas[siguiente.quien] = siguiente.fraseId
  }
})

for (const personaje of COMPANEROS_GASTOS) {
  test(`${personaje}: fijarlo conserva su identidad y repetir la misma categoría cambia la frase`, () => {
    for (const contexto of contextos) {
      let anterior
      for (let n = 0; n < 8; n++) {
        const siguiente = elegirReaccionGasto({ contexto, personaje, anterior, azar: () => 0 })
        assert.equal(siguiente.quien, personaje)
        assert.notEqual(siguiente.fraseId, anterior?.fraseId)
        assert.ok(FRASES_GASTOS[personaje].find(f => f.id === siguiente.fraseId).contextos.includes(contexto))
        anterior = siguiente
      }
    }
  })
}

test('los límites del generador aleatorio no producen personajes o frases indefinidos', () => {
  for (const valor of [0, 0.99999999, 1, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const seleccion = elegirReaccionGasto({ contexto: 'general', azar: () => valor })
    assert.ok(COMPANEROS_GASTOS.includes(seleccion.quien))
    assert.ok(seleccion.fraseId)
    assert.ok(seleccion.gesto)
    assert.ok(seleccion.escena)
  }
})

test('las interpretaciones terminan en menos de seis segundos y no generan bucles', () => {
  for (const gesto of ['hablar', 'celebrar', 'magia']) {
    const secuencia = secuenciaDelGesto(gesto)
    assert.ok(secuencia.length <= 2)
    assert.ok(secuencia.every(paso => paso.duracion > 0))
    assert.ok(secuencia.reduce((suma, paso) => suma + paso.duracion, 0) <= 5800)
    assert.equal(secuencia.at(-1).estado, 'hablar')
  }
})

test('las etiquetas de reacción están completas en cuatro idiomas y separan hechos de la frase', () => {
  const claves = Object.keys(TEXTOS_REACCION.es).sort()
  for (const idioma of idiomas) {
    assert.deepEqual(Object.keys(TEXTOS_REACCION[idioma]).sort(), claves)
    for (const texto of Object.values(TEXTOS_REACCION[idioma])) assert.ok(texto.trim())
    const dato = textoReaccion(TEXTOS_REACCION[idioma].proporcion, { porcentaje: '37 %', periodo: '2026-09' })
    assert.match(dato, /37 %/)
    assert.match(dato, /2026-09/)
    assert.doesNotMatch(dato, /\{[^}]+\}/)
  }
})

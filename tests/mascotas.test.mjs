import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
function cargar(archivo) {
  const modulo = { exports: {} }
  const codigo = ts.transpileModule(fs.readFileSync(path.join(raiz, archivo), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(() => { throw new Error('El catálogo debe ser puro: sin dependencias de ejecución') }, modulo, modulo.exports)
  return modulo.exports
}
const { PERSONAJES_MASCOTA, FRASES_MASCOTA, elegirFraseMascota } = cargar('src/personajes/mascotas.ts')
const { traduccionesMascotas } = cargar('src/i18n/mascotas.ts')

test('seis mascotas con ocho frases cortas propias, únicas y traducidas a cuatro idiomas', () => {
  assert.deepEqual(PERSONAJES_MASCOTA, ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen'])
  assert.deepEqual(Object.keys(FRASES_MASCOTA).sort(), [...PERSONAJES_MASCOTA].sort())
  const claves = PERSONAJES_MASCOTA.flatMap(quien => {
    const frases = FRASES_MASCOTA[quien]
    assert.equal(frases.length, 8)
    for (const es of frases) {
      const palabras = es.trim().split(/\s+/).length
      assert.ok(palabras >= 4 && palabras <= 10, `${quien}: frase breve (${palabras})`)
      for (const idioma of ['pt', 'en', 'ja']) {
        const texto = traduccionesMascotas[es]?.[idioma]
        assert.ok(texto?.trim().length > 3, `${quien}/${idioma}: ${es}`)
        assert.notEqual(texto, es)
        assert.doesNotMatch(texto, /\{[^}]+\}|\bTODO\b|\ufffd/)
      }
      assert.match(traduccionesMascotas[es].ja, /[\u3040-\u30ff\u4e00-\u9fff]/)
    }
    return frases
  })
  assert.equal(new Set(claves).size, 48)
  assert.deepEqual(Object.keys(traduccionesMascotas).sort(), [...claves].sort(), 'Sin frases huérfanas ni traducciones ausentes')
})

test('selección alcanza todas las frases y nunca repite inmediatamente la anterior', () => {
  for (const quien of PERSONAJES_MASCOTA) {
    const frases = FRASES_MASCOTA[quien]
    const alcanzadas = new Set(frases.map((_, i) => elegirFraseMascota(quien, undefined, () => (i + 0.5) / frases.length)))
    assert.equal(alcanzadas.size, 8)
    for (const anterior of frases) for (let i = 0; i < 100; i++) {
      const siguiente = elegirFraseMascota(quien, anterior, () => i / 100)
      assert.notEqual(siguiente, anterior)
      assert.ok(frases.includes(siguiente))
    }
    let anterior
    for (let i = 0; i < 20; i++) {
      const nueva = elegirFraseMascota(quien, anterior, () => 0)
      assert.notEqual(nueva, anterior)
      anterior = nueva
    }
  }
})

test('selector tolera anterior ajena y extremos de azar sin devolver undefined', () => {
  for (const quien of PERSONAJES_MASCOTA) for (const azar of [0, 1, -1, 2, NaN, Infinity]) {
    assert.ok(FRASES_MASCOTA[quien].includes(elegirFraseMascota(quien, 'Otra frase', () => azar)))
  }
})

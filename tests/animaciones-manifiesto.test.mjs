/** Asset/cache integrity only; no browser, application state or new dependencies. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const directorio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/arte/animaciones')
const versiones = JSON.parse(fs.readFileSync(path.join(directorio, 'versiones.json'), 'utf8'))
const archivos = ['frieren.png', 'fern.png', 'stark.png', 'himmel.png', 'heiter.png', 'eisen.png']

test('el manifiesto versiona exactamente las seis hojas PNG del reparto con SHA-256', () => {
  assert.equal(versiones.algoritmo, 'sha256')
  assert.deepEqual(Object.keys(versiones.archivos).sort(), [...archivos].sort())
  assert.deepEqual(fs.readdirSync(directorio).filter(nombre => nombre.endsWith('.png')).sort(), [...archivos].sort())
})

for (const archivo of archivos) {
  test(`${archivo}: su versión de caché coincide con el contenido actual`, () => {
    const version = versiones.archivos[archivo]
    assert.equal(typeof version, 'string')
    assert.match(version, /^[a-f0-9]{64}$/)
    const shaActual = createHash('sha256').update(fs.readFileSync(path.join(directorio, archivo))).digest('hex')
    assert.equal(version, shaActual, 'El arte cambió sin actualizar su versión: el navegador podría conservar una hoja anterior')
  })
}

/** On-disk content versions only; no browser, timers or personal database. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arte = path.join(root, 'src/propuestas/animacion/arte')
const leer = nombre => JSON.parse(fs.readFileSync(path.join(arte, nombre), 'utf8'))
const hash = ruta => createHash('sha256').update(fs.readFileSync(ruta)).digest('hex')
const versiones = leer('versiones.json')
const escenas = ['magia', 'mimico', 'tranquila']

test('el manifiesto especial enumera las tres hojas exportadas, con hashes de contenido', () => {
  assert.equal(versiones.algoritmo, 'sha256')
  assert.deepEqual(Object.keys(versiones.archivos).sort(), escenas.map(id => `${id}.png`))
  for (const [archivo, huella] of Object.entries(versiones.archivos)) {
    assert.match(huella, /^[0-9a-f]{64}$/)
    assert.equal(huella, hash(path.join(arte, archivo)), `${archivo}: actualizar la versión cuando cambien sus píxeles`)
  }
})

test('cada versión corresponde a una hoja completa de 24 cuadros y su fuente editable', () => {
  for (const id of escenas) {
    const png = fs.readFileSync(path.join(arte, `${id}.png`))
    assert.equal(png.readUInt32BE(16), 896)
    assert.equal(png.readUInt32BE(20), 288)
    const json = leer(`${id}.json`)
    assert.equal(json.frames.length, 24)
    for (const [n, frame] of json.frames.entries()) {
      assert.deepEqual(frame.frame, { x: n % 8 * 112, y: Math.floor(n / 8) * 96, w: 112, h: 96 })
      assert.ok(frame.duration > 0)
    }
    const ase = fs.readFileSync(path.join(arte, `${id}.aseprite`))
    assert.equal(ase.readUInt16LE(4), 0xa5e0)
    assert.equal(ase.readUInt16LE(6), 24)
    assert.equal(ase.readUInt16LE(8), 112)
    assert.equal(ase.readUInt16LE(10), 96)
  }
})

test('los especiales conservan el PNG original aprobado de Frieren', () => {
  const secuencias = JSON.parse(fs.readFileSync(path.join(arte, '../secuencias.json'), 'utf8'))
  assert.equal(secuencias.originalSHA256, '479990a7c6c28a955335477aaebce8a9e6befee0a528258a13a5d4e4182d5f2a')
  assert.equal(hash(path.join(root, 'src/arte/chibi/frieren.png')), secuencias.originalSHA256)
})

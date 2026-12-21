/** Regressions for the oversized sleeve and stretching arm reported in the native sprites. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = fs.readFileSync(path.join(root, 'referencia/animaciones-libre/libresprite-frames.js'), 'utf8')
// Load pure drawing definitions, stopping before LibreSprite opens any files.
const context = { app: { pixelColor: {} } }
vm.runInNewContext(source.slice(0, source.indexOf("console.log('GENERADOR_LIBRESPRITE'")), context)

for (const character of context.chars) {
  test(`${character.name}: la mano no estira los huesos ni convierte la manga en un tubo ancho`, () => {
    const anatomy = context.anatomy[character.name]
    const arm = context.arms[character.name]
    // A seven-pixel sleeve was excessive even for the smallest bodies. Widths
    // below cover the whole outline, not only the coloured interior.
    assert.ok(arm.shoulder < 3)
    assert.ok(arm.wrist < arm.shoulder)
    assert.ok(arm.upper + arm.lower <= character.h * .26)
    for (const radius of [0, 1, 4, 8, 16, 40]) for (let angle = 0; angle < 360; angle += 15) {
      const rad = angle * Math.PI / 180
      const p = context.articulate(anatomy, arm,
        anatomy.shoulder[0] + Math.cos(rad) * radius,
        anatomy.shoulder[1] + Math.sin(rad) * radius)
      for (const value of Object.values(p)) assert.ok(Number.isFinite(value))
      assert.ok(Math.abs(Math.hypot(p.ex - p.sx, p.ey - p.sy) - arm.upper) < 1e-9, 'El brazo superior conserva su longitud')
      assert.ok(Math.abs(Math.hypot(p.hx - p.ex, p.hy - p.ey) - arm.lower) < 1e-9, 'El antebrazo conserva su longitud')
      assert.ok(Math.hypot(p.hx - p.sx, p.hy - p.sy) < arm.upper + arm.lower, 'El codo conserva flexión al alcanzar')
    }
  })
}

test('los especiales de Frieren limitan también el alcance y dibujan una manga continua', () => {
  const special = fs.readFileSync(path.join(root, 'src/propuestas/animacion/herramientas/dibujar.js'), 'utf8')
  const point = special.slice(special.indexOf('function point('), special.indexOf('function drawStaff('))
  const sleeve = special.slice(special.indexOf('function sleeve('), special.indexOf('function actor('))
  const polygons = []
  const local = {
    pc: { rgbaA: () => 0 }, originalPixel: () => 0, color: () => 0, ink: 0, gold: 0,
    put: () => {}, line: () => {}, poly: points => polygons.push(points),
  }
  vm.runInNewContext(point + sleeve, local)
  for (const lean of [-16, 0, 17]) for (const shoulder of [[12, 41], [25, 40]]) {
    for (const wrist of [[-2, 33], [33, 31], [29, 35], [31, 45]]) {
      const config = { x: 36, y: 29, lean }
      polygons.length = 0
      const hand = local.sleeve(config, shoulder, [9, 44], wrist, true)
      const origin = local.point(...shoulder, config)
      assert.ok(Math.hypot(hand[0] - origin[0], hand[1] - origin[1]) <= 8.100001,
        'Mímico y el saludo no pueden recuperar el antiguo brazo extendido de15px')
      assert.equal(polygons.length, 2, 'Una silueta exterior de ropa y su relleno, sin cilindros o discos de codo')
      for (const shape of polygons) for (const [x, y] of shape) {
        assert.ok(Number.isFinite(x) && Number.isFinite(y))
        assert.ok(Math.hypot(x - origin[0], y - origin[1]) < 10)
      }
    }
  }
})

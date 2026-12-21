import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'

const codigo = ts.transpileModule(fs.readFileSync(new URL('../src/personajes/pulsacionMascota.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const { crearPulsacionMascota } = await import(`data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`)

/** Reloj determinista: ninguna prueba duerme ni programa temporizadores reales. */
function escenario() {
  let ahora = 0, ultimoId = 0
  const pendientes = new Map()
  const ocultaciones = []
  const reloj = {
    programar(fn, ms) {
      const id = ++ultimoId
      pendientes.set(id, { instante: ahora + ms, fn })
      return id
    },
    cancelar(id) { pendientes.delete(id) },
  }
  const pulsacion = crearPulsacionMascota(() => ocultaciones.push(ahora), reloj)
  function avanzar(ms) {
    const destino = ahora + ms
    while (true) {
      const siguiente = [...pendientes.entries()].filter(([, tarea]) => tarea.instante <= destino)
        .sort((a, b) => a[1].instante - b[1].instante || a[0] - b[0])[0]
      if (!siguiente) break
      const [id, tarea] = siguiente
      ahora = tarea.instante
      pendientes.delete(id)
      tarea.fn()
    }
    ahora = destino
  }
  return { pulsacion, avanzar, ocultaciones, pendientes }
}

test('mantener 700 ms oculta exactamente una vez y consume sólo el clic posterior', () => {
  const e = escenario()
  e.pulsacion.iniciar(7, 20, 30)
  e.avanzar(699)
  assert.deepEqual(e.ocultaciones, [])
  e.avanzar(1)
  assert.deepEqual(e.ocultaciones, [700])
  e.avanzar(10_000)
  e.pulsacion.terminar(7)
  assert.deepEqual(e.ocultaciones, [700])
  assert.equal(e.pendientes.size, 0)
  assert.equal(e.pulsacion.consumirClick(), true)
  assert.equal(e.pulsacion.consumirClick(), false)
})

test('soltar antes del umbral conserva el clic corto y no oculta después', () => {
  for (const duracion of [0, 1, 350, 699]) {
    const e = escenario()
    e.pulsacion.iniciar(1, 0, 0)
    e.avanzar(duracion)
    e.pulsacion.terminar(1)
    assert.equal(e.pulsacion.consumirClick(), false, `${duracion} ms no es pulsación prolongada`)
    assert.equal(e.pendientes.size, 0)
    e.avanzar(5_000)
    assert.deepEqual(e.ocultaciones, [])
  }
})

test('cancelar temprano o desmontar cancela el reloj sin activación tardía', () => {
  for (const duracion of [0, 350, 699]) {
    const e = escenario()
    e.pulsacion.iniciar(3, 12, 15)
    e.avanzar(duracion)
    e.pulsacion.cancelar()
    e.pulsacion.cancelar() // El cleanup repetido también debe ser seguro.
    assert.equal(e.pendientes.size, 0)
    e.avanzar(50_000)
    assert.deepEqual(e.ocultaciones, [])
    assert.equal(e.pulsacion.consumirClick(), false)
  }
})

test('moverse exactamente 10 px, incluso en diagonal, permite completar la pulsación', () => {
  for (const [dx, dy] of [[10, 0], [0, -10], [6, 8]]) {
    const e = escenario()
    e.pulsacion.iniciar(4, 100, 200)
    e.avanzar(300)
    e.pulsacion.mover(4, 100 + dx, 200 + dy)
    e.avanzar(400)
    assert.deepEqual(e.ocultaciones, [700])
  }
})

test('arrastrar más de 10 px cancela, aunque vuelva al origen, y consume el clic al soltar', () => {
  for (const [dx, dy] of [[10.01, 0], [0, -11], [8, 8]]) {
    const e = escenario()
    e.pulsacion.iniciar(8, 40, 50)
    e.avanzar(250)
    e.pulsacion.mover(8, 40 + dx, 50 + dy)
    e.pulsacion.mover(8, 40, 50)
    e.pulsacion.terminar(8)
    e.avanzar(5_000)
    assert.deepEqual(e.ocultaciones, [])
    assert.equal(e.pendientes.size, 0)
    assert.equal(e.pulsacion.consumirClick(), true)
    assert.equal(e.pulsacion.consumirClick(), false)
  }
})

test('movimiento y liberación de otro puntero no cancelan el que está pulsando', () => {
  const e = escenario()
  e.pulsacion.iniciar(11, 5, 6)
  e.avanzar(450)
  e.pulsacion.mover(99, 5_000, 6_000)
  e.pulsacion.terminar(99)
  e.avanzar(250)
  assert.deepEqual(e.ocultaciones, [700])
  assert.equal(e.pulsacion.consumirClick(), true)
})

test('reiniciar reemplaza el reloj anterior y exige otros 700 ms completos', () => {
  const e = escenario()
  e.pulsacion.iniciar(1, 0, 0)
  e.avanzar(650)
  e.pulsacion.iniciar(2, 20, 20)
  assert.equal(e.pendientes.size, 1)
  e.pulsacion.terminar(1)
  e.avanzar(50)
  assert.deepEqual(e.ocultaciones, [], 'el vencimiento del primer intento no debe ocultar')
  e.avanzar(649)
  assert.deepEqual(e.ocultaciones, [])
  e.avanzar(1)
  assert.deepEqual(e.ocultaciones, [1_350])
  e.avanzar(5_000)
  assert.deepEqual(e.ocultaciones, [1_350])
})

test('un nuevo toque corto no hereda la supresión de un arrastre anterior', () => {
  const e = escenario()
  e.pulsacion.iniciar(1, 0, 0)
  e.pulsacion.mover(1, 30, 0)
  e.pulsacion.cancelar()
  e.pulsacion.iniciar(2, 0, 0)
  e.avanzar(100)
  e.pulsacion.terminar(2)
  assert.equal(e.pulsacion.consumirClick(), false)
  e.avanzar(5_000)
  assert.deepEqual(e.ocultaciones, [])
})

test('cancelar tras ocultar conserva la protección contra el clic que abre el panel', () => {
  const e = escenario()
  e.pulsacion.iniciar(2, 0, 0)
  e.avanzar(700)
  e.pulsacion.cancelar() // Cleanup del botón al dejar de mostrarse.
  e.pulsacion.terminar(2)
  assert.equal(e.pulsacion.consumirClick(), true)
  assert.equal(e.pulsacion.consumirClick(), false)
  e.avanzar(10_000)
  assert.deepEqual(e.ocultaciones, [700])
})

test('mover o soltar sin inicio es inocuo y una pulsación posterior sigue funcionando', () => {
  const e = escenario()
  e.pulsacion.mover(1, 10, 10)
  e.pulsacion.terminar(1)
  e.pulsacion.cancelar()
  e.avanzar(1_000)
  assert.equal(e.pulsacion.consumirClick(), false)
  assert.deepEqual(e.ocultaciones, [])
  e.pulsacion.iniciar(1, 10, 10)
  e.avanzar(700)
  assert.deepEqual(e.ocultaciones, [1_700])
})

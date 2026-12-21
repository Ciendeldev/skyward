import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'

const codigo = ts.transpileModule(fs.readFileSync(new URL('../src/personajes/paseoMascota.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const { crearPaseo, iniciarPaseo, avanzarPaseo, detenerPaseo } = await import(`data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`)

function completar(inicio, limite, total = 16) {
  let actual = inicio
  const posiciones = []
  for (let indice = 0; indice <= total; indice++) {
    actual = avanzarPaseo(actual, indice, total)
    assert.ok(Number.isInteger(actual.x), 'cada posición respeta la cuadrícula de píxeles')
    assert.ok(actual.x >= -limite && actual.x <= 0, `posición fuera del recorrido: ${actual.x}`)
    posiciones.push(actual.x)
  }
  return { actual, posiciones }
}

test('la primera ida recorre 64 px hacia la izquierda, sin saltos ni retrocesos', () => {
  const inicial = crearPaseo()
  assert.equal(inicial.x, 0)
  assert.equal(inicial.direccion, 'izquierda')
  assert.equal(inicial.andando, false)
  const inicio = iniciarPaseo(inicial, 240)
  assert.equal(inicio.x, 0)
  assert.equal(inicio.origen, 0)
  assert.equal(inicio.destino, -64)
  assert.equal(inicio.andando, true)
  const { actual, posiciones } = completar(inicio, 240)
  assert.deepEqual(posiciones, Array.from({ length: 17 }, (_, i) => i === 0 ? 0 : -4 * i))
  assert.equal(actual.andando, false)
  assert.equal(actual.direccion, 'izquierda')
})

test('los tramos sucesivos continúan el rumbo antes de alcanzar el borde', () => {
  let actual = crearPaseo()
  for (const destino of [-64, -128, -192]) {
    const xAnterior = actual.x
    actual = iniciarPaseo(actual, 240)
    assert.equal(actual.x, xAnterior)
    assert.equal(actual.direccion, 'izquierda')
    assert.equal(actual.destino, destino)
    const recorrido = completar(actual, 240)
    assert.ok(recorrido.posiciones.every((x, i, lista) => i === 0 || x <= lista[i - 1]))
    actual = recorrido.actual
  }
})

test('sólo gira al iniciar después de llegar al borde, y regresa sin teletransporte', () => {
  let actual = crearPaseo()
  for (let i = 0; i < 4; i++) actual = completar(iniciarPaseo(actual, 200), 200).actual
  assert.equal(actual.x, -200)
  assert.equal(actual.direccion, 'izquierda', 'llegar al borde todavía no inicia el regreso')
  actual = iniciarPaseo(actual, 200)
  assert.equal(actual.x, -200)
  assert.equal(actual.origen, -200)
  assert.equal(actual.destino, -136)
  assert.equal(actual.direccion, 'derecha')
  let recorrido = completar(actual, 200)
  assert.ok(recorrido.posiciones.every((x, i, lista) => i === 0 || x >= lista[i - 1]))
  actual = recorrido.actual
  for (let i = 0; i < 3; i++) actual = completar(iniciarPaseo(actual, 200), 200).actual
  assert.equal(actual.x, 0)
  assert.equal(actual.direccion, 'derecha')
  actual = iniciarPaseo(actual, 200)
  assert.equal(actual.x, 0)
  assert.equal(actual.destino, -64)
  assert.equal(actual.direccion, 'izquierda')
})

test('un inicio duplicado antes del primer paso no cambia dirección ni destino', () => {
  let actual = iniciarPaseo(crearPaseo(), 128)
  const primero = structuredClone(actual)
  actual = iniciarPaseo(actual, 128)
  actual = avanzarPaseo(actual, 0, 16)
  assert.equal(actual.x, primero.x)
  assert.equal(actual.direccion, primero.direccion)
  assert.equal(actual.origen, primero.origen)
  assert.equal(actual.destino, primero.destino)
  assert.equal(completar(actual, 128).actual.x, -64)
})

test('pausar sin nuevos fotogramas conserva la posición y reanuda desde el siguiente', async () => {
  let actual = avanzarPaseo(iniciarPaseo(crearPaseo(), 160), 6, 16)
  assert.equal(actual.x, -24)
  const pausa = structuredClone(actual)
  await Promise.resolve() // El helper no inicia un segundo reloj independiente.
  assert.deepEqual(actual, pausa)
  actual = avanzarPaseo(actual, 6, 16)
  assert.equal(actual.x, -24, 'notificar el mismo fotograma no suma desplazamiento')
  actual = avanzarPaseo(actual, 7, 16)
  assert.equal(actual.x, -28)
})

test('interrumpir conserva posición y rumbo; un fotograma tardío no lo vuelve a mover', () => {
  const andando = avanzarPaseo(iniciarPaseo(crearPaseo(), 160), 5, 16)
  assert.equal(andando.x, -20)
  const detenido = detenerPaseo(andando)
  assert.equal(detenido.x, -20)
  assert.equal(detenido.direccion, 'izquierda')
  assert.equal(detenido.andando, false)
  assert.equal(avanzarPaseo(detenido, 16, 16).x, -20)
  const nuevo = iniciarPaseo(detenido, 160)
  assert.equal(nuevo.x, -20)
  assert.equal(nuevo.origen, -20)
  assert.equal(nuevo.destino, -84)
  assert.equal(nuevo.direccion, 'izquierda')
})

test('el límite cero de móvil fija x en cero incluso viniendo de escritorio', () => {
  const lejos = completar(iniciarPaseo(crearPaseo(), 240), 240).actual
  for (const origen of [crearPaseo(), lejos]) {
    const movil = iniciarPaseo(origen, 0)
    assert.ok(movil.x === 0)
    assert.ok(movil.destino === 0)
    assert.ok(completar(movil, 0).posiciones.every(x => x === 0))
  }
})

test('un espacio menor de 64 px permite ida y vuelta enteras sin salir de sus límites', () => {
  for (const limite of [1, 8, 24, 63]) {
    const ida = completar(iniciarPaseo(crearPaseo(), limite), limite)
    assert.equal(ida.actual.x, -limite)
    assert.ok(ida.posiciones.every((x, i, lista) => i === 0 || x <= lista[i - 1]))
    const vuelta = completar(iniciarPaseo(ida.actual, limite), limite)
    assert.equal(vuelta.actual.x, 0)
    assert.ok(vuelta.posiciones.every((x, i, lista) => i === 0 || x >= lista[i - 1]))
  }
})

test('estrechar el recorrido limita el origen antes de comenzar el nuevo tramo', () => {
  const anterior = completar(iniciarPaseo(crearPaseo(), 240), 240).actual
  const ajustado = iniciarPaseo(anterior, 20)
  assert.equal(ajustado.x, -20)
  assert.equal(ajustado.origen, -20)
  assert.equal(ajustado.direccion, 'derecha')
  assert.equal(completar(ajustado, 20).actual.x, 0)
})

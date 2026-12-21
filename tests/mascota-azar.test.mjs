import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'

const modulo = ruta => {
  const source = fs.readFileSync(new URL(ruta, import.meta.url), 'utf8')
  return ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
}
const uri = s => `data:text/javascript;base64,${Buffer.from(s).toString('base64')}`
const rutinasURI = uri(modulo('../src/personajes/actuaciones.ts'))
const { RUTINAS } = await import(rutinasURI)
const { bolsaDeGestos } = await import(uri(modulo('../src/personajes/azarMascota.ts').replace("'./actuaciones'", JSON.stringify(rutinasURI))))

test('cada mascota usa todas sus actuaciones antes de repetir, sin mutar su repertorio', () => {
  for (const [quien, repertorio] of Object.entries(RUTINAS)) {
    for (const semilla of [0, .25, .5, .999999, 1, NaN]) {
      const original = [...repertorio]
      let anterior = repertorio[0]
      for (let vuelta = 0; vuelta < 4; vuelta++) {
        const bolsa = bolsaDeGestos(quien, anterior, () => semilla)
        assert.notEqual(bolsa[0], anterior)
        assert.equal(new Set(bolsa).size, repertorio.length)
        assert.deepEqual([...bolsa].sort(), [...repertorio].sort())
        anterior = bolsa[bolsa.length - 1]
      }
      assert.deepEqual(repertorio, original)
    }
  }
})

test('el orden depende del sorteo en vez de repetir la misma secuencia fija', () => {
  for (const quien of Object.keys(RUTINAS)) {
    assert.notDeepEqual(bolsaDeGestos(quien, undefined, () => 0), bolsaDeGestos(quien, undefined, () => .99))
  }
})

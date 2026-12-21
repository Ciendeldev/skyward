import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import ts from 'typescript'

const codigo = ts.transpileModule(fs.readFileSync(new URL('../src/personajes/versionarHoja.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const { versionarHoja } = await import(`data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`)
const anterior = 'a'.repeat(64), actual = 'b'.repeat(64)

test('cambiar contenido cambia la URL incluso cuando Vite mantiene la misma ruta', () => {
  const ruta = '/src/arte/animaciones/heiter.png'
  assert.equal(versionarHoja(ruta, actual), `${ruta}?v=${actual}`)
  assert.notEqual(versionarHoja(ruta, anterior), versionarHoja(ruta, actual))
  assert.equal(versionarHoja(ruta, actual), versionarHoja(ruta, actual))
})

test('conserva timestamp de Vite, otras consultas y fragmento sin duplicar la versión', () => {
  const ruta = '/src/arte/animaciones/heiter.png?t=123&raw&v=old#sprite'
  const versionada = versionarHoja(ruta, actual)
  assert.equal(versionada, `/src/arte/animaciones/heiter.png?t=123&raw&v=${actual}#sprite`)
  assert.equal(versionarHoja(versionada, anterior), `/src/arte/animaciones/heiter.png?t=123&raw&v=${anterior}#sprite`)
})

test('funciona también con la ruta final de producción sin convertirla en absoluta', () => {
  assert.equal(versionarHoja('./assets/heiter-ASDf12.png', actual), `./assets/heiter-ASDf12.png?v=${actual}`)
  assert.equal(versionarHoja('/carpeta%20de%20arte/heiter.png', actual.toUpperCase()), `/carpeta%20de%20arte/heiter.png?v=${actual}`)
})

test('no altera recursos embebidos, ausentes ni hashes inválidos', () => {
  assert.equal(versionarHoja(undefined, actual), undefined)
  assert.equal(versionarHoja('/heiter.png', undefined), '/heiter.png')
  assert.equal(versionarHoja('/heiter.png', 'no-es-un-hash'), '/heiter.png')
  assert.equal(versionarHoja('data:image/png;base64,AA==', actual), 'data:image/png;base64,AA==')
  assert.equal(versionarHoja('blob:https://localhost/identificador', actual), 'blob:https://localhost/identificador')
})

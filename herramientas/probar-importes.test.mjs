import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const ts = require('typescript')
const source = readFileSync(new URL('../src/i18n/importes.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
const exports = {}
new Function('exports', compiled)(exports)
const parse = exports.interpretarImporte
for (const locale of ['es-PY', 'pt-BR', 'en-US', 'ja-JP']) {
  const coma = /^(es|pt)/.test(locale)
  test(`${locale}: agrupación y separador decimal propios`, () => {
    assert.equal(parse(coma ? '1.234,56' : '1,234.56', locale), 1234.56)
    assert.equal(parse(coma ? '1.234.567,89' : '1,234,567.89', locale), 1234567.89)
    assert.equal(parse(coma ? '35.000' : '35,000', locale), 35000)
    assert.equal(parse(coma ? '1,234.56' : '1.234,56', locale), null)
  })
  test(`${locale}: campos editados sin agrupación mantienen sus decimales`, () => {
    for (const value of ['12.50', '12,50']) assert.equal(parse(value, locale), 12.5)
    assert.equal(parse('0', locale), 0)
    assert.equal(parse(' 12000 + 8000 ', locale), 20000)
    assert.equal(parse('(100 + 50) * 2 / 3', locale), 100)
    assert.equal(parse('10-(-2)', locale), 12)
    assert.equal(parse('10/3', locale), 3.33)
  })
  test(`${locale}: rechaza entradas ambiguas, rotas e inseguras`, () => {
    for (const value of ['', '1 2', '12..50', '1,2,3', '12.34.567', '12,34,567', '1,234,56', '1.234.56', '1/0', '(1+2', '1+2)', '-1', '1e3', 'alert(1)', '1.234,567', '1,234.567', '90071992547409919999']) {
      assert.equal(parse(value, locale), null, value)
    }
    assert.equal(parse(coma ? '1,234' : '1.234', locale), null)
  })
}

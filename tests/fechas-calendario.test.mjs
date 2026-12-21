import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import ts from 'typescript'

const codigo = ts.transpileModule(fs.readFileSync(new URL('../src/ui/fechasCalendario.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
const url = `data:text/javascript;base64,${Buffer.from(codigo).toString('base64')}`
const { fechaLocal, desdeFechaLocal, celdasMes, moverDia, fechaEnMes, inicioSemana, resolverFechaInicio } = await import(url)

test('febrero tiene 29 días sólo en año bisiesto y no admite fechas inexistentes', () => {
  assert.equal(celdasMes('2024-02').filter(Boolean).length, 29)
  assert.equal(celdasMes('2025-02').filter(Boolean).length, 28)
  assert.throws(() => desdeFechaLocal('2025-02-29'))
  assert.throws(() => desdeFechaLocal('2026-13-01'))
  assert.throws(() => desdeFechaLocal('19/09/2026'))
})

test('la cuadrícula empieza en lunes y termina con semanas completas', () => {
  const lunes = celdasMes('2026-06')
  assert.equal(lunes[0], '2026-06-01')
  const domingo = celdasMes('2026-02')
  assert.deepEqual(domingo.slice(0, 6), Array(6).fill(null))
  assert.equal(domingo[6], '2026-02-01')
  for (const celdas of [lunes, domingo, celdasMes('2026-08')]) assert.equal(celdas.length % 7, 0)
})

test('el teclado cruza meses y años sin sumar milisegundos de duración fija', () => {
  assert.equal(moverDia('2026-12-31', 1), '2027-01-01')
  assert.equal(moverDia('2027-01-01', -1), '2026-12-31')
  assert.equal(moverDia('2024-02-28', 1), '2024-02-29')
  assert.equal(inicioSemana('2026-09-20'), '2026-09-14')
  assert.equal(inicioSemana('2026-09-21'), '2026-09-21')
})

test('cambiar de mes conserva el día o lo ajusta al último día disponible', () => {
  assert.equal(fechaEnMes('2026-01-31', '2026-02'), '2026-02-28')
  assert.equal(fechaEnMes('2024-01-31', '2024-02'), '2024-02-29')
  assert.equal(fechaEnMes('2026-09-19', '2026-11'), '2026-11-19')
})

test('Hoy cambia en medianoche, pero una consulta explícita conserva su día', () => {
  const antes = new Date(2026, 8, 30, 23, 59)
  const despues = new Date(2026, 9, 1, 0, 1)
  assert.equal(resolverFechaInicio(null, antes), '2026-09-30')
  assert.equal(resolverFechaInicio(null, despues), '2026-10-01')
  assert.equal(resolverFechaInicio(null, '2026-10-01'), '2026-10-01')
  assert.equal(resolverFechaInicio('2026-09-19', despues), '2026-09-19')
  assert.equal(fechaLocal(desdeFechaLocal('2026-09-19')), '2026-09-19')
})

function enZona(zona, expresion) {
  const resultado = spawnSync(process.execPath, ['--input-type=module', '-e', `import * as f from ${JSON.stringify(url)}; console.log(JSON.stringify(${expresion}));`], {
    encoding: 'utf8', env: { ...process.env, TZ: zona },
  })
  assert.equal(resultado.status, 0, resultado.stderr)
  return JSON.parse(resultado.stdout)
}

test('un mismo instante usa la fecha del dispositivo, a ambos lados de UTC', () => {
  assert.equal(enZona('America/Asuncion', "f.fechaLocal(new Date('2026-09-20T01:30:00Z'))"), '2026-09-19')
  assert.equal(enZona('Australia/Sydney', "f.fechaLocal(new Date('2026-09-20T01:30:00Z'))"), '2026-09-20')
})

test('la próxima medianoche respeta días de 23 y 25 horas por horario de verano', () => {
  assert.equal(enZona('America/New_York', "f.proximaMedianoche(new Date('2026-03-08T00:00:00-05:00'))"), 23 * 60 * 60 * 1000 + 50)
  assert.equal(enZona('America/New_York', "f.proximaMedianoche(new Date('2026-11-01T00:00:00-04:00'))"), 25 * 60 * 60 * 1000 + 50)
  assert.equal(enZona('America/New_York', "f.moverDia('2026-03-08', 1)"), '2026-03-09')
})

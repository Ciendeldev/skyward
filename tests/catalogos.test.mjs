/** Catálogos estáticos: no abre IndexedDB ni solicita recursos de red. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()
function cargar(archivo) {
  let ruta = path.resolve(raiz, archivo)
  if (!path.extname(ruta)) ruta += '.ts'
  if (cache.has(ruta)) return cache.get(ruta).exports
  assert.ok(ruta.startsWith(path.join(raiz, 'src', 'catalogos') + path.sep))
  const modulo = { exports: {} }
  cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(
    nombre => {
      assert.ok(nombre.startsWith('.'), 'El catálogo debe ser estático')
      return cargar(path.resolve(path.dirname(ruta), nombre))
    }, modulo, modulo.exports,
  )
  return modulo.exports
}
const { PROVEEDORES, CATEGORIAS_PROPUESTAS, TIPOS_PROVEEDOR } = cargar('src/catalogos/proveedores.ts')
const { PROVEEDORES_FINANCIEROS } = cargar('src/catalogos/financieros.ts')
const { PROVEEDORES_SALUD_SEGUROS } = cargar('src/catalogos/saludSeguros.ts')
const { PROVEEDORES_COOPERATIVAS } = cargar('src/catalogos/cooperativas.ts')

function idsUnicos(filas, contexto) {
  assert.equal(new Set(filas.map(p => p.id)).size, filas.length, contexto)
  for (const p of filas) assert.match(p.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, p.id)
}

test('los catálogos especializados y el catálogo combinado tienen IDs únicos y fuentes válidas', () => {
  for (const [nombre, filas] of Object.entries({ PROVEEDORES, PROVEEDORES_FINANCIEROS, PROVEEDORES_SALUD_SEGUROS, PROVEEDORES_COOPERATIVAS })) {
    idsUnicos(filas, nombre)
    for (const p of filas) {
      assert.ok(p.nombre.trim(), p.id)
      assert.ok(TIPOS_PROVEEDOR[p.tipo], p.id)
      assert.equal(new URL(p.url).protocol, 'https:', p.id)
      assert.equal(typeof p.verificado, 'boolean', p.id)
    }
  }
})

test('las sugerencias de categorías y las subcategorías mantienen referencias únicas', () => {
  idsUnicos(CATEGORIAS_PROPUESTAS, 'categorías')
  idsUnicos(CATEGORIAS_PROPUESTAS.flatMap(c => c.subcategorias), 'subcategorías')
  const categorias = new Set(CATEGORIAS_PROPUESTAS.map(c => c.id))
  for (const p of PROVEEDORES) {
    assert.ok(Array.isArray(p.categorias), p.id)
    assert.equal(new Set(p.categorias).size, p.categorias.length, p.id)
    for (const id of p.categorias) assert.ok(categorias.has(id), p.id + ': ' + id)
  }
})

test('los emisores existen y las tarjetas no se convierten en categorías de gasto', () => {
  const porId = new Map(PROVEEDORES.map(p => [p.id, p]))
  const clases = { tarjeta_prepago: 'prepago', tarjeta_debito: 'debito', tarjeta_credito: 'credito' }
  for (const p of PROVEEDORES_FINANCIEROS) {
    assert.deepEqual(p.categorias, [], p.id)
    assert.ok(p.cobertura?.trim(), p.id)
    assert.ok(p.registro?.trim(), p.id)
    if (p.emisor) {
      assert.notEqual(p.emisor, p.id)
      assert.ok(porId.has(p.emisor), p.id)
      assert.ok(['banco', 'financiera', 'billetera', 'cooperativa'].includes(porId.get(p.emisor).tipo), p.id)
    }
    if (p.tipo in clases) {
      assert.equal(p.producto, clases[p.tipo], p.id)
      assert.ok(p.emisor, p.id)
    }
  }
})

test('se conserva la nómina de 16 bancos y 4 financieras del BCP consultada el 19/09/2026', () => {
  const bancos = ['atlas','banco-do-brasil','banco-nacion','bancop','basa','bnf','citibank','continental','familiar','gnb','interfisa','itau','solar','sudameris','ueno','zeta']
  const financieras = ['fic','finlatina','fpj','tu-financiera']
  for (const [tipo, esperados] of [['banco', bancos], ['financiera', financieras]]) {
    const filas = PROVEEDORES_FINANCIEROS.filter(p => p.tipo === tipo)
    assert.deepEqual(filas.map(p => p.id).sort(), esperados.sort())
    assert.ok(filas.every(p => new URL(p.url).hostname === 'www.bcp.gov.py' && p.verificado))
  }
})

test('Eko, Vaquita y Rojita son débito; Wally Jaha es prepago y dúo card conserva sus dos funciones', () => {
  const porId = new Map(PROVEEDORES_FINANCIEROS.map(p => [p.id, p]))
  for (const [id, emisor] of [['eko-debito-mastercard','familiar'],['vaquita-debito-mastercard','finlatina'],['eclub-debito-rojita','interfisa']]) {
    assert.equal(porId.get(id)?.producto, 'debito')
    assert.equal(porId.get(id)?.emisor, emisor)
  }
  assert.equal(porId.get('wally-prepago-jaha')?.producto, 'prepago')
  assert.match(porId.get('wally-prepago-jaha').cobertura, /independiente/)
  assert.equal(porId.get('ueno-debito-duo')?.producto, 'debito')
  assert.equal(porId.get('ueno-credito-duo')?.producto, 'credito')
  assert.equal(porId.get('ueno-debito-duo')?.emisor, porId.get('ueno-credito-duo')?.emisor)
  assert.ok(!PROVEEDORES_FINANCIEROS.some(p => p.emisor === 'continental' && p.producto === 'prepago'))
  assert.ok(!PROVEEDORES_FINANCIEROS.some(p => /tigo|pagopar|prex/.test(p.id) && p.tipo.startsWith('tarjeta_')))
})

test('las referencias históricas de salud conservan sus límites en lugar de aparentar habilitación actual', () => {
  for (const p of PROVEEDORES_SALUD_SEGUROS) {
    assert.ok(p.registro?.trim(), p.id)
    assert.ok(p.cobertura?.trim(), p.id)
  }
})

test('la clasificación INCOOP conserva 362 registros únicos, su fecha, página y presencia en el catálogo', () => {
  assert.equal(PROVEEDORES_COOPERATIVAS.length, 362)
  assert.equal(new Set(PROVEEDORES_COOPERATIVAS.map(p=>p.numeroRegistro)).size,362)
  for (const [tipo, total] of [['A',57],['B',69],['C',236]]) {
    assert.equal(PROVEEDORES_COOPERATIVAS.filter(p=>p.clasificacion===tipo).length,total)
  }
  for (const p of PROVEEDORES_COOPERATIVAS) {
    assert.ok(PROVEEDORES.some(x=>x.id===p.id))
    assert.match(p.registro,/2025/)
    assert.match(p.cobertura,/No acredita/)
    assert.ok(p.paginaFuente>=9&&p.paginaFuente<=22)
    assert.equal(p.id,`coop-incoop-${p.numeroRegistro}`)
  }
})

/** Selector real y ranking puro; no abre IndexedDB ni usa datos personales. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const React = require('react')
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
function cargar(archivo, mocks = {}) {
  const modulo = { exports: {} }
  const codigo = ts.transpileModule(fs.readFileSync(path.resolve(raiz, archivo), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(nombre => {
    if (nombre in mocks) return mocks[nombre]
    if (nombre === 'react/jsx-runtime') return require(nombre)
    throw new Error(`Dependencia no aislada: ${nombre}`)
  }, modulo, modulo.exports)
  return modulo.exports
}
const helpers = cargar('src/ui/categoriasRapidas.ts')
const { seleccionarCategoriasRapidas, buscarCategorias, raizCategoria } = helpers
const padre = (id, extra = {}) => ({ id, nombre: `Categoría ${id}`, mote: `Mote ${id}`, icono: 'coin', tipo: 'gasto', orden: id, limite: 0, ...extra })
const categorias = Object.freeze([
  ...Array.from({ length: 8 }, (_, i) => Object.freeze(padre(i + 1))),
  Object.freeze(padre(11, { padreId: 1, nombre: 'Café y merienda', mote: 'Café' })),
  Object.freeze(padre(12, { padreId: 1, nombre: 'Mi tienda especial', mote: 'Mi tienda' })),
  Object.freeze(padre(9, { archivada: true })),
  Object.freeze(padre(91, { padreId: 9, archivada: true })),
  Object.freeze(padre(20, { tipo: 'ingreso', orden: 1 })),
])
const uso = (categoriaId, fecha = '2026-09-20', extra = {}) => Object.freeze({ categoriaId, fecha, tipo: 'gasto', ...extra })
const rapido = (movimientos = [], extra = {}) => seleccionarCategoriasRapidas({ categorias, movimientos, tipo: 'gasto',
  seleccionId: null, desde: '2026-07-01', hasta: '2026-09-29', ...extra })
const ids = lista => lista.map(c => c.id)
const etiqueta = c => `${c.mote} ${c.nombre}`

test('sin historial muestra seis padres por orden y no modifica el catálogo', () => {
  const antes = JSON.stringify(categorias)
  assert.deepEqual(ids(rapido()), [1, 2, 3, 4, 5, 6])
  assert.equal(JSON.stringify(categorias), antes)
  assert.equal(categorias.length, 13)
})

test('agrega el uso de hijas al padre y prioriza frecuencia, luego fecha reciente', () => {
  const movimientos = [uso(11), uso(12), uso(2, '2026-09-21'), uso(2, '2026-09-22'), uso(3, '2026-09-29')]
  assert.deepEqual(ids(rapido(movimientos)), [2, 1, 3, 4, 5, 6])
})

test('ignora futuros, fuera de ventana, transferencias, otro tipo y categorías inexistentes', () => {
  const movimientos = [uso(8, '2026-09-30'), uso(7, '2026-06-30'), uso(6, '2026-09-20', { tipo: 'transferencia' }),
    uso(5, '2026-09-20', { tipo: 'ingreso' }), uso(999), uso(4)]
  assert.deepEqual(ids(rapido(movimientos)), [4, 1, 2, 3, 5, 6])
})

test('una compra en cuotas no desplaza categorías usadas en varias compras reales', () => {
  const movimientos = [...Array.from({ length: 24 }, () => uso(1, '2026-09-29', { grupo: 'compra-en-cuotas' })), uso(2), uso(2)]
  assert.deepEqual(ids(rapido(movimientos)).slice(0, 2), [2, 1])
})

test('editar una hija archivada conserva su padre visible, sin desarchivar ni reemplazar IDs', () => {
  const original = JSON.stringify(categorias)
  const movimientos = Object.freeze([uso(1), uso(2), uso(3), uso(4), uso(5), uso(6)])
  assert.deepEqual(ids(rapido(movimientos, { seleccionId: 91 })), [1, 2, 3, 4, 5, 9])
  assert.equal(raizCategoria(91, categorias).id, 9)
  assert.equal(categorias.find(c => c.id === 91).archivada, true)
  assert.equal(JSON.stringify(categorias), original)
  assert.equal(rapido(movimientos).some(c => c.id === 9), false)
})

test('la búsqueda encuentra hijas por nombre, mote, acento y traducción visible', () => {
  const buscar = consulta => buscarCategorias({ categorias, tipo: 'gasto', consulta, seleccionId: null,
    etiqueta: c => c.id === 11 ? 'Coffee and snacks' : etiqueta(c) })
  assert.deepEqual(ids(buscar('cafe')), [11])
  assert.deepEqual(ids(buscar('COFFEE snacks')), [11])
  assert.deepEqual(ids(buscar('tienda especial')), [12])
  assert.deepEqual(ids(buscar('inexistente')), [])
  assert.equal(buscar('').some(c => c.padreId), false)
  assert.equal(buscar('Mote 9').some(c => c.archivada), false)
  assert.ok(buscarCategorias({ categorias, tipo: 'gasto', consulta: '', seleccionId: 91, etiqueta }).some(c => c.id === 91))
})

test('ingresos tiene su propio ranking y un padre faltante no modifica la categoría seleccionada', () => {
  assert.deepEqual(ids(rapido([uso(1)], { tipo: 'ingreso' })), [20])
  const huerfana = Object.freeze(padre(30, { padreId: 404 }))
  assert.equal(raizCategoria(30, [huerfana]), huerfana)
  const ciclo = [padre(31, { padreId: 32 }), padre(32, { padreId: 31 })]
  assert.ok(raizCategoria(31, ciclo))
})

function nodos(elemento) {
  if (Array.isArray(elemento)) return elemento.flatMap(nodos)
  return React.isValidElement(elemento) ? [elemento, ...nodos(elemento.props.children)] : []
}
function contenido(elemento) {
  if (Array.isArray(elemento)) return elemento.map(contenido).join('')
  if (typeof elemento === 'string') return elemento
  return React.isValidElement(elemento) ? contenido(elemento.props.children) : ''
}
function montar(valor) {
  let cursor = 0, arbol
  const estados = [], cambios = []
  const NombreCategoria = () => null
  const hooks = {
    useId: () => 'selector-test', useEffect() {}, useMemo: fn => fn(),
    useRef: inicial => { const i = cursor++; return estados[i] ??= { current: inicial } },
    useState: inicial => {
      const i = cursor++
      if (!(i in estados)) estados[i] = typeof inicial === 'function' ? inicial() : inicial
      return [estados[i], v => { estados[i] = typeof v === 'function' ? v(estados[i]) : v }]
    },
  }
  const { SelectorCategoriaRapida } = cargar('src/ui/SelectorCategoriaRapida.tsx', {
    react: hooks, '../datos/moneda': { hoy: () => '2026-09-29', sumarDias: () => '2026-07-01' },
    '../i18n': { t: x => x, useIdioma: () => 'es' }, './NombreCategoria': { NombreCategoria },
    './nombresCategorias': { etiquetaCategoria: etiqueta }, './piezas': { Icono: () => null }, './categoriasRapidas': helpers,
  })
  const props = { categorias, movimientos: [], tipo: 'gasto', valor, cambiar: id => { cambios.push(id); props.valor = id } }
  function render() { cursor = 0; arbol = SelectorCategoriaRapida(props) }
  render()
  return {
    cambios, render,
    boton(predicado) { const boton = nodos(arbol).find(n => n.type === 'button' && predicado(n)); assert.ok(boton); boton.props.onClick(); render() },
    categoria(id) { this.boton(n => nodos(n).some(h => h.type === NombreCategoria && h.props.categoria.id === id)) },
    buscar(texto) { const input = nodos(arbol).find(n => n.type === 'input' && n.props.type === 'search'); assert.ok(input); input.props.onChange({ target: { value: texto } }); render() },
  }
}

test('selector real: tocar el padre seleccionado conserva la hija hasta elegir General explícitamente', () => {
  const vista = montar(91)
  vista.categoria(9)
  assert.deepEqual(vista.cambios, [])
  vista.boton(n => n.props['aria-controls'] === 'selector-test-hijas')
  vista.boton(n => contenido(n) === 'General')
  assert.deepEqual(vista.cambios, [9])
})

test('selector real: elegir una hija desde la búsqueda conserva su ID exacto', () => {
  const vista = montar(null)
  vista.boton(n => contenido(n) === 'Todas las categorías')
  vista.buscar('cafe')
  vista.categoria(11)
  assert.deepEqual(vista.cambios, [11])
  vista.categoria(1)
  assert.deepEqual(vista.cambios, [11], 'El acceso del padre no rebaja la selección a General')
})

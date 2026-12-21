/** Catálogos e interfaz pura: no abre IndexedDB, navegador ni conexiones de red. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { afterEach, test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()
function cargar(archivo) {
  let ruta = path.resolve(raiz, archivo)
  if (!path.extname(ruta)) {
    if (fs.existsSync(`${ruta}.ts`)) ruta += '.ts'
    else if (fs.existsSync(`${ruta}.tsx`)) ruta += '.tsx'
    else ruta = path.join(ruta, 'index.ts')
  }
  assert.notEqual(ruta, path.join(raiz, 'src', 'datos', 'db.ts'), 'Los nombres no deben abrir la base personal')
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }
  cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const resolver = nombre => nombre.startsWith('.')
    ? cargar(path.resolve(path.dirname(ruta), nombre)) : require(nombre)
  new Function('require', 'module', 'exports', codigo)(resolver, modulo, modulo.exports)
  return modulo.exports
}

const { CATEGORIAS_PROPUESTAS } = cargar('src/catalogos/proveedores.ts')
const { CATEGORIAS_TRADUCIDAS } = cargar('src/i18n/categoriasCatalogo.ts')
const { nombreCategoria, etiquetaCategoria, moteCategoria } = cargar('src/ui/nombresCategorias.ts')
const { establecerIdioma, obtenerIdioma } = cargar('src/i18n/index.ts')
const idiomas = ['es', 'pt', 'en', 'ja']
const canonicas = CATEGORIAS_PROPUESTAS.flatMap(p => [
  { catalogoId: p.id, nombre: p.nombre, mote: p.mote, esSubcategoria: false },
  ...p.subcategorias.map(h => ({ catalogoId: h.id, nombre: h.nombre, mote: h.nombre, esSubcategoria: true })),
])
const categoria = c => Object.freeze({ catalogoId: c.catalogoId, nombre: c.nombre, mote: c.mote })
const etiquetaLiteral = c => c.mote && c.mote !== c.nombre ? `${c.mote} (${c.nombre})` : c.nombre
afterEach(() => establecerIdioma('es'))

test('cada ID de categoría y subcategoría tiene una entrada única de traducción, sin claves huérfanas', () => {
  const ids = canonicas.map(c => c.catalogoId)
  assert.equal(new Set(ids).size, ids.length, 'IDs de categorías y subcategorías sin colisiones')
  assert.equal(CATEGORIAS_PROPUESTAS.length, 33)
  assert.ok(canonicas.filter(c => c.esSubcategoria).length >= 175, 'Conservar todas las subcategorías, incluidas las de salud y seguros')
  assert.deepEqual(Object.keys(CATEGORIAS_TRADUCIDAS).sort(), [...ids].sort())
  for (const c of canonicas) {
    const tr = CATEGORIAS_TRADUCIDAS[c.catalogoId]
    assert.equal(tr.es, c.nombre, `${c.catalogoId}: nombre de fábrica`)
    assert.equal(tr.mote, c.mote, `${c.catalogoId}: mote de fábrica`)
    assert.equal(tr.esSubcategoria, c.esSubcategoria, `${c.catalogoId}: padre o hija`)
    for (const idioma of idiomas) {
      assert.equal(typeof tr[idioma], 'string', `${c.catalogoId}/${idioma}`)
      assert.ok(tr[idioma].trim().length > 0, `${c.catalogoId}/${idioma}: traducción vacía`)
      assert.equal(tr[idioma], tr[idioma].trim(), `${c.catalogoId}/${idioma}: espacios sobrantes`)
      assert.doesNotMatch(tr[idioma], /\b(?:TODO|TRANSLATE|PENDING)\b|\ufffd/, `${c.catalogoId}/${idioma}: marcador o texto dañado`)
    }
  }
})

for (const idioma of idiomas) {
  test(`${idioma}: todos los padres e hijas canónicos muestran el nombre del idioma elegido`, () => {
    establecerIdioma(idioma)
    for (const c of canonicas) {
      const original = categoria(c)
      const esperado = CATEGORIAS_TRADUCIDAS[c.catalogoId][idioma]
      assert.equal(nombreCategoria(original), esperado, c.catalogoId)
      assert.equal(moteCategoria(original), c.esSubcategoria || c.mote === c.nombre ? '' : c.mote, c.catalogoId)
      assert.equal(etiquetaCategoria(original), c.esSubcategoria ? esperado
        : c.mote && c.mote !== c.nombre ? `${c.mote} (${esperado})` : esperado, c.catalogoId)
      assert.deepEqual(original, { catalogoId: c.catalogoId, nombre: c.nombre, mote: c.mote }, 'Traducir no modifica los datos')
    }
  })
}

test('los mismos objetos cambian de idioma sin recarga ni traducciones congeladas', () => {
  const entradas = canonicas.map(categoria)
  for (const idioma of ['en', 'ja', 'pt', 'es', 'ja', 'en']) {
    establecerIdioma(idioma)
    assert.equal(obtenerIdioma(), idioma)
    for (const c of entradas) {
      assert.equal(nombreCategoria(c), CATEGORIAS_TRADUCIDAS[c.catalogoId][idioma], `${c.catalogoId}/${idioma}`)
    }
  }
})

test('sin catalogoId o con ID desconocido se conserva el texto, aunque coincida con el catálogo o un alias antiguo', () => {
  const ejemplos = [
    ...canonicas.map(({ nombre, mote }) => ({ nombre, mote })),
    ...canonicas.map(({ nombre, mote }) => ({ nombre, mote, catalogoId: 'categoria-personal-desconocida' })),
    { nombre: 'Comida y súper', mote: 'Provisiones' },
    { nombre: 'Supermercado', mote: 'Súper' },
    { nombre: 'Mi comida 🥑', mote: 'Personal', catalogoId: 'mi-categoria' },
  ]
  for (const idioma of idiomas) {
    establecerIdioma(idioma)
    for (const original of ejemplos) {
      const c = Object.freeze(original)
      assert.equal(nombreCategoria(c), c.nombre, `${idioma}/${c.nombre}`)
      assert.equal(etiquetaCategoria(c), etiquetaLiteral(c), `${idioma}/${c.nombre}`)
    }
  }
})

test('renombrar solo nombre, solo mote o ambos desactiva la traducción sin perder catalogoId', () => {
  for (const idioma of idiomas) {
    establecerIdioma(idioma)
    for (const original of canonicas) {
      const cambios = [
        { ...categoria(original), nombre: `Mi categoría: ${original.nombre}` },
        { ...categoria(original), mote: 'Mi mote personal' },
        { ...categoria(original), nombre: 'Mis gastos familiares', mote: 'Nuestra elección' },
        { ...categoria(original), nombre: `${original.nombre} ` },
        { ...categoria(original), mote: `${original.mote} ` },
      ]
      for (const cambio of cambios) {
        const c = Object.freeze(cambio)
        assert.equal(nombreCategoria(c), c.nombre, `${original.catalogoId}/${idioma}: conservar nombre personalizado`)
        assert.equal(moteCategoria(c), c.mote === c.nombre ? '' : c.mote, `${original.catalogoId}/${idioma}: conservar mote personalizado`)
        assert.equal(etiquetaCategoria(c), etiquetaLiteral(c), `${original.catalogoId}/${idioma}: conservar mote personalizado`)
      }
    }
  }
})

test('los alias de fábrica explícitos usan el ID correcto; padres conservan mote y las hijas no repiten el mote español', () => {
  const padre = Object.freeze({ catalogoId: 'alimentacion', nombre: 'Comida y súper', mote: 'Provisiones' })
  const hija = Object.freeze({ catalogoId: 'alimentacion-1', nombre: 'Supermercado', mote: 'Súper' })
  for (const idioma of idiomas) {
    establecerIdioma(idioma)
    const nombrePadre = CATEGORIAS_TRADUCIDAS.alimentacion[idioma]
    const nombreHija = CATEGORIAS_TRADUCIDAS['alimentacion-1'][idioma]
    assert.equal(nombreCategoria(padre), nombrePadre)
    assert.equal(moteCategoria(padre), 'Provisiones')
    assert.equal(etiquetaCategoria(padre), `Provisiones (${nombrePadre})`)
    assert.equal(nombreCategoria(hija), nombreHija)
    assert.equal(moteCategoria(hija), '')
    assert.equal(etiquetaCategoria(hija), nombreHija)
    for (const c of [
      { ...padre, catalogoId: 'salud' },
      { ...hija, catalogoId: 'salud-1' },
      { ...padre, nombre: 'Comida y super' },
      { ...padre, mote: 'Mis provisiones' },
      { ...hija, mote: 'Mi súper' },
    ]) {
      assert.equal(nombreCategoria(Object.freeze(c)), c.nombre, 'Parecido o ID ajeno no prueba identidad de fábrica')
      assert.equal(etiquetaCategoria(c), etiquetaLiteral(c))
    }
  }
})

test('un mote personalizado igual al nombre se muestra una sola vez en cualquier idioma', () => {
  const c = Object.freeze({ catalogoId: 'salud', nombre: 'Mi salud', mote: 'Mi salud' })
  for (const idioma of idiomas) {
    establecerIdioma(idioma)
    assert.equal(nombreCategoria(c), 'Mi salud')
    assert.equal(moteCategoria(c), '')
    assert.equal(etiquetaCategoria(c), 'Mi salud')
  }
})

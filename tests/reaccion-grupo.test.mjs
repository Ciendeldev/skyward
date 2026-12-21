/** Real JSX and handlers, with local hook state and mocked visual leaves; no browser or database. */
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
function cargar(archivo, reemplazos = {}, cache = new Map()) {
  let ruta = path.resolve(raiz, archivo)
  if (!path.extname(ruta)) ruta += fs.existsSync(`${ruta}.ts`) ? '.ts' : '.tsx'
  if (cache.has(ruta)) return cache.get(ruta).exports
  const modulo = { exports: {} }; cache.set(ruta, modulo)
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'module', 'exports', codigo)(nombre => {
    if (nombre in reemplazos) return reemplazos[nombre]
    if (nombre.endsWith('.css')) return {}
    if (nombre === 'react/jsx-runtime') return require(nombre)
    assert.ok(nombre.startsWith('.'), `Dependencia inesperada: ${nombre}`)
    assert.ok(!nombre.includes('/datos/'), 'Las pruebas de la reacción no abren datos financieros')
    return cargar(path.resolve(path.dirname(ruta), nombre), reemplazos, cache)
  }, modulo, modulo.exports)
  return modulo.exports
}
const { siguienteTurnoGrupo } = cargar('src/personajes/turnosReaccion.ts')
const { FRASES_GASTOS } = cargar('src/personajes/frasesGastos.ts')
const { traduccionesReaccionGrupo } = cargar('src/i18n/reaccionGrupo.ts')
const todos = ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']
const nombres = { frieren: 'Frieren', fern: 'Fern', stark: 'Stark', himmel: 'Himmel', heiter: 'Heiter', eisen: 'Eisen' }

function nodos(elemento) {
  if (Array.isArray(elemento)) return elemento.flatMap(nodos)
  if (!React.isValidElement(elemento)) return []
  return [elemento, ...nodos(elemento.props.children)]
}
function texto(elemento) {
  if (Array.isArray(elemento)) return elemento.map(texto).join('')
  if (typeof elemento === 'string' || typeof elemento === 'number') return String(elemento)
  return React.isValidElement(elemento) ? texto(elemento.props.children) : ''
}
const clase = (nodo, nombre) => nodo.props.className?.split(' ').includes(nombre)

function montar(propsIniciales = {}) {
  const estado = []; const efectos = []
  let cursor = 0, cambiado = false, idioma = 'es', arbol
  let props = { seleccion: null, ...propsIniciales }
  const hooks = {
    useState(inicial) {
      const n = cursor++
      if (!(n in estado)) estado[n] = typeof inicial === 'function' ? inicial() : inicial
      return [estado[n], valor => {
        const nuevo = typeof valor === 'function' ? valor(estado[n]) : valor
        if (!Object.is(nuevo, estado[n])) { estado[n] = nuevo; cambiado = true }
      }]
    },
    useRef(inicial) { const n = cursor++; return estado[n] ??= { current: inicial } },
    useId() { return 'grupo-prueba' },
    useEffect(fn, deps) {
      const n = cursor++, anterior = estado[n]
      if (!anterior || deps.some((v, i) => !Object.is(v, anterior[i]))) { estado[n] = deps; efectos.push(fn) }
    },
  }
  const RetratoAnimado = () => null
  const SelectorLila = () => null
  const NombreCategoria = () => null
  const { ReaccionGasto } = cargar('src/personajes/ReaccionGasto.tsx', {
    react: hooks,
    '../datos/moneda': { plata: monto => `${monto} Gs.` },
    '../i18n': { useIdioma: () => idioma, numero: n => String(n), t: (clave, params = {}) => {
      const cadena = idioma === 'es' ? clave : traduccionesReaccionGrupo[clave]?.[idioma] ?? clave
      return cadena.replace(/\{([^}]+)\}/g, (_, k) => params[k] ?? '')
    } },
    '../ui/NombreCategoria': { NombreCategoria }, '../ui/SelectorLila': { SelectorLila }, './elenco': { NOMBRES: nombres },
    './RetratoAnimado': { RetratoAnimado }, './usePausaPersonaje': { usePausaPersonaje: animaciones => !animaciones },
  })
  function render(cambios = {}) {
    props = { ...props, ...cambios }
    for (let intento = 0; intento < 8; intento++) {
      cursor = 0; cambiado = false
      arbol = ReaccionGasto(props)
      while (efectos.length) efectos.shift()()
      if (!cambiado) return arbol
    }
    throw new Error('La reacción entró en un bucle de render')
  }
  const buscar = predicado => nodos(arbol).find(predicado)
  const retratos = () => nodos(arbol).filter(n => n.type === RetratoAnimado)
  const botones = () => nodos(arbol).filter(n => n.type === 'button' && clase(n, 'reaccion-gasto-personaje'))
  render()
  return {
    render, retratos, botones, buscar, arbol: () => arbol,
    voz: () => arbol.props['data-personaje'],
    frase: () => texto(buscar(n => clase(n, 'reaccion-gasto-frase'))?.props.children[1]),
    elegir(valor) { buscar(n => n.type === SelectorLila).props.onValueChange(valor); render() },
    otra() { buscar(n => n.type === 'button' && clase(n, 'btn')).props.onClick(); render() },
    tocar(quien) { botones().find(n => n.props['aria-label'].includes(nombres[quien])).props.onClick(); render() },
    idioma(valor) { idioma = valor; render() },
    categoria: () => buscar(n => n.type === NombreCategoria)?.props.categoria,
  }
}
const seleccion = { id: 'alimentacion', solicitud: 1, categoria: { id: 7, nombre: 'Alimentación', mote: 'Provisiones', catalogoId: 'alimentacion' }, monto: 150000, porcentaje: 25, periodo: 'septiembre 2026' }

test('turnos del grupo incluyen a los seis antes de repetir, aun con azar constante', () => {
  for (const valor of [0, 0.99, 1, -1, NaN]) {
    let pendientes = [], anterior
    for (let ronda = 0; ronda < 4; ronda++) {
      const participantes = []
      for (let n = 0; n < 6; n++) {
        const turno = siguienteTurnoGrupo(pendientes, anterior, () => valor)
        assert.notEqual(turno.quien, anterior)
        participantes.push(turno.quien); anterior = turno.quien; pendientes = turno.pendientes
      }
      assert.deepEqual(participantes.sort(), [...todos].sort())
    }
  }
})

test('todo el grupo muestra seis retratos y botones reales desde el estado inicial', () => {
  const vista = montar({ inicial: 'himmel' })
  assert.equal(vista.arbol().props['data-modo'], 'grupo')
  assert.deepEqual(vista.retratos().map(n => n.props.quien), todos)
  assert.equal(vista.botones().length, 6)
  assert.equal(vista.botones().filter(n => n.props['aria-pressed']).length, 0)
  assert.equal(texto(vista.buscar(n => n.type === 'h3')), 'Todo el grupo', 'La invitación inicial no se atribuye a una voz inexistente')
  assert.equal(vista.voz(), undefined)
  assert.ok(vista.retratos().every(n => n.props.pausado && n.props.alternar === false))
})

test('tocar a cada personaje mantiene al grupo y el gasto, cambia una sola voz contextual', () => {
  const original = structuredClone(seleccion)
  const vista = montar({ seleccion })
  for (const quien of todos) {
    vista.tocar(quien)
    assert.equal(vista.voz(), quien)
    assert.equal(vista.arbol().props['data-modo'], 'grupo')
    assert.equal(vista.retratos().length, 6)
    assert.equal(vista.botones().filter(n => n.props['aria-pressed']).length, 1)
    assert.equal(vista.retratos().filter(n => !n.props.pausado).length, 1)
    assert.equal(vista.categoria(), seleccion.categoria)
    assert.match(texto(vista.arbol()), /150000 Gs\./)
    assert.match(texto(vista.arbol()), /25 %/)
    assert.ok(FRASES_GASTOS[quien].some(f => f.contextos.includes('comida') && vista.frase().includes(f.es)))
  }
  assert.deepEqual(seleccion, original, 'No se modifica la selección ni sus importes')
})

test('otra frase recorre los seis; modo individual muestra y conserva sólo la elección', () => {
  const vista = montar({ seleccion })
  const participantes = [vista.voz()]
  for (let n = 0; n < 5; n++) { vista.otra(); participantes.push(vista.voz()) }
  assert.deepEqual(participantes.sort(), [...todos].sort())
  vista.elegir('himmel')
  assert.equal(vista.arbol().props['data-modo'], 'individual')
  assert.deepEqual(vista.retratos().map(n => n.props.quien), ['himmel'])
  const anterior = vista.frase()
  vista.otra(); assert.equal(vista.voz(), 'himmel'); assert.notEqual(vista.frase(), anterior)
  vista.elegir('')
  assert.equal(vista.arbol().props['data-modo'], 'grupo'); assert.equal(vista.retratos().length, 6)
  assert.notEqual(vista.voz(), 'himmel', 'Volver al grupo libera la selección fija')
  assert.equal(vista.categoria(), seleccion.categoria)
})

test('idioma y pausas conservan una voz contextual sin activar los otros cinco', () => {
  const vista = montar({ seleccion, animaciones: false })
  vista.tocar('fern')
  const frase = FRASES_GASTOS.fern.find(f => vista.frase().includes(f.es))
  for (const idioma of ['es', 'pt', 'en', 'ja']) {
    vista.idioma(idioma)
    assert.equal(vista.voz(), 'fern')
    assert.ok(vista.frase().includes(frase[idioma]))
    assert.ok(vista.retratos().every(n => n.props.pausado))
    assert.equal(vista.retratos().length, 6)
  }
  for (const idiomas of Object.values(traduccionesReaccionGrupo)) for (const idioma of ['pt', 'en', 'ja']) assert.ok(idiomas[idioma]?.trim())
})

test('cambiar categoría conserva el modo y cambia el contexto sin reiniciar los turnos', () => {
  const vista = montar({ seleccion })
  const participantes = [vista.voz()]
  for (let n = 2; n <= 6; n++) {
    vista.render({ seleccion: { ...seleccion, solicitud: n, categoria: { ...seleccion.categoria, catalogoId: 'viajes' } } })
    participantes.push(vista.voz())
    assert.ok(FRASES_GASTOS[vista.voz()].some(f => f.contextos.includes('viaje') && vista.frase().includes(f.es)))
  }
  assert.deepEqual(participantes.sort(), [...todos].sort())
})

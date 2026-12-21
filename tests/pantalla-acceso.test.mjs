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
  const ruta = path.resolve(raiz, archivo)
  const modulo = { exports: {} }
  const codigo = ts.transpileModule(fs.readFileSync(ruta, 'utf8'), {
    compilerOptions: { esModuleInterop: true, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'module', 'exports', 'window', 'document', codigo)(nombre => {
    if (nombre in mocks) return mocks[nombre]
    if (nombre === 'react/jsx-runtime') return require(nombre)
    if (nombre.endsWith('.css')) return {}
    if (nombre.endsWith('.png')) return nombre
    assert.ok(nombre.startsWith('.'), `Dependencia inesperada: ${nombre}`)
    assert.ok(!nombre.includes('datos') && !nombre.includes('auth'), 'La pantalla no abre datos ni proveedores de identidad')
    return cargar(path.resolve(path.dirname(ruta), nombre + '.ts'), mocks)
  }, modulo, modulo.exports, { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) }, { documentElement: { dataset: {} } })
  return modulo.exports
}
const { ambienteSegunHora, milisegundosHastaCambio } = cargar('src/acceso/horarioAcceso.ts')

test('el paisaje cambia exactamente a las 06 y 18 según la hora local', () => {
  for (const [h, m, s, ambiente, espera] of [[5, 59, 59, 'noche', 1000], [6, 0, 0, 'dia', 43_200_000], [17, 59, 59, 'dia', 1000], [18, 0, 0, 'noche', 43_200_000]]) {
    const fecha = new Date(2026, 8, 20, h, m, s)
    assert.equal(ambienteSegunHora(fecha), ambiente)
    assert.equal(milisegundosHastaCambio(fecha), espera)
  }
})

test('el siguiente amanecer atraviesa el fin del mes sin mutar la fecha recibida', () => {
  const fecha = new Date(2026, 11, 31, 23, 59, 59, 500)
  const antes = fecha.getTime()
  assert.equal(milisegundosHastaCambio(fecha), 21_600_500)
  assert.equal(fecha.getTime(), antes)
})

function nodos(elemento) {
  if (Array.isArray(elemento)) return elemento.flatMap(nodos)
  return React.isValidElement(elemento) ? [elemento, ...nodos(elemento.props.children)] : []
}
function contenido(elemento) {
  if (Array.isArray(elemento)) return elemento.map(contenido).join('')
  if (typeof elemento === 'string' || typeof elemento === 'number') return String(elemento)
  return React.isValidElement(elemento) ? contenido(elemento.props.children) : ''
}
function montar(iniciales = {}) {
  let props = iniciales, cursor = 0, cambiado = false, arbol, foco = 0
  const estados = [], efectos = []
  const hooks = {
    useState(inicial) {
      const i = cursor++
      if (!(i in estados)) estados[i] = typeof inicial === 'function' ? inicial() : inicial
      return [estados[i], valor => {
        const nuevo = typeof valor === 'function' ? valor(estados[i]) : valor
        if (!Object.is(nuevo, estados[i])) { estados[i] = nuevo; cambiado = true }
      }]
    },
    useRef(inicial) { const i = cursor++; return estados[i] ??= { current: inicial === null ? { querySelector: () => ({ focus: () => foco++ }) } : inicial } },
    useId() { return 'acceso-test' },
    useEffect(fn, deps) {
      const i = cursor++, previo = estados[i]
      if (!previo || deps.some((v, j) => !Object.is(v, previo.deps[j]))) efectos.push(() => {
        previo?.limpiar?.(); estados[i] = { deps, limpiar: fn() }
      })
    },
  }
  const FrierenLibro = () => null
  const { PantallaAcceso } = cargar('src/acceso/PantallaAcceso.tsx', {
    react: hooks, '../ui/LogoFrieren': { LogoFrieren: () => null }, '../ui/SelectorLila': { SelectorLila: () => null }, './FrierenLibro': { FrierenLibro },
    '../personajes/usePausaPersonaje': { usePausaPersonaje: () => false }, './useAmbienteAcceso': { useAmbienteAcceso: () => 'dia' },
    '../propuestas/PaisajeVivo': { PaisajeVivo: () => null },
  })
  function render(cambios = {}) {
    props = { ...props, ...cambios }
    for (let i = 0; i < 10; i++) {
      cursor = 0; cambiado = false; arbol = PantallaAcceso(props)
      while (efectos.length) efectos.shift()()
      if (!cambiado) return
    }
    throw new Error('Render infinito')
  }
  const buscar = predicado => nodos(arbol).find(predicado)
  render()
  return {
    render, buscar, foco: () => foco,
    input: nombre => buscar(n => n.type === 'input' && n.props.name === nombre),
    escribir(nombre, valor) { buscar(n => n.type === 'input' && n.props.name === nombre).props.onChange({ target: { value: valor } }); render() },
    boton(texto) { const boton = buscar(n => n.type === 'button' && contenido(n) === texto); assert.ok(boton, texto); boton.props.onClick(); render() },
    enviar() { return buscar(n => n.type === 'form').props.onSubmit({ preventDefault() {} }) },
    actor: () => buscar(n => n.type === FrierenLibro),
    desmontar() { for (const estado of estados) estado?.limpiar?.() },
  }
}

test('sin adaptador el formulario sólo muestra la demostración y vacía la contraseña', async () => {
  const vista = montar()
  vista.escribir('identidad', 'demo'); vista.escribir('clave', 'una-clave-ficticia')
  await vista.enviar(); vista.render()
  assert.match(contenido(vista.buscar(n => n.props.role === 'status')), /no se crean cuentas/)
  assert.equal(vista.input('clave').props.value, '')
})

test('un doble envío produce una sola llamada, conserva contraseña en error y expone estado accesible', async () => {
  let resolver, llamadas = 0, enviados
  const vista = montar({ onSubmit: datos => { llamadas++; enviados = datos; return new Promise(r => { resolver = r }) } })
  vista.escribir('identidad', '  demo  '); vista.escribir('clave', '  clave privada  ')
  const envio = vista.enviar(); await vista.enviar(); vista.render()
  assert.equal(llamadas, 1)
  assert.deepEqual(enviados, { modo: 'entrar', identidad: 'demo', usuario: '', clave: '  clave privada  ', idioma: 'es' })
  assert.equal(vista.buscar(n => n.type === 'form').props['aria-busy'], true)
  assert.equal(vista.input('identidad').props.disabled, true)
  resolver({ error: 'No fue posible acceder.' }); await envio; vista.render()
  assert.equal(contenido(vista.buscar(n => n.props.role === 'alert')), 'No fue posible acceder.')
  assert.equal(vista.input('clave').props.value, '  clave privada  ')
})

test('registro exige alias simple y al recuperar cambia el foco y no envía contraseña', async () => {
  const enviados = []
  const vista = montar({ onSubmit: async datos => { enviados.push(datos); return { mensaje: 'OK' } } })
  vista.boton('Crear cuenta')
  assert.equal(vista.input('usuario').props.pattern, '[a-zA-Z0-9_]{3,32}')
  assert.equal(vista.input('clave').props.minLength, 10)
  vista.boton('Iniciar sesión'); vista.escribir('clave', 'secreto')
  vista.boton('¿Olvidaste tu contraseña?')
  assert.equal(vista.input('clave'), undefined)
  assert.equal(vista.input('identidad').props.type, 'email')
  assert.equal(vista.foco(), 3)
  vista.escribir('identidad', 'ejemplo@example.test'); await vista.enviar(); vista.render()
  assert.deepEqual(enviados[0], { modo: 'recuperar', identidad: 'ejemplo@example.test', usuario: '', clave: '', idioma: 'es' })
})

test('recuperando fuerza nueva contraseña y descarta la respuesta de un envío anterior', async () => {
  let resolver
  const vista = montar({ onSubmit: () => new Promise(r => { resolver = r }) })
  const anterior = vista.enviar(); vista.render({ recuperando: true })
  assert.equal(vista.input('identidad'), undefined)
  assert.equal(vista.input('clave').props.autoComplete, 'new-password')
  assert.equal(vista.input('clave').props.minLength, 10)
  resolver({ error: 'Respuesta obsoleta' }); await anterior; vista.render()
  assert.equal(vista.buscar(n => n.props.role === 'alert'), undefined)
  assert.equal(vista.buscar(n => n.type === 'form').props['aria-busy'], false)
})

test('configuración pendiente bloquea el adaptador y el libro sólo cubre ojos dentro del bloque clave', async () => {
  let llamadas = 0
  const vista = montar({ configuracionPendiente: true, onSubmit: async () => { llamadas++; return {} } })
  await vista.enviar(); assert.equal(llamadas, 0)
  const bloque = vista.buscar(n => n.props.className === 'pa-clave')
  bloque.props.onFocusCapture(); vista.render()
  assert.equal(vista.actor().props.ocultarOjos, true)
  bloque.props.onBlurCapture({ currentTarget: { contains: () => true }, relatedTarget: {} }); vista.render()
  assert.equal(vista.actor().props.ocultarOjos, true)
  bloque.props.onBlurCapture({ currentTarget: { contains: () => false }, relatedTarget: null }); vista.render()
  assert.equal(vista.actor().props.ocultarOjos, false)
})

test('el idioma elegido se envía al adaptador y las cuatro traducciones conservan las mismas claves', async () => {
  const { TEXTOS_FORMULARIO_ACCESO, TEXTOS_ACCESO } = cargar('src/propuestas/acceso/textosAcceso.ts')
  for (const diccionario of [TEXTOS_ACCESO, TEXTOS_FORMULARIO_ACCESO]) {
    for (const idioma of ['pt', 'en', 'ja']) assert.deepEqual(Object.keys(diccionario[idioma]).sort(), Object.keys(diccionario.es).sort())
  }
  let enviados
  const vista = montar({ onSubmit: async datos => { enviados = datos; return {} } })
  vista.buscar(n => n.props['aria-label'] === 'Idioma').props.onValueChange('ja'); vista.render()
  await vista.enviar()
  assert.equal(enviados.idioma, 'ja')
})

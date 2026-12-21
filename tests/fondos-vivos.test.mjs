/** Componente y geometría reales con reloj/canvas falsos. Sin navegador, archivos de imagen ni red. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
function cargar(archivo, mocks = {}, globals = {}) {
  const modulo = { exports: {} }
  const codigo = ts.transpileModule(fs.readFileSync(path.join(raiz, archivo), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'module', 'exports', ...Object.keys(globals), codigo)(nombre => {
    if (nombre in mocks) return mocks[nombre]
    if (nombre === 'react/jsx-runtime') return require(nombre)
    if (nombre.endsWith('.css')) return {}
    throw new Error(`Dependencia no aislada: ${nombre}`)
  }, modulo, modulo.exports, ...Object.values(globals))
  return modulo.exports
}
const horario = cargar('src/propuestas/horarioFondo.ts')
const { fondoPorHora, encuadreFondo } = horario
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≈ ${b}`)

test('la selección horaria cambia exactamente a las 06, 12, 17 y 20', () => {
  for (const [hora, esperado] of [[0, 'lago-estrellas'], [5.999, 'lago-estrellas'], [6, 'rio-azuluna'],
    [11.999, 'rio-azuluna'], [12, 'bosque-memorias'], [16.999, 'bosque-memorias'], [17, 'biblioteca-lluvia'],
    [19.999, 'biblioteca-lluvia'], [20, 'lago-estrellas'], [23.999, 'lago-estrellas']]) {
    assert.equal(fondoPorHora(hora), esperado, `hora ${hora}`)
  }
})

test('cover llena móvil y escritorio sin bandas, recorta simétricamente y alinea el centro', () => {
  for (const [ancho, alto] of [[320, 740], [390, 844], [844, 390], [1440, 900], [1920, 1080]]) {
    for (const [imagenAncho, imagenAlto] of [[1536, 1024], [1920, 1080], [1024, 1536]]) {
      const f = encuadreFondo(ancho, alto, imagenAncho, imagenAlto)
      assert.ok(imagenAncho * f.escala >= ancho - 1e-8)
      assert.ok(imagenAlto * f.escala >= alto - 1e-8)
      assert.ok(f.x <= 1e-8 && f.y <= 1e-8)
      cerca(f.x + imagenAncho * f.escala / 2, ancho / 2)
      cerca(f.y + imagenAlto * f.escala / 2, alto / 2)
      assert.ok(Math.abs(f.x) < 1e-8 || Math.abs(f.y) < 1e-8, 'Uno de los ejes debe coincidir con el viewport')
    }
  }
})

function emisor() {
  const eventos = new Map()
  return {
    addEventListener(nombre, fn) { if (!eventos.has(nombre)) eventos.set(nombre, new Set()); eventos.get(nombre).add(fn) },
    removeEventListener(nombre, fn) { eventos.get(nombre)?.delete(fn) },
    emitir(nombre) { for (const fn of [...eventos.get(nombre) ?? []]) fn() },
    cantidad(nombre) { return eventos.get(nombre)?.size ?? 0 },
  }
}
function contexto() {
  const llamadas = []
  const ctx = { llamadas }
  for (const nombre of ['setTransform', 'clearRect', 'drawImage', 'fillRect', 'save', 'restore', 'beginPath', 'lineTo', 'moveTo', 'closePath', 'clip', 'rect']) {
    ctx[nombre] = (...args) => llamadas.push({ nombre, args })
  }
  return ctx
}
function montar({ pausado = false, hidden = false, reduced = false, id = 'rio-azuluna', width = 390, height = 844 } = {}) {
  const ctx = contexto()
  const medida = { width, height }
  const canvas = { width: 0, height: 0, getBoundingClientRect: () => medida, getContext: () => ctx }
  const imagenes = [], observadores = [], raf = new Map(), cancelados = []
  const media = { ...emisor(), matches: reduced }
  const documento = { ...emisor(), hidden, createElement: nombre => {
    assert.equal(nombre, 'canvas')
    return { width: 0, height: 0, getContext: () => contexto() }
  } }
  const ventana = { matchMedia: () => media }
  let siguienteRaf = 0
  class Imagen {
    naturalWidth = 1920
    naturalHeight = 1080
    onload = null
    src = ''
    constructor() { imagenes.push(this) }
    cargar() { this.onload?.() }
  }
  class Observador {
    conectado = false
    constructor(fn) { this.fn = fn; observadores.push(this) }
    observe(elemento) { assert.equal(elemento, canvas); this.conectado = true }
    disconnect() { this.conectado = false }
  }
  let cursor = 0, cambiado = false, arbol, props = { id, imagen: '/fondo-ficticio.png', pausado }
  const slots = [], efectos = []
  const hooks = {
    useRef(inicial) { const i = cursor++; return slots[i] ??= { current: inicial === null ? canvas : inicial } },
    useState(inicial) {
      const i = cursor++
      if (!(i in slots)) slots[i] = typeof inicial === 'function' ? inicial() : inicial
      return [slots[i], valor => { const nuevo = typeof valor === 'function' ? valor(slots[i]) : valor
        if (!Object.is(nuevo, slots[i])) { slots[i] = nuevo; cambiado = true } }]
    },
    useEffect(fn, deps) {
      const i = cursor++, previo = slots[i]
      if (!previo || deps.some((v, j) => !Object.is(v, previo.deps[j]))) efectos.push(() => {
        previo?.limpiar?.(); slots[i] = { deps, limpiar: fn() }
      })
    },
  }
  const { PaisajeVivo } = cargar('src/propuestas/PaisajeVivo.tsx', { react: hooks, './horarioFondo': horario }, {
    window: ventana, document: documento, Image: Imagen, ResizeObserver: Observador,
    requestAnimationFrame: fn => { const id = ++siguienteRaf; raf.set(id, fn); return id },
    cancelAnimationFrame: id => { cancelados.push(id); raf.delete(id) },
  })
  function render(cambios = {}) {
    props = { ...props, ...cambios }
    for (let i = 0; i < 10; i++) {
      cursor = 0; cambiado = false; arbol = PaisajeVivo(props)
      while (efectos.length) efectos.shift()()
      if (!cambiado) return
    }
    throw new Error('Render infinito')
  }
  render()
  return {
    ctx, canvas, imagenes, observadores, raf, cancelados, documento, media, render,
    pausado: () => arbol.props['data-pausado'],
    tick(ahora) { const pendientes = [...raf.values()]; raf.clear(); pendientes.forEach(fn => fn(ahora)) },
    ocultar(valor) { documento.hidden = valor; documento.emitir('visibilitychange'); render() },
    reducir(valor) { media.matches = valor; media.emitir('change'); render() },
    medir(ancho, alto) { medida.width = ancho; medida.height = alto; observadores.filter(o => o.conectado).forEach(o => o.fn()) },
    desmontar() { for (const slot of slots) slot?.limpiar?.() },
  }
}

test('pausa explícita, movimiento reducido y pestaña oculta evitan iniciar RAF u observar tamaño', () => {
  for (const opciones of [{ pausado: true }, { reduced: true }, { hidden: true }]) {
    const vista = montar(opciones)
    assert.equal(vista.pausado(), true)
    assert.equal(vista.imagenes.length, 0)
    assert.equal(vista.observadores.length, 0)
    assert.equal(vista.raf.size, 0)
    vista.desmontar()
    assert.equal(vista.documento.cantidad('visibilitychange'), 0)
    assert.equal(vista.media.cantidad('change'), 0)
  }
})

test('pausar una animación activa cancela su cuadro, limpia el lienzo y desconecta resize', () => {
  const vista = montar()
  assert.equal(vista.raf.size, 0, 'La imagen debe estar cargada antes del primer cuadro')
  vista.imagenes[0].cargar(); vista.tick(100)
  assert.equal(vista.raf.size, 1)
  const pendiente = [...vista.raf.keys()][0]
  const tardio = [...vista.raf.values()][0]
  vista.render({ pausado: true })
  assert.equal(vista.raf.size, 0)
  assert.ok(vista.cancelados.includes(pendiente))
  assert.equal(vista.observadores[0].conectado, false)
  assert.equal(vista.ctx.llamadas.at(-1).nombre, 'clearRect')
  const llamadas = vista.ctx.llamadas.length
  tardio(200)
  assert.equal(vista.ctx.llamadas.length, llamadas, 'Un RAF que ya se entregaba no debe dibujar después de limpiar')
  assert.equal(vista.raf.size, 0)
  vista.render({ pausado: false }); vista.imagenes.at(-1).cargar(); vista.tick(300)
  assert.equal(vista.raf.size, 1)
  assert.equal(vista.observadores.filter(o => o.conectado).length, 1)
  vista.desmontar()
})

test('hidden y reduced se combinan con pausa explícita; ninguna reactivación deja dos relojes', () => {
  const vista = montar()
  vista.imagenes[0].cargar(); vista.tick(100)
  vista.ocultar(true)
  assert.equal(vista.raf.size, 0)
  vista.reducir(true); vista.ocultar(false)
  assert.equal(vista.pausado(), true)
  assert.equal(vista.raf.size, 0)
  vista.reducir(false); vista.imagenes.at(-1).cargar()
  assert.equal(vista.raf.size, 1)
  vista.render({ pausado: true }); vista.ocultar(true); vista.ocultar(false)
  assert.equal(vista.raf.size, 0, 'Volver a la pestaña no debe cancelar la pausa elegida')
  vista.render({ pausado: false }); vista.imagenes.at(-1).cargar(); vista.tick(300)
  assert.equal(vista.raf.size, 1)
  assert.equal(vista.documento.cantidad('visibilitychange'), 1)
  assert.equal(vista.media.cantidad('change'), 1)
  vista.desmontar()
})

test('cambiar de paisaje o desmontar impide una carga tardía y retira todos los listeners', () => {
  const vista = montar()
  const cargaVieja = vista.imagenes[0].onload
  vista.render({ id: 'lago-estrellas', imagen: '/otro-fondo.png' })
  assert.equal(vista.imagenes[0].onload, null)
  cargaVieja()
  assert.equal(vista.raf.size, 0)
  vista.imagenes[1].cargar()
  assert.equal(vista.raf.size, 1)
  const cargaActual = vista.imagenes[1].onload
  vista.desmontar()
  cargaActual()
  assert.equal(vista.raf.size, 0)
  assert.ok(vista.observadores.every(o => !o.conectado))
  assert.equal(vista.documento.cantidad('visibilitychange'), 0)
  assert.equal(vista.media.cantidad('change'), 0)
})

test('resize mantiene cover en móvil/escritorio, limita resolución y no reinicia RAF', () => {
  const vista = montar({ width: 390, height: 844 })
  vista.imagenes[0].cargar(); vista.tick(100)
  assert.deepEqual([vista.canvas.width, vista.canvas.height], [390, 844])
  vista.medir(1440, 900); vista.tick(200)
  assert.deepEqual([vista.canvas.width, vista.canvas.height], [960, 600])
  const transformacion = vista.ctx.llamadas.filter(x => x.nombre === 'setTransform').at(-1).args
  const esperado = encuadreFondo(960, 600, 1000, 563)
  assert.deepEqual(transformacion, [esperado.escala, 0, 0, esperado.escala, esperado.x, esperado.y])
  assert.equal(vista.ctx.imageSmoothingEnabled, false)
  assert.equal(vista.raf.size, 1)
  vista.desmontar()
})

test('los cuatro escenarios dibujan y el límite de 24fps omite cuadros demasiado próximos', () => {
  for (const id of ['rio-azuluna', 'lago-estrellas', 'bosque-memorias', 'biblioteca-lluvia']) {
    const vista = montar({ id })
    vista.imagenes[0].cargar(); vista.tick(100)
    assert.ok(vista.ctx.llamadas.some(x => x.nombre === 'fillRect'), id)
    const cuadros = () => vista.ctx.llamadas.filter(x => x.nombre === 'clearRect').length
    const primero = cuadros()
    vista.tick(110)
    assert.equal(cuadros(), primero)
    vista.tick(150)
    assert.equal(cuadros(), primero + 1)
    assert.equal(vista.raf.size, 1)
    vista.desmontar()
  }
})

test('un fondo estático conserva su imagen sin reservar un reloj o un observador', () => {
  const vista = montar({ id: 'pradera' })
  assert.equal(vista.imagenes.length, 0)
  assert.equal(vista.observadores.length, 0)
  assert.equal(vista.raf.size, 0)
  vista.desmontar()
})

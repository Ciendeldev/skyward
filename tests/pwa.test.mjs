import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { codigoWorker } from '../herramientas/worker-pwa.mjs'

function entorno({ sinRed = false, sinEspacio = false } = {}) {
  const handlers = {}, peticiones = [], guardados = [], borrados = []
  const app = { html: 'app pública' }, recurso = { ok:true, type:'basic', clone:()=>recurso }
  const cache = { match:async()=>undefined, put:async(key)=>{ if(sinEspacio) throw new Error('QuotaExceeded'); guardados.push(key) }, addAll:async()=>{} }
  vm.runInNewContext(codigoWorker('nueva', ['/index.html']), {
    URL, Response,
    self: { location:{origin:'https://skyward.example'}, addEventListener:(nombre,fn)=>{handlers[nombre]=fn}, clients:{claim:async()=>{}}, skipWaiting:()=>{} },
    caches:{ open:async()=>cache, match:async()=>app, keys:async()=>['skyward-shell-vieja','skyward-shell-nueva','otro-producto'], delete:async(key)=>{borrados.push(key)} },
    fetch:async(req)=>{peticiones.push(req.url); if(sinRed)throw new Error('offline');return recurso},
  })
  const pedir = (url, method='GET', mode='cors') => {
    let promesa
    handlers.fetch({request:{url,method,mode},respondWith:p=>{promesa=p}})
    return promesa
  }
  return { handlers, pedir, peticiones, guardados, borrados, app, recurso }
}
test('PWA nunca intercepta Auth, API, ni escrituras', () => {
  const e=entorno()
  assert.equal(e.pedir('https://proyecto.supabase.co/auth/v1/token'), undefined)
  assert.equal(e.pedir('https://skyward.example/api/datos'), undefined)
  assert.equal(e.pedir('https://skyward.example/assets/app.js', 'POST'), undefined)
  assert.equal(e.peticiones.length,0)
})
test('PWA sin conexión entrega sólo la página pública almacenada', async () => {
  const e=entorno({sinRed:true})
  assert.equal(await e.pedir('https://skyward.example/?recuperar=1','GET','navigate'),e.app)
  assert.equal(e.guardados.length,0)
})
test('PWA conserva una respuesta válida aunque no quede espacio para caché', async () => {
  const e=entorno({sinEspacio:true})
  assert.equal(await e.pedir('https://skyward.example/assets/app-hash.js'),e.recurso)
})
test('PWA actualiza su propia caché sin borrar las de otros productos', async () => {
  const e=entorno()
  let tarea
  e.handlers.activate({waitUntil:p=>{tarea=p}})
  await tarea
  assert.deepEqual(e.borrados,['skyward-shell-vieja'])
})

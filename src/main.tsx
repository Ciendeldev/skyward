import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Propuestas } from './propuestas/Propuestas'
import { AmbienteDemo } from './propuestas/AmbienteDemo'
import { PropuestasAcceso } from './propuestas/acceso/PropuestasAcceso'
import { Autenticacion } from './nube/Autenticacion'
import { clienteNube } from './nube/cliente'
import { preparar } from './datos/db'
import { opcionesPreview } from './preview/entorno'
import { prepararDemo } from './preview/datosDemo'
import { AvisoDemo, VistaPrevia } from './preview/VistaPrevia'
import '@fontsource/noto-sans/latin-400.css'
import '@fontsource/noto-sans/latin-600.css'
import '@fontsource/noto-sans-jp/400.css'
import '@fontsource/noto-sans-jp/600.css'
import '@fontsource/pixelify-sans/latin-600.css'
import '@fontsource/pixelify-sans/latin-700.css'
import '@fontsource/dotgothic16/400.css'
import './estilos.css'
import './ui/diario.css'
import './ui/numeros.css'

const vista = opcionesPreview()

const raiz = createRoot(document.getElementById('root')!)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => { /* La app sigue disponible sin caché offline. */ }) })
}
function mostrarApp() {
  raiz.render(
      <StrictMode>
        <AmbienteDemo />
        {vista.demo && !vista.marco && <AvisoDemo />}
        <App />
      </StrictMode>,
  )
}
if (new URLSearchParams(window.location.search).get('vista') === 'acceso') {
  raiz.render(<StrictMode><PropuestasAcceso /></StrictMode>)
} else if (new URLSearchParams(window.location.search).get('vista') === 'propuestas') {
  raiz.render(<StrictMode><Propuestas /></StrictMode>)
} else if (vista.panel) {
  raiz.render(<StrictMode><VistaPrevia /></StrictMode>)
} else if (vista.demo) {
  prepararDemo().then(mostrarApp).catch((error: unknown) => {
    raiz.render(<main className="preview-workspace"><div className="preview-loading" role="alert"><h1>No se pudo preparar el ejemplo</h1><p>{error instanceof Error ? error.message : 'Volvé a abrir la vista de prueba.'}</p><a className="preview-open" href="/?vista=preview">Volver a la vista de prueba</a></div></main>)
  })
} else if (clienteNube || import.meta.env.PROD) {
  raiz.render(<Autenticacion />)
} else preparar().catch((e) => console.error('No se pudo abrir la base local:', e)).finally(mostrarApp)

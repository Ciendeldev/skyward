// Consola de la app de pruebas: recorre rutas sin cambiar registros financieros.
(async () => {
  const resultados = []
  for (const ruta of ['aussicht', 'chronik', 'beutel', 'zauberbuch', 'vorrat', 'schatzkammer', 'rituale', 'segen', 'gefaehrten', 'versprechen', 'zirkel']) {
    location.hash = ruta
    await new Promise((resolver) => setTimeout(resolver, 180))
    const titulo = document.querySelector('main h1')?.textContent
    const ancho = document.documentElement.scrollWidth
    const fuera = [...document.querySelectorAll('main *')].filter((e) => {
      const caja = e.getBoundingClientRect()
      return caja.width > 0 && caja.right > innerWidth + 1 && getComputedStyle(e).position !== 'absolute'
    }).map((e) => e.className).slice(0, 5)
    resultados.push({ ruta, titulo, ancho, viewport: innerWidth, fuera })
    if (!titulo || document.querySelector('vite-error-overlay')) throw new Error(`No carga ${ruta}`)
  }
  return resultados
})()

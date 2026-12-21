// Ejecutar en la consola del navegador de PRUEBAS, con Ajustes abierto.
// Sólo cambia idioma y tema mediante los controles de la interfaz.
(async () => {
  const esperar = async (condicion) => {
    const limite = Date.now() + 5000
    while (!condicion()) {
      if (Date.now() > limite) throw new Error('La interfaz no aplicó la preferencia')
      await new Promise((resolver) => setTimeout(resolver, 20))
    }
  }
  const resultado = []
  const selector = document.querySelector('.barra-preferencias select')
  if (!selector || !document.querySelector('.temas')) throw new Error('Abrí Ajustes primero')
  for (const idioma of ['es', 'pt', 'en', 'ja']) {
    selector.value = idioma
    selector.dispatchEvent(new Event('change', { bubbles: true }))
    await esperar(() => document.documentElement.lang === idioma)
    for (const [indice, tema] of ['claro', 'auto', 'oscuro'].entries()) {
      document.querySelectorAll('.tema-opcion')[indice].click()
      await esperar(() => document.documentElement.dataset.preferenciaTema === tema)
      await document.fonts.ready
      const efectivo = tema === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro' : tema
      const fila = {
        idioma, tema, efectivo: document.documentElement.dataset.tema,
        ancho: document.documentElement.scrollWidth, viewport: innerWidth,
        titulo: document.querySelector('h1').textContent,
        controles: document.querySelectorAll('.tema-opcion[aria-pressed="true"]').length,
      }
      if (fila.efectivo !== efectivo || fila.ancho > fila.viewport || fila.controles !== 1) throw new Error(JSON.stringify(fila))
      resultado.push(fila)
    }
  }
  return resultado
})()

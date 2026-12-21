/** Vite conserva la ruta del PNG en desarrollo. El hash de contenido cambia la
 * URL también en pestañas abiertas, sin recarga ni marcas de tiempo aleatorias.
 */
export function versionarHoja(url: string | undefined, huella: string | undefined): string | undefined {
  if (!url || !huella || !/^[a-f\d]{64}$/i.test(huella) || /^(data|blob):/i.test(url)) return url
  const indiceFragmento = url.indexOf('#')
  const fragmento = indiceFragmento >= 0 ? url.slice(indiceFragmento) : ''
  const recurso = indiceFragmento >= 0 ? url.slice(0, indiceFragmento) : url
  const indiceConsulta = recurso.indexOf('?')
  const ruta = indiceConsulta >= 0 ? recurso.slice(0, indiceConsulta) : recurso
  const consulta = indiceConsulta >= 0 ? recurso.slice(indiceConsulta + 1) : ''
  const parametros = consulta.split('&').filter((parte) => parte && !/^v(?:=|$)/.test(parte))
  parametros.push(`v=${huella.toLowerCase()}`)
  return `${ruta}?${parametros.join('&')}${fragmento}`
}

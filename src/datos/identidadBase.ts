export function identificarProyecto(projectURL: string): string {
  const url = new URL(projectURL)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('Proyecto inválido.')
  return encodeURIComponent(url.origin + url.pathname.replace(/\/+$/, ''))
}

export function nombreBaseUsuario(usuarioId: string, projectURL: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(usuarioId)) throw new Error('Identificador de cuenta inválido.')
  return `skyward-usuario-${identificarProyecto(projectURL)}-${usuarioId.toLowerCase()}`
}

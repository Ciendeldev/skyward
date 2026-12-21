/** Ningún parámetro libre se usa como nombre de base: sólo esta demo está habilitada. */
export const BASE_PREVIEW = 'skyward-preview-v1'

export function opcionesPreview(busqueda = typeof window === 'undefined' ? '' : window.location.search) {
  const params = new URLSearchParams(busqueda)
  const panel = params.get('vista') === 'preview'
  const demo = panel || params.get('demo') === BASE_PREVIEW
  return { panel, demo, marco: demo && params.get('marco') === '1' }
}

export function nombreBase(busqueda?: string): string {
  return opcionesPreview(busqueda).demo ? BASE_PREVIEW : 'skyward'
}

/** Achica una foto del comprobante antes de guardarla: una foto de celular pesa
 *  varios MB y para leer un ticket alcanza con 1400 px de lado. */
export async function comprimirImagen(archivo: File, lado = 1400, calidad = 0.8): Promise<Blob> {
  if (!archivo.type.startsWith('image/')) return archivo
  const url = URL.createObjectURL(archivo)
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => mal(new Error('No se pudo leer la imagen.'))
      i.src = url
    })
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * escala)
    canvas.height = Math.round(img.naturalHeight * escala)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', calidad))
    return blob && blob.size < archivo.size ? blob : archivo
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** SHA-256 en hexadecimal, para guardar el PIN sin guardarlo en claro. */
export async function hashPin(pin: string): Promise<string> {
  const datos = new TextEncoder().encode('skyward:' + pin)
  const h = await crypto.subtle.digest('SHA-256', datos)
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

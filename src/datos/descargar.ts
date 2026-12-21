/** Guardar un archivo funciona distinto según dónde corra la app.
 *
 *  En el navegador normal alcanza con un <a download>. Dentro del visor de
 *  Artifacts de claude.ai eso no hace nada: hay que ofrecer el archivo por la
 *  capability `downloads`, que le muestra al usuario una confirmación.
 *  Esta función prueba primero lo segundo y cae a lo primero. */

interface DownloadsNS {
  save(req: { filename: string; data: string | Blob }): Promise<{ status: string }>
}
interface ClaudeNS {
  use(nombre: string): Promise<DownloadsNS | null>
}

export type ResultadoGuardado = 'guardado' | 'cancelado' | 'error'

export async function guardarArchivo(
  nombre: string,
  contenido: string | Blob,
  tipo = 'application/json',
): Promise<ResultadoGuardado> {
  const claude = (window as unknown as { claude?: ClaudeNS }).claude

  if (claude?.use) {
    try {
      const downloads = await claude.use('downloads')
      if (downloads) {
        await downloads.save({ filename: nombre, data: contenido })
        return 'guardado'
      }
    } catch (e) {
      const codigo = (e as { code?: string })?.code
      if (codigo === 'declined') return 'cancelado'
      // Cualquier otra falla: seguimos con el método de siempre.
    }
  }

  try {
    const url = URL.createObjectURL(contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return 'guardado'
  } catch {
    return 'error'
  }
}

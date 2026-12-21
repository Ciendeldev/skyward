/** Hora local del dispositivo. No depende del tema claro/oscuro del sistema. */
export function fondoPorHora(hora: number): string {
  if (hora >= 6 && hora < 12) return 'rio-azuluna'
  if (hora >= 12 && hora < 17) return 'bosque-memorias'
  if (hora >= 17 && hora < 20) return 'biblioteca-lluvia'
  return 'lago-estrellas'
}

/** Correspondencia exacta entre la imagen cover y las capas del lienzo. */
export function encuadreFondo(ancho: number, alto: number, imagenAncho: number, imagenAlto: number) {
  const escala = Math.max(ancho / imagenAncho, alto / imagenAlto)
  return { escala, x: (ancho - imagenAncho * escala) / 2, y: (alto - imagenAlto * escala) / 2 }
}

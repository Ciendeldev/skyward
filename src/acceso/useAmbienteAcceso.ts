import { useEffect, useState } from 'react'
import { ambienteSegunHora, milisegundosHastaCambio, type AmbienteAcceso } from './horarioAcceso'

export function useAmbienteAcceso(eleccion: AmbienteAcceso = 'auto') {
  const [actual, setActual] = useState(() => ambienteSegunHora())
  useEffect(() => {
    if (eleccion !== 'auto') return
    let reloj: ReturnType<typeof setTimeout>
    const actualizar = () => {
      clearTimeout(reloj)
      const ahora = new Date()
      setActual(ambienteSegunHora(ahora))
      // También detecta cambios del reloj o de zona horaria sin esperar doce horas.
      reloj = setTimeout(actualizar, Math.min(60_000, milisegundosHastaCambio(ahora)))
    }
    actualizar()
    window.addEventListener('focus', actualizar)
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      clearTimeout(reloj)
      window.removeEventListener('focus', actualizar)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [eleccion])
  return eleccion === 'auto' ? actual : eleccion
}

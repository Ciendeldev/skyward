import { useEffect, useState } from 'react'
import { fechaLocal, proximaMedianoche } from './fechasCalendario'

export function useFechaActual(): string {
  const [fecha, setFecha] = useState(() => fechaLocal())
  useEffect(() => {
    let temporizador: ReturnType<typeof setTimeout>
    const actualizar = () => {
      clearTimeout(temporizador)
      const ahora = new Date()
      setFecha(fechaLocal(ahora))
      temporizador = setTimeout(actualizar, proximaMedianoche(ahora))
    }
    const alVolver = () => { if (document.visibilityState === 'visible') actualizar() }
    actualizar()
    window.addEventListener('focus', actualizar)
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      clearTimeout(temporizador)
      window.removeEventListener('focus', actualizar)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [])
  return fecha
}

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useIdioma } from '../i18n'
import { obtenerInstalacion, observarInstalacion, solicitarInstalacion } from './instalacion'
const TEXTOS = {
  es: { titulo:'Skyward en tu teléfono', instalar:'Instalar Skyward', ayuda:'En iPhone: abrí esta página en Safari → Compartir → Añadir a pantalla de inicio. En Android: menú del navegador → Instalar aplicación.', nueva:'Hay una versión nueva', actualizar:'Actualizar al terminar', offline:'La primera apertura necesita internet. Los cambios sin conexión se guardan en este dispositivo hasta poder sincronizar.' },
  pt: { titulo:'Skyward no seu celular', instalar:'Instalar Skyward', ayuda:'No iPhone: abra no Safari → Compartilhar → Adicionar à Tela de Início. No Android: menu do navegador → Instalar aplicativo.', nueva:'Há uma nova versão', actualizar:'Atualizar ao terminar', offline:'O primeiro acesso requer internet. Alterações offline ficam neste dispositivo até poderem ser sincronizadas.' },
  en: { titulo:'Skyward on your phone', instalar:'Install Skyward', ayuda:'On iPhone: open in Safari → Share → Add to Home Screen. On Android: browser menu → Install app.', nueva:'A new version is available', actualizar:'Update when finished', offline:'The first visit needs internet. Offline changes stay on this device until they can sync.' },
  ja: { titulo:'スマホにSkywardを追加', instalar:'Skywardをインストール', ayuda:'iPhone：Safariで開く → 共有 → ホーム画面に追加。Android：ブラウザのメニュー → アプリをインストール。', nueva:'新しい版があります', actualizar:'作業を終えて更新', offline:'初回はインターネットが必要です。オフラインの変更は同期できるまで端末に保存されます。' },
}

export function InstalarApp() {
  const textos = TEXTOS[useIdioma()]
  const instalar = useSyncExternalStore(observarInstalacion, obtenerInstalacion)
  const [actualizacion, setActualizacion] = useState<ServiceWorker | null>(null)
  useEffect(() => {
    let vivo = true
    const limpiar: (() => void)[] = []
    if ('serviceWorker' in navigator) void navigator.serviceWorker.getRegistration().then(registro => {
      if (!vivo || !registro) return
      if (registro.waiting) setActualizacion(registro.waiting)
      const encontrar = () => {
        const worker = registro.installing
        const cambiar = () => { if (vivo && worker?.state === 'installed' && navigator.serviceWorker.controller) setActualizacion(worker) }
        worker?.addEventListener('statechange', cambiar)
        limpiar.push(() => worker?.removeEventListener('statechange', cambiar))
      }
      encontrar()
      registro.addEventListener('updatefound', encontrar)
      limpiar.push(() => registro.removeEventListener('updatefound', encontrar))
    }).catch(() => { /* El navegador mantiene disponible su opción de instalación. */ })
    return () => { vivo = false; limpiar.forEach(fn => fn()) }
  }, [])
  async function pedirInstalacion() {
    try { await solicitarInstalacion() } catch { /* Puede cerrarse el diálogo del navegador. */ }
  }
  function actualizar() {
    if (!actualizacion) return
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
    actualizacion.postMessage('ACTIVAR')
  }
  return <section className="card cuenta-nube"><h2>{textos.titulo}</h2>
    {instalar ? <button className="btn fuerte" onClick={() => void pedirInstalacion()}>{textos.instalar}</button> : <p>{textos.ayuda}</p>}
    <p className="lb">{textos.offline}</p>
    {actualizacion && <p>{textos.nueva} <button className="btn" onClick={actualizar}>{textos.actualizar}</button></p>}
  </section>
}

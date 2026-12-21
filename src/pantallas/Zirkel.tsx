import { SelectorLila } from '../ui/SelectorLila'
import { CuentaNube, SesionNube } from '../nube/SesionNube'
import { InstalarApp } from '../nube/InstalarApp'
import { AjustesFondo } from '../propuestas/AjustesFondo'
import { t as tr } from '../i18n'
import { useContext, useEffect, useState } from 'react'
import { cargarEjemplo, db, exportar, importarArchivoEnBase } from '../datos/db'
import { guardarArchivo } from '../datos/descargar'
import { useAjustes, useCategorias, useCuentas, useMovimientos } from '../datos/consultas'
import {
  adivinarColumnas, guardarImportacion, leerCsv, movimientosACsv, prepararImportacion, type Importable, type Mapeo,
} from '../datos/csv'
import { hashPin } from '../datos/adjuntos'
import { BASE, CATALOGO, hoy, infoMoneda, interpretarMonto, plata, zeitwert } from '../datos/moneda'
import type { Ajustes } from '../datos/tipos'
import { elegirLinea, NOMBRES, ROLES, type ClaveReaccion } from '../personajes/elenco'
import { avisar } from '../ui/avisos'
import { Charla, Modal, Retrato, type Quien } from '../ui/piezas'
import { Categorias } from './Categorias'
import { establecerIdioma, IDIOMAS, obtenerLocale, t, useIdioma, type Idioma } from '../i18n'

export function aplicarTema(tema: Ajustes['tema']) {
  const raiz = document.documentElement
  const efectivo = tema === 'claro' || tema === 'oscuro' ? tema
    : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
  raiz.dataset.tema = efectivo
  raiz.dataset.preferenciaTema = tema ?? 'auto'
  raiz.style.colorScheme = efectivo === 'oscuro' ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', efectivo === 'oscuro' ? '#131c1c' : '#f8f8f4')
}

export function Zirkel({ irA }: { irA: (p: string) => void }) {
  const sesion = useContext(SesionNube)
  const ajustes = useAjustes()
  const cuentas = useCuentas()
  const categorias = useCategorias()
  const movs = useMovimientos()
  const [sueldo, setSueldo] = useState('')
  const [horas, setHoras] = useState('')
  const [miNombre, setMiNombre] = useState('')
  const [categoriasAbiertas, setCategoriasAbiertas] = useState(false)
  const [pinAbierto, setPinAbierto] = useState(false)
  const [csv, setCsv] = useState<string[][] | null>(null)
  const idioma = useIdioma()
  const [presentacion, setPresentacion] = useState<ReturnType<typeof elegirLinea> | null>(null)
  const [vista, setVista] = useState(0)

  useEffect(() => {
    if (!ajustes) return
    setSueldo(String(ajustes.sueldoMensual))
    setHoras(String(ajustes.horasPorMes))
    setMiNombre(ajustes.miNombre ?? '')
  }, [ajustes?.sueldoMensual, ajustes?.horasPorMes, ajustes?.miNombre])

  async function guardar() {
    const s = interpretarMonto(sueldo) ?? 0
    const h = interpretarMonto(horas) || 160
    await db.ajustes.update(1, { sueldoMensual: Math.round(s), horasPorMes: h, miNombre: miNombre.trim() || undefined })
    avisar(tr("Guardado."))
  }

  async function cambiarTema(tema: Ajustes['tema']) {
    await db.ajustes.update(1, { tema })
    aplicarTema(tema)
  }

  async function bajarCopia() {
    const r = await guardarArchivo(`skyward-${hoy()}.json`, await exportar())
    avisar(r === 'guardado' ? tr("Copia guardada.") : r === 'cancelado' ? tr("Cancelaste la descarga.") : tr("No se pudo guardar el archivo."))
  }

  async function bajarCsv() {
    const r = await guardarArchivo(`skyward-${hoy()}.csv`, movimientosACsv(movs, cuentas, categorias), 'text/csv;charset=utf-8')
    avisar(r === 'guardado' ? tr("CSV guardado. Se abre con Excel o Google Sheets.") : r === 'cancelado' ? tr("Cancelaste la descarga.") : tr("No se pudo guardar."))
  }

  async function subirCopia(archivo: File) {
    const baseOperacion = db
    if (!confirm(sesion
      ? tr('Restaurar reemplaza los datos de tu cuenta con esta copia y sincroniza el cambio con tus otros dispositivos. ¿Seguir?')
      : tr("Restaurar reemplaza TODO lo que hay ahora por lo que tiene la copia. ¿Seguir?"))) return
    try {
      const n = await importarArchivoEnBase(archivo, baseOperacion)
      avisar(tr("Listo: {p0} movimientos restaurados.", { p0: n }))
    } catch (e) {
      avisar(e instanceof Error ? e.message : tr("No se pudo leer el archivo."))
    }
  }

  async function subirCsv(archivo: File) {
    const filas = leerCsv(await archivo.text())
    if (filas.length < 2) { avisar(tr("El archivo no tiene filas.")); return }
    setCsv(filas)
  }

  const porHora = ajustes && ajustes.horasPorMes ? Math.round(ajustes.sueldoMensual / ajustes.horasPorMes) : 0
  const elenco: Quien[] = ['frieren', 'fern', 'stark', 'himmel', 'heiter', 'eisen']
  const presentaciones: Record<Quien, ClaveReaccion> = {
    frieren: 'bienvenida', fern: 'presupuestoRevisado', stark: 'primerGasto',
    himmel: 'grupo', heiter: 'pactos', eisen: 'promesas',
  }

  return (
    <>
      <div className="hoja-cab">
        <h1>{t('Ajustes')}</h1>
      </div>
      <CuentaNube />
      {import.meta.env.PROD && <InstalarApp />}

      <section className="card preferencias" aria-labelledby="preferencias-titulo">
        <div className="preferencias-cab">
          <div><h2 id="preferencias-titulo">{t('Un diario a tu manera')}</h2><p className="lb">{t('Elegí cómo se ve, cómo se lee y quién te acompaña.')}</p></div>
          <Retrato quien="frieren" cara="happy" tam={60} />
        </div>
        <div className="preferencias-grid">
          <div className="campo">
            <span className="lb" id="tema-etiqueta">{t('Apariencia')}</span>
            <div className="temas" role="group" aria-labelledby="tema-etiqueta">
              {(['claro', 'auto', 'oscuro'] as const).map((tema) => <button key={tema}
                className={`tema-opcion ${(ajustes?.tema ?? 'auto') === tema ? 'on' : ''}`}
                aria-pressed={(ajustes?.tema ?? 'auto') === tema} onClick={() => cambiarTema(tema)}>
                <span className={`tema-muestra tema-${tema}`} aria-hidden="true" />
                {t(tema === 'auto' ? 'Sistema' : tema === 'claro' ? 'Claro' : 'Oscuro')}
              </button>)}
            </div>
            <p className="lb">{t('Sistema sigue la apariencia de tu dispositivo.')}</p>
          </div>
          <label className="campo">
            <span className="lb">{t('Idioma')}</span>
            <SelectorLila value={idioma} onValueChange={async (valor) => {
              const elegido = valor as Idioma
              await db.ajustes.update(1, { idioma: elegido })
              establecerIdioma(elegido)
            }}>{IDIOMAS.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}</SelectorLila>
            <span className="lb">{t('El idioma cambia los textos y formatos. Tu moneda principal sigue siendo el guaraní.')}</span>
          </label>
        </div>
        <AjustesFondo ajustes={ajustes} />
        <div className="preferencias-opciones">
          <label className="opcion-check"><input type="checkbox" checked={!ajustes?.mascotaOculta}
            onChange={(e) => db.ajustes.update(1, { mascotaOculta: !e.target.checked })} />
            <span><b>{t('Mostrar mascota flotante')}</b><small>{t('Volvé a mostrarla acá si la ocultaste manteniendo presionado. Los demás personajes tienen su propio control.')}</small></span>
          </label>
          <label className="opcion-check"><input type="checkbox" checked={ajustes?.companeros !== false}
            onChange={(e) => db.ajustes.update(1, { companeros: e.target.checked })} />
            <span><b>{t('Compañeros de viaje')}</b><small>{t('Consejos y reacciones de los personajes mientras usás la app.')}</small></span>
          </label>
          <label className="opcion-check"><input type="checkbox" checked={ajustes?.animaciones !== false}
            onChange={(e) => db.ajustes.update(1, { animaciones: e.target.checked })} />
            <span><b>{t('Animaciones de personajes')}</b><small>{t('Movimientos suaves. También respetamos la opción de movimiento reducido de tu dispositivo.')}</small></span>
          </label>
        </div>
      </section>

      <div className="grid g2">
        <div className="card">
          <h3 style={{ marginBottom: 4 }}>{tr('Valor de tu tiempo')}</h3>
          <p className="lb" style={{ marginBottom: 14 }}>{sesion
            ? tr('Tu sueldo y tus horas permiten calcular el tiempo de trabajo que representa cada gasto. Se sincronizan con tu cuenta.')
            : tr("De acá sale el cálculo de cuánto tiempo de tu vida cuesta cada gasto. No sale del dispositivo.")}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="campo">
              <span className="lb">{tr("Sueldo mensual (Gs.)")}</span>
              <input type="text" value={sueldo} onChange={(e) => setSueldo(e.target.value)} inputMode="numeric" />
            </label>
            <label className="campo">
              <span className="lb">{tr("Horas que trabajás por mes")}</span>
              <input type="text" value={horas} onChange={(e) => setHoras(e.target.value)} inputMode="numeric" />
            </label>
            <label className="campo">
              <span className="lb">{tr("Tu nombre (para los resúmenes de grupo)")}</span>
              <input type="text" value={miNombre} onChange={(e) => setMiNombre(e.target.value)} placeholder={tr("Yo")} />
            </label>
            <button className="btn fuerte ancho" onClick={guardar}>{tr("Guardar")}</button>
            {porHora > 0 && (
              <p className="lb" style={{ textAlign: 'center' }}>{tr("Tu hora vale")}{" "}<b style={{ color: 'var(--li)' }}>{plata(porHora)}</b>{tr(". Un café de Gs. 15.000 son")}{" "}{zeitwert(15000, ajustes!.sueldoMensual, ajustes!.horasPorMes)}.
              </p>
            )}
          </div>
        </div>

        <Monedas />

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>{tr("Organización")}</h3>
          <div className="rows">
            <button className="row tocable fila-boton" onClick={() => setCategoriasAbiertas(true)}>
              <span className="nm"><b>{tr("Categorías")}</b><span>{categorias.filter((c) => !c.archivada).length}{" "}{tr("activas, con subcategorías")}</span></span>
              <span className="amt">›</span>
            </button>
            <button className="row tocable fila-boton" onClick={() => irA('beutel')}>
              <span className="nm"><b>{tr("Cuentas y tarjetas")}</b><span>{cuentas.filter((c) => !c.archivada).length}{" "}{tr("en uso")}</span></span>
              <span className="amt">›</span>
            </button>
            <button className="row tocable fila-boton" onClick={() => irA('rituale')}>
              <span className="nm"><b>{tr("Pagos que se repiten")}</b><span>{tr("sueldo, alquiler, suscripciones")}</span></span>
              <span className="amt">›</span>
            </button>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>{tr("Privacidad")}</h3>
          <div className="campo">
            <span className="lb">{tr("Sello (PIN)")}</span>
            <p className="lb">
              {ajustes?.pinHash
                ? tr("Activado: la app pide el PIN al abrirse.")
                : tr("Pedí un PIN al abrir la app, para que nadie mire tus números si agarra tu celular.")}
            </p>
            <div className="botones">
              <button className="btn" onClick={() => setPinAbierto(true)}>{ajustes?.pinHash ? tr("Cambiar PIN") : tr("Poner PIN")}</button>
              {ajustes?.pinHash && (
                <button className="btn peligro" onClick={async () => {
                  await db.ajustes.update(1, { pinHash: undefined })
                  avisar(tr("Sello quitado."))
                }}>{tr("Quitar")}</button>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 4 }}>{tr("Tus datos")}</h3>
          <p className="lb" style={{ marginBottom: 14 }}>{sesion
            ? tr('Tus datos se guardan en este dispositivo y se sincronizan con tu cuenta. Podés descargar tu propia copia de seguridad.')
            : tr("Todo vive en este dispositivo y en ningún otro lado. La copia de seguridad es tuya.")}{movs.length > 0 && tr(" Hay {p0} movimientos guardados.", { p0: movs.length })}
          </p>
          <div className="botones">
            <button className="btn" onClick={bajarCopia}>{tr("Bajar copia")}</button>
            <label className="btn" style={{ cursor: 'pointer' }}>{tr("Restaurar copia")}<input type="file" accept="application/json,.json" style={{ display: 'none' }}
                     onChange={(e) => { const f = e.target.files?.[0]; if (f) subirCopia(f); e.target.value = '' }} />
            </label>
            <button className="btn" onClick={bajarCsv} disabled={movs.length === 0}>{tr("Exportar CSV")}</button>
            <label className="btn" style={{ cursor: 'pointer' }}>{tr("Importar CSV")}<input type="file" accept=".csv,text/csv,text/plain" style={{ display: 'none' }}
                     onChange={(e) => { const f = e.target.files?.[0]; if (f) subirCsv(f); e.target.value = '' }} />
            </label>
            {movs.length === 0 && (
              <button className="btn" onClick={async () => { await cargarEjemplo(); avisar(tr("Datos de ejemplo cargados.")) }}>{tr("Cargar ejemplo")}</button>
            )}
          </div>
          <p className="lb" style={{ marginTop: 10 }}>{tr("El CSV sirve para Excel y para traer movimientos de otra app o del extracto del banco.")}</p>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>{tr("El elenco")}</h3>
          <div className="elenco">
            {elenco.map((q) => (
              <button key={q} onClick={() => { setPresentacion(elegirLinea(presentaciones[q])); setVista((n) => n + 1) }} aria-label={t('Conocer a {nombre}', { nombre: NOMBRES[q] })} aria-pressed={presentacion?.quien === q}>
                <Retrato quien={q} cara="neutral" tam={64} />
                <b>{NOMBRES[q]}</b>
                <span className="lb">{t(ROLES[q])}</span>
              </button>
            ))}
          </div>
          {presentacion && <div style={{ marginTop: 18 }} aria-live="polite"><Charla key={vista}
            quien={presentacion.quien} cara={presentacion.cara} nombre={NOMBRES[presentacion.quien]} rol={ROLES[presentacion.quien]}>
            {presentacion.linea}
          </Charla></div>}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 12 }}>{tr("Zona peligrosa")}</h3>
          <p className="lb" style={{ marginBottom: 14 }}>{sesion
            ? tr('Esto borra todos los movimientos de tu cuenta y sincroniza el cambio con tus otros dispositivos. No se puede deshacer. Descargá una copia antes.')
            : tr("Esto borra todos los movimientos de este dispositivo. No se puede deshacer. Bajate una copia antes.")}</p>
          <button
            className="btn peligro"
            onClick={async () => {
              if (confirm(sesion
                ? tr('¿Borrar TODOS los movimientos de tu cuenta? El cambio se sincroniza con tus otros dispositivos y no se puede deshacer.')
                : tr("¿Borrar TODOS los movimientos? Esto no se puede deshacer."))) {
                await db.transaction('rw', db.movimientos, db.adjuntos, async () => {
                  await db.movimientos.clear()
                  await db.adjuntos.clear()
                })
                avisar(tr("Movimientos borrados."))
              }
            }}
          >{tr("Borrar todos los movimientos")}</button>
        </div>
      </div>

      {categoriasAbiertas && <Categorias alCerrar={() => setCategoriasAbiertas(false)} />}
      {pinAbierto && <PonerPin alCerrar={() => setPinAbierto(false)} />}
      {csv && <ImportarCsv filas={csv} alCerrar={() => setCsv(null)} />}
    </>
  )
}

function PonerPin({ alCerrar }: { alCerrar: () => void }) {
  const [pin, setPin] = useState('')
  const [otra, setOtra] = useState('')
  const valido = /^\d{4,8}$/.test(pin)

  async function guardar() {
    if (!valido || pin !== otra) return
    await db.ajustes.update(1, { pinHash: await hashPin(pin) })
    avisar(tr("Sello puesto. Si te olvidás el PIN, solo se puede entrar borrando los datos del navegador."))
    alCerrar()
  }

  return (
    <Modal titulo={tr("Poner PIN")} alCerrar={alCerrar}>
      <p className="lb">{tr("Entre 4 y 8 números. Tapa la app para quien agarre tu dispositivo; no cifra los datos guardados en el navegador.")}</p>
      <label className="campo">
        <span className="lb">{tr("PIN")}</span>
        <input type="password" inputMode="numeric" autoComplete="new-password" value={pin}
               onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} maxLength={8} autoFocus />
      </label>
      <label className="campo">
        <span className="lb">{tr("Otra vez")}</span>
        <input type="password" inputMode="numeric" autoComplete="new-password" value={otra}
               onChange={(e) => setOtra(e.target.value.replace(/\D/g, ''))} maxLength={8} />
      </label>
      {otra.length >= 4 && pin !== otra && <p className="lb neg">{tr("No coinciden.")}</p>}
      <button className="btn fuerte ancho" onClick={guardar} disabled={!valido || pin !== otra}>{tr("Guardar PIN")}</button>
    </Modal>
  )
}

const CAMPOS: [string, string][] = [
  ['fecha', 'Fecha'], ['monto', 'Monto'], ['debito', 'Débito (si va separado)'], ['credito', 'Crédito (si va separado)'],
  ['tipo', 'Tipo'], ['nota', 'Descripción'], ['categoria', 'Categoría'], ['lugar', 'Lugar'], ['etiquetas', 'Etiquetas'],
  ['metodoPago', 'Método de pago'], ['metodoPagoDetalle', 'Detalle del método de pago'],
]

function ImportarCsv({ filas, alCerrar }: { filas: string[][]; alCerrar: () => void }) {
  const cuentas = useCuentas()
  const cabecera = filas[0]
  const [mapeo, setMapeo] = useState<Mapeo>(() => adivinarColumnas(cabecera))
  const [cuentaId, setCuentaId] = useState(0)
  const [prev, setPrev] = useState<Importable | null>(null)
  const cuenta = cuentas.find((c) => c.id === cuentaId) ?? cuentas.find((c) => !c.archivada)
  const puede = mapeo.fecha !== undefined && (mapeo.monto !== undefined || mapeo.debito !== undefined || mapeo.credito !== undefined)

  useEffect(() => {
    let vigente = true
    setPrev(null)
    if (puede && cuenta) prepararImportacion(filas.slice(1), mapeo, cuenta).then((resultado) => {
      if (vigente) setPrev(resultado)
    })
    return () => { vigente = false }
  }, [filas, mapeo, cuenta, puede])

  async function importarYa() {
    if (!prev) return
    const n = await guardarImportacion(prev)
    avisar(tr("{p0} movimientos importados.", { p0: n }))
    alCerrar()
  }

  return (
    <Modal titulo={tr("Importar CSV")} alCerrar={alCerrar} ancho={560}>
      <p className="lb">
        {filas.length - 1}{" "}{tr("filas. Decime qué columna es cada cosa (ya adiviné las que pude).")}</p>
      <p className="lb formato-csv">{t('Formato del CSV: punto para miles y coma para decimales (1.234,56). Revisá los importes antes de importar.')}</p>
      <div className="grid dos">
        {CAMPOS.map(([campo, nombre]) => (
          <label className="campo" key={campo}>
            <span className="lb">{t(nombre)}</span>
            <SelectorLila value={mapeo[campo] ?? -1}
                    onValueChange={(valor) => {
                      const v = Number(valor)
                      setMapeo((m) => { const n = { ...m }; if (v < 0) delete n[campo]; else n[campo] = v; return n })
                    }}>
              <option value={-1}>—</option>
              {cabecera.map((h, i) => <option key={i} value={i}>{h || tr("Columna {p0}", { p0: i + 1 })}</option>)}
            </SelectorLila>
          </label>
        ))}
      </div>
      <label className="campo">
        <span className="lb">{tr("¿A qué cuenta van?")}</span>
        <SelectorLila value={cuenta?.id ?? ''} onValueChange={(valor) => setCuentaId(Number(valor))}>
          {cuentas.filter((c) => !c.archivada).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </SelectorLila>
      </label>
      {prev && (
        <div className="campo">
          <span className="lb">{tr("Se van a importar")}{" "}{prev.movimientos.length}{" "}{tr("movimientos")}{prev.descartadas > prev.descartadasMetodoPago ? tr("; {p0} filas sin fecha o monto quedan afuera", { p0: prev.descartadas - prev.descartadasMetodoPago }) : ''}
            {prev.categoriasNuevas.length ? tr("; se crean {p0} categorías nuevas", { p0: prev.categoriasNuevas.length }) : ''}.
          </span>
          {prev.descartadasMetodoPago > 0 && <div role="status">
            <p className="lb neg">{t('{cantidad} filas quedan afuera por un método de pago inválido o datos de pago incompatibles.', { cantidad: prev.descartadasMetodoPago })}</p>
            <p className="lb">{t('En CSV, usá efectivo, qr, credito, debito, giro u otro sólo en gastos. «otro» requiere un detalle de 1 a 80 caracteres; los demás no llevan detalle.')}</p>
          </div>}
          <div className="rows">
            {prev.movimientos.slice(0, 5).map((m, i) => (
              <div className="row" key={i}>
                <span className="nm"><b>{m.nota || m.lugar || tr("(sin descripción)")}</b><span>{m.fecha}</span></span>
                <span className={`amt ${m.tipo === 'ingreso' ? 'pos' : 'neg'}`}>
                  {m.tipo === 'ingreso' ? '+' : '−'}{plata(m.monto, m.moneda).replace('Gs. ', '')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <button className="btn fuerte ancho" onClick={importarYa} disabled={!prev || prev.movimientos.length === 0}>{tr("Importar")}</button>
    </Modal>
  )
}

/** Qué monedas usás y cuántos guaraníes vale cada una. */
function Monedas() {
  const ajustes = useAjustes()
  const activas = (ajustes?.monedas ?? ['USD']).filter((m) => m !== BASE)
  const cotizaciones = ajustes?.cotizaciones ?? { USD: ajustes?.cotizacionUSD ?? 7600 }
  const [textos, setTextos] = useState<Record<string, string>>({})
  const [agregar, setAgregar] = useState('')
  const disponibles = CATALOGO.filter((m) => m.codigo !== BASE && !activas.includes(m.codigo))

  async function guardarTasa(codigo: string) {
    const v = interpretarMonto(textos[codigo] ?? '')
    if (!v) return
    await db.ajustes.update(1, { cotizaciones: { ...cotizaciones, [codigo]: v } })
    setTextos((t) => { const n = { ...t }; delete n[codigo]; return n })
    avisar(tr("{p0}: Gs. {p1}.", { p0: infoMoneda(codigo).nombre, p1: v.toLocaleString(obtenerLocale()) }))
  }

  async function activar() {
    if (!agregar) return
    const v = interpretarMonto(textos[agregar] ?? '')
    if (!v) { avisar(tr("Escribí cuántos guaraníes vale para poder activarla.")); return }
    await db.ajustes.update(1, { monedas: [...activas, agregar], cotizaciones: { ...cotizaciones, [agregar]: v } })
    avisar(tr("{p0} activado.", { p0: infoMoneda(agregar).nombre }))
    setAgregar('')
  }

  async function quitar(codigo: string) {
    const usada = await db.cuentas.filter((c) => c.moneda === codigo).count()
      + await db.movimientos.filter((m) => m.moneda === codigo).count()
    if (usada) { avisar(tr("Hay cuentas o movimientos en {p0}. Archivá esas cuentas antes de quitarla.", { p0: codigo })); return }
    await db.ajustes.update(1, {
      monedas: activas.filter((m) => m !== codigo),
      monedaSecundaria: ajustes?.monedaSecundaria === codigo ? '' : ajustes?.monedaSecundaria,
    })
  }

  return (
    <div className="card">
      <h3 style={{ marginBottom: 4 }}>{tr("Monedas")}</h3>
      <p className="lb" style={{ marginBottom: 12 }}>{tr("Todo se suma en guaraníes. Escribí cuántos guaraníes te dan por cada moneda (lo que pagan las casas de cambio). Los movimientos viejos guardan la cotización de su día.")}</p>
      <div className="rows">
        <div className="row">
          <span className="ico porcentaje">{tr("Gs.")}</span>
          <span className="nm"><b>{tr("Guaraní")}</b><span>{tr("la moneda principal")}</span></span>
        </div>
        {activas.map((m) => (
          <div className="row" key={m}>
            <span className="ico porcentaje">{infoMoneda(m).simbolo}</span>
            <span className="nm"><b>{infoMoneda(m).nombre}</b><span>1 {m}{" "}{tr("= Gs.")}{" "}{(cotizaciones[m] ?? 0).toLocaleString(obtenerLocale())}</span></span>
            <input type="text" className="valor-parte" inputMode="decimal" placeholder={String(cotizaciones[m] ?? '')}
                   value={textos[m] ?? ''} onChange={(e) => setTextos({ ...textos, [m]: e.target.value })}
                   onKeyDown={(e) => { if (e.key === 'Enter') guardarTasa(m) }} aria-label={tr("Cotización de {p0}", { p0: m })} />
            {textos[m] ? <button className="btn chico" onClick={() => guardarTasa(m)}>{tr("Ok")}</button>
              : <button className="quitar" onClick={() => quitar(m)} aria-label={tr("Quitar {p0}", { p0: m })}>×</button>}
          </div>
        ))}
      </div>
      <div className="filtros-fila" style={{ marginTop: 12 }}>
        <SelectorLila value={agregar} onValueChange={(valor) => setAgregar(valor)} aria-label={tr("Moneda para agregar")}>
          <option value="">{tr("Agregar otra moneda…")}</option>
          {disponibles.map((m) => <option key={m.codigo} value={m.codigo}>{infoMoneda(m.codigo).nombre} ({m.simbolo})</option>)}
        </SelectorLila>
        {agregar && (
          <>
            <input type="text" className="valor-parte" inputMode="decimal" placeholder={tr("Gs. por 1")}
                   value={textos[agregar] ?? ''} onChange={(e) => setTextos({ ...textos, [agregar]: e.target.value })} />
            <button className="btn chico fuerte" onClick={activar}>{tr("Activar")}</button>
          </>
        )}
      </div>
      <label className="campo" style={{ marginTop: 14 }}>
        <span className="lb">{tr("Mostrar el saldo también en")}</span>
        <SelectorLila value={ajustes?.monedaSecundaria ?? ''} onValueChange={(valor) => db.ajustes.update(1, { monedaSecundaria: valor })}>
          <option value="">{tr("Solo guaraníes")}</option>
          {activas.map((m) => <option key={m} value={m}>{infoMoneda(m).nombre}</option>)}
        </SelectorLila>
      </label>
    </div>
  )
}

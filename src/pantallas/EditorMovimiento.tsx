import { nombreCategoria } from '../ui/nombresCategorias'
import { SelectorCategoriaRapida } from '../ui/SelectorCategoriaRapida'
import { nombreMetodoPago } from '../ui/nombresMetodosPago'
import { cuentasParaMetodo, datosMetodoPago, METODOS_PAGO, sugerirMetodoPago } from '../datos/metodosPago'
import { SelectorLila } from '../ui/SelectorLila'
import { BuscarProveedor } from '../ui/BuscarProveedor'
import { t as tr } from '../i18n'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { borrarMovimientos, db, marcarRacha, restaurarMovimientos } from '../datos/db'
import {
  useAjustes, useBeneficios, useCategorias, useCuentas, useGrupos, useMovimientos, usePersonas, useSugerencias, useTasas,
} from '../datos/consultas'
import { comprimirImagen } from '../datos/adjuntos'
import { fechaReintegro, sugerencias as sugerirBeneficios } from '../datos/beneficios'
import { guardarGastoGrupo, repartir } from '../datos/grupos'
import { guardarConfirmacionRitual, siguiente } from '../datos/rituales'
import { fechaFinancieraValida, importeEnUnidades } from '../datos/validacionesFinancieras'
import {
  aGuaranies, aUnidad, BASE, convertir, deUnidad, hoy, infoMoneda, interpretarMonto, plata, sumarDias, sumarMeses, zeitwert,
} from '../datos/moneda'
import { YO, type Frecuencia, type MetodoPago, type Movimiento, type Reintegro, type TipoMovimiento } from '../datos/tipos'
import { avisar } from '../ui/avisos'
import { reaccionMovimiento } from '../personajes/elenco'
import { t } from '../i18n'
import { CampoEtiquetas, Modal } from '../ui/piezas'
import '../ui/editor-rapido.css'

type Repetir = 'no' | Frecuencia

/** Crear, editar o duplicar un movimiento. `base` precarga los campos
 *  (para duplicar o para anotar desde un recordatorio). */
export function EditorMovimiento({ movimiento, base, alCerrar }: {
  movimiento?: Movimiento
  base?: Partial<Movimiento>
  alCerrar: (guardado?: boolean) => void
}) {
  const categorias = useCategorias()
  const cuentas = useCuentas()
  const ajustes = useAjustes()
  const tasas = useTasas()
  const sugerencias = useSugerencias()
  const beneficios = useBeneficios()
  const movsTodos = useMovimientos()
  const grupos = useGrupos()
  const personas = usePersonas()
  const inicial = movimiento ?? base ?? {}
  const editando = !!movimiento?.id
  const guardandoRef = useRef(false)
  const [guardando, setGuardando] = useState(false)
  const editorRef = useRef<HTMLDivElement>(null)

  // El teclado puede reducir sólo visualViewport en Safari/Chrome móvil. Mantiene
  // el pie dentro de esa ventana sin mover la página ni los demás diálogos.
  useEffect(() => {
    const velo = editorRef.current?.closest<HTMLElement>('.velo')
    if (!velo) return
    const ventana = window.visualViewport
    const altoAnterior = velo.style.getPropertyValue('--editor-alto')
    const topAnterior = velo.style.getPropertyValue('--editor-top')
    const ajustar = () => {
      velo.style.setProperty('--editor-alto', `${ventana?.height ?? window.innerHeight}px`)
      velo.style.setProperty('--editor-top', `${ventana?.offsetTop ?? 0}px`)
    }
    ajustar()
    ventana?.addEventListener('resize', ajustar)
    ventana?.addEventListener('scroll', ajustar)
    window.addEventListener('resize', ajustar)
    return () => {
      ventana?.removeEventListener('resize', ajustar)
      ventana?.removeEventListener('scroll', ajustar)
      window.removeEventListener('resize', ajustar)
      if (altoAnterior) velo.style.setProperty('--editor-alto', altoAnterior); else velo.style.removeProperty('--editor-alto')
      if (topAnterior) velo.style.setProperty('--editor-top', topAnterior); else velo.style.removeProperty('--editor-top')
    }
  }, [])

  const [tipo, setTipo] = useState<TipoMovimiento>(inicial.tipo ?? 'gasto')
  const [texto, setTexto] = useState(inicial.monto && inicial.moneda ? deUnidad(inicial.monto, inicial.moneda) : '')
  const [categoriaId, setCategoriaId] = useState<number | null>(inicial.categoriaId || null)
  const [cuentaId, setCuentaId] = useState<number | null>(inicial.cuentaId ?? null)
  const [metodoPago, setMetodoPago] = useState<MetodoPago | ''>(inicial.metodoPago ?? '')
  const [detallePago, setDetallePago] = useState(inicial.metodoPagoDetalle ?? '')
  const [destinoId, setDestinoId] = useState<number | null>(inicial.cuentaDestinoId ?? null)
  const [textoDestino, setTextoDestino] = useState('')
  const [fecha, setFecha] = useState(inicial.fecha ?? hoy())
  const [nota, setNota] = useState(inicial.nota ?? '')
  const [lugar, setLugar] = useState(inicial.lugar ?? '')
  const [etiquetas, setEtiquetas] = useState<string[]>(inicial.etiquetas ?? [])
  const [repetir, setRepetir] = useState<Repetir>('no')
  const [suscripcion, setSuscripcion] = useState(false)
  const [cuotas, setCuotas] = useState(1)
  const [valorCuota, setValorCuota] = useState('')
  // beneficios: lo que te descontaron y lo que te van a devolver
  const [textoDescuento, setTextoDescuento] = useState(inicial.descuento && inicial.moneda ? deUnidad(inicial.descuento, inicial.moneda) : '')
  const [textoReintegro, setTextoReintegro] = useState(inicial.reintegro && inicial.moneda ? deUnidad(inicial.reintegro.monto, inicial.moneda) : '')
  const [esperado, setEsperado] = useState(inicial.reintegro?.esperado ?? sumarDias(hoy(), 30))
  const [beneficioId, setBeneficioId] = useState<number | undefined>(inicial.beneficioId)
  // gasto compartido: con qué grupo y entre quiénes
  const [grupoId, setGrupoId] = useState(0)
  const [entre, setEntre] = useState<number[]>([])
  const [mas, setMas] = useState(editando && !!(inicial.lugar || inicial.etiquetas?.length || inicial.tieneAdjunto || inicial.descuento || inicial.reintegro))

  // comprobante: el que ya estaba guardado y el que se elige ahora
  const guardado = useLiveQuery(
    () => (movimiento?.id ? db.adjuntos.where('movimientoId').equals(movimiento.id).first() : undefined),
    [movimiento?.id],
  )
  const [archivo, setArchivo] = useState<Blob | null>(null)
  const [quitarAdjunto, setQuitarAdjunto] = useState(false)
  const adjunto = archivo ?? (quitarAdjunto ? null : guardado?.datos ?? null)
  const vistaAdjunto = useMemo(() => (adjunto ? URL.createObjectURL(adjunto) : ''), [adjunto])
  useEffect(() => () => { if (vistaAdjunto) URL.revokeObjectURL(vistaAdjunto) }, [vistaAdjunto])

  const activas = cuentas.filter((c) => !c.archivada || c.id === cuentaId || c.id === destinoId)
  const cuentaInicial = activas.find((c) => c.id === cuentaId) ?? activas[0]
  const metodoActual = metodoPago || (editando ? '' : sugerirMetodoPago(cuentaInicial))
  const conservarCuentaId = cuentaId === inicial.cuentaId && metodoPago === (inicial.metodoPago ?? '') ? inicial.cuentaId : undefined
  const cuentasDePago = tipo === 'gasto' ? cuentasParaMetodo(activas, metodoActual, conservarCuentaId) : activas
  const cuenta = cuentasDePago.find((c) => c.id === cuentaId) ?? cuentasDePago[0]
  const destino = activas.find((c) => c.id === destinoId && c.id !== cuenta?.id)
    ?? (tipo === 'transferencia' ? activas.find((c) => c.id !== cuenta?.id) : undefined)
  const moneda = cuenta?.moneda ?? BASE
  // al editar se respeta la cotización del día del movimiento, salvo que cambie la moneda
  const cotizacion = movimiento && movimiento.moneda === moneda ? movimiento.cotizacion : tasas[moneda] ?? 1
  const monto = interpretarMonto(texto)
  const montoUnidad = monto !== null && cuenta ? aUnidad(monto, moneda) : 0

  // Al editar o precargar un pago, se conserva lo que debe llegar a la otra cuenta.
  const montoDestinoInicial = inicial.montoDestino
  const monedaDestinoInicial = cuentas.find(c => c.id === inicial.cuentaDestinoId)?.moneda
  useEffect(() => {
    if (montoDestinoInicial !== undefined && monedaDestinoInicial) setTextoDestino(deUnidad(montoDestinoInicial, monedaDestinoInicial))
  }, [montoDestinoInicial, monedaDestinoInicial])

  const entreMonedas = tipo === 'transferencia' && cuenta && destino && cuenta.moneda !== destino.moneda
  const llegaCalculado = entreMonedas ? convertir(montoUnidad, cuenta!.moneda, destino!.moneda, tasas) : montoUnidad
  const llegaEscrito = interpretarMonto(textoDestino)
  const llega = entreMonedas && llegaEscrito !== null && destino ? aUnidad(llegaEscrito, destino.moneda) : llegaCalculado

  const elegida = categorias.find((c) => c.id === categoriaId)

  // cuotas: si cada cuota vale más que el total dividido, la diferencia es interés
  const cuotaEscrita = interpretarMonto(valorCuota)
  const cuotaConInteres = cuotas > 1 && cuotaEscrita ? aUnidad(cuotaEscrita, moneda) : 0
  const totalCuotas = cuotaConInteres ? cuotaConInteres * cuotas : montoUnidad
  const intereses = cuotaConInteres ? totalCuotas - montoUnidad : 0

  // gasto compartido
  const grupo = grupos.find((g) => g.id === grupoId)
  useEffect(() => { if (grupo) setEntre(grupo.miembros) }, [grupo?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const nombreDe = (id: number) => (id === YO ? tr('Vos') : personas.find((p) => p.id === id)?.nombre ?? '?')
  const montoGrupo = grupo ? convertir(montoUnidad, moneda, grupo.moneda, tasas) : 0
  const partes = grupo && entre.length ? repartir(montoGrupo, 'iguales', entre.map((personaId) => ({ personaId, valor: 1 }))) : []
  const miParteGrupo = partes.find((p) => p.personaId === YO)?.monto ?? 0

  const descuento = aUnidad(interpretarMonto(textoDescuento) ?? 0, moneda)
  const reintegroMonto = aUnidad(interpretarMonto(textoReintegro) ?? 0, moneda)

  // beneficios de tarjeta que valen para esta compra
  const posibles = tipo === 'gasto' && montoUnidad > 0 && cuenta
    ? sugerirBeneficios(beneficios, {
      fecha, cuentaId: cuenta.id, categoriaId, lugar, monto: montoUnidad, moneda, id: movimiento?.id,
    }, movsTodos, categorias, tasas)
    : []
  const aplicado = beneficioId !== undefined && (descuento > 0 || reintegroMonto > 0)

  const enGuaranies = cuenta ? aGuaranies(montoUnidad, moneda, cotizacion) : 0
  const costoPropio = grupo ? aGuaranies(convertir(miParteGrupo, grupo.moneda, moneda, tasas), moneda, cotizacion) : enGuaranies
  const horas = ajustes && enGuaranies > 0 && tipo === 'gasto'
    ? zeitwert(cuotas > 1 ? (cuotaConInteres ? aGuaranies(cuotaConInteres, moneda, cotizacion) : enGuaranies / cuotas) : costoPropio,
      ajustes.sueldoMensual, ajustes.horasPorMes)
    : ''

  const listo = montoUnidad > 0 && !!cuenta && (
    tipo === 'transferencia' ? !!destino && llega > 0 : categoriaId !== null
  ) && (!grupo || entre.length > 0)
    && Number.isSafeInteger(montoUnidad) && fechaFinancieraValida(fecha)
    && (tipo !== 'transferencia' || Number.isSafeInteger(llega))
    && (tipo !== 'gasto' || ((!textoDescuento.trim() || importeEnUnidades(textoDescuento, moneda, true) !== null)
      && (!textoReintegro.trim() || importeEnUnidades(textoReintegro, moneda, true) !== null)
      && (reintegroMonto <= 0 || fechaFinancieraValida(esperado))))
    && (cuotas <= 1 || (Number.isSafeInteger(totalCuotas) && Math.floor(totalCuotas / cuotas) > 0
      && (!valorCuota.trim() || importeEnUnidades(valorCuota, moneda) !== null)))
    && (tipo !== 'gasto' || metodoActual !== 'otro' || (detallePago.trim().length > 0 && detallePago.trim().length <= 80))

  function cambiarTipo(t: TipoMovimiento) {
    setTipo(t)
    setCategoriaId(null)
    if (t !== 'gasto') { setCuotas(1); setGrupoId(0) }
  }

  function aplicarBeneficio(i: number) {
    const s = posibles[i]
    if (!s || !cuenta) return
    setBeneficioId(s.beneficio.id)
    if (s.beneficio.tipo === 'descuento') {
      // el monto escrito era el precio de lista: queda lo que se pagó
      setTexto(deUnidad(montoUnidad - s.monto, moneda))
      setTextoDescuento(deUnidad(s.monto, moneda))
    } else {
      setTextoReintegro(deUnidad(s.monto, moneda))
      setEsperado(fechaReintegro(s.beneficio, fecha))
    }
    setMas(true)
  }

  async function guardar() {
    if (!listo || !cuenta || guardandoRef.current) return
    guardandoRef.current = true
    setGuardando(true)
    try {
    const reintegro: Reintegro | undefined = tipo === 'gasto' && reintegroMonto > 0
      ? {
        monto: reintegroMonto,
        estado: movimiento?.reintegro?.estado ?? 'pendiente',
        esperado,
        fechaRecibido: movimiento?.reintegro?.fechaRecibido,
        cuentaId: movimiento?.reintegro?.cuentaId ?? cuenta.id!,
      }
      : undefined
    const comun: Movimiento = {
      tipo,
      monto: montoUnidad,
      moneda,
      cotizacion,
      cuentaId: cuenta.id!,
      categoriaId: tipo === 'transferencia' ? 0 : categoriaId!,
      cuentaDestinoId: tipo === 'transferencia' ? destino!.id : undefined,
      montoDestino: tipo === 'transferencia' ? llega : undefined,
      fecha,
      nota: nota.trim(),
      lugar: lugar.trim() || undefined,
      etiquetas,
      creado: movimiento?.creado ?? Date.now(),
      tieneAdjunto: !!adjunto,
      descuento: tipo === 'gasto' && descuento > 0 ? descuento : undefined,
      reintegro,
      beneficioId: tipo === 'gasto' && (descuento > 0 || reintegroMonto > 0) ? beneficioId : undefined,
      ...datosMetodoPago(tipo === 'gasto' ? metodoActual : '', detallePago),
    }

    await db.transaction('rw', [db.movimientos, db.rituales, db.grupos, db.gastosGrupo, db.cuentas, db.categorias, db.adjuntos, db.ajustes], async () => {
    let idPrincipal: number
    if (editando) {
      idPrincipal = movimiento!.id!
      await db.movimientos.put({
        ...comun, id: idPrincipal, ritualId: movimiento!.ritualId, grupo: movimiento!.grupo, cuota: movimiento!.cuota,
        miParte: movimiento!.miParte, gastoGrupoId: movimiento!.gastoGrupoId,
      })
    } else if (grupo) {
      // lo guarda el grupo: el movimiento sale con el total y tu parte
      const { lugar: l, etiquetas: e, tieneAdjunto, descuento: d, reintegro: r, beneficioId: b, metodoPago: mp, metodoPagoDetalle: md } = comun
      const res = await guardarGastoGrupo({
        grupoId: grupo.id!, descripcion: nota.trim() || lugar.trim() || (elegida ? nombreCategoria(elegida) : '') || 'Gasto',
        fecha, monto: montoGrupo, pagoId: YO, modo: 'iguales', partes, categoriaId: categoriaId!,
      }, { cuentaId: cuenta.id, tasas, extra: { lugar: l, etiquetas: e, tieneAdjunto, descuento: d, reintegro: r, beneficioId: b, metodoPago: mp, metodoPagoDetalle: md } })
      idPrincipal = res.movimientoId!
    } else if (cuotas > 1) {
      // el total se reparte; lo que sobra del redondeo va en la primera cuota
      const porCuota = cuotaConInteres || Math.floor(montoUnidad / cuotas)
      const primera = cuotaConInteres || porCuota + (montoUnidad - porCuota * cuotas)
      const grupoCuotas = `c${Date.now()}`
      const lista: Movimiento[] = Array.from({ length: cuotas }, (_, i) => ({
        ...comun,
        monto: i === 0 ? primera : porCuota,
        fecha: sumarMeses(fecha, i),
        grupo: grupoCuotas,
        cuota: { n: i + 1, de: cuotas },
        tieneAdjunto: i === 0 && !!adjunto,
        // Un reintegro real se cobra una sola vez; las consultas reparten su reducción entre cuotas.
        descuento: i === 0 ? comun.descuento : undefined,
        reintegro: i === 0 ? comun.reintegro : undefined,
        beneficioId: i === 0 ? comun.beneficioId : undefined,
      }))
      const ids = await db.movimientos.bulkAdd(lista, { allKeys: true })
      idPrincipal = ids[0] as number
    } else if (base?.ritualId) {
      // se confirma un ritual con aviso: queda anotado y el ritual pasa a la próxima fecha
      idPrincipal = await guardarConfirmacionRitual(base.ritualId, base.fecha ?? fecha, comun)
    } else {
      idPrincipal = await db.movimientos.add(comun)
      if (repetir !== 'no') {
        const dia = Number(fecha.slice(8, 10))
        const ritualId = await db.rituales.add({
          nombre: nota.trim() || lugar.trim() || (elegida ? nombreCategoria(elegida) : '') || 'Pago recurrente',
          tipo, monto: montoUnidad, moneda, cuentaId: cuenta.id!,
          categoriaId: comun.categoriaId, cuentaDestinoId: comun.cuentaDestinoId,
          lugar: comun.lugar, etiquetas, frecuencia: repetir, cada: 1, dia,
          metodoPago: comun.metodoPago, metodoPagoDetalle: comun.metodoPagoDetalle,
          proxima: siguiente(fecha, repetir, 1, dia),
          modo: 'auto', suscripcion, activo: true,
        })
        await db.movimientos.update(idPrincipal, { ritualId })
      }
    }

    if (archivo) {
      await db.adjuntos.where('movimientoId').equals(idPrincipal).delete()
      await db.adjuntos.add({ movimientoId: idPrincipal, datos: archivo, tipo: archivo.type })
    } else if (quitarAdjunto) {
      await db.adjuntos.where('movimientoId').equals(idPrincipal).delete()
    }
    if (!editando) await marcarRacha()
    })

    const reaccion = reaccionMovimiento({
      tipo, editando, primerGasto: !movsTodos.some((m) => m.tipo === 'gasto'), cuotas,
      compartido: !!grupo, ritual: !!base?.ritualId || repetir !== 'no',
      beneficio: descuento > 0 || reintegroMonto > 0,
      montoGs: enGuaranies, sueldoMensual: ajustes?.sueldoMensual ?? 0,
    })
    avisar(editando ? t('Cambios guardados.') : grupo ? t('Anotado y dividido en {grupo}.', { grupo: grupo.nombre })
      : cuotas > 1 ? t('Anotado en {cuotas} cuotas.', { cuotas }) : t('Anotado.'), undefined, reaccion)
    alCerrar(true)
    } catch (e) {
      avisar(e instanceof Error ? e.message : tr('Revisá los importes, las fechas y las cuentas.'))
    } finally {
      guardandoRef.current = false
      setGuardando(false)
    }
  }

  async function borrar() {
    if (!movimiento?.id) return
    let ids = [movimiento.id]
    if (movimiento.grupo) {
      const grupoCuotas = await db.movimientos.where('grupo').equals(movimiento.grupo).primaryKeys()
      if (grupoCuotas.length > 1 && confirm(tr("Es la cuota {p0} de {p1}. ¿Borrar también las demás cuotas?", { p0: movimiento.cuota?.n ?? 1, p1: movimiento.cuota?.de ?? 1 }))) {
        ids = grupoCuotas as number[]
      }
    }
    const borrado = await borrarMovimientos(ids)
    avisar(ids.length > 1 ? tr("{p0} cuotas borradas.", { p0: ids.length }) : tr("Movimiento borrado."), {
      nombre: 'Deshacer', hacer: () => { restaurarMovimientos(borrado) },
    })
    alCerrar(true)
  }

  async function elegirArchivo(f: File | undefined) {
    if (!f) return
    try {
      setArchivo(await comprimirImagen(f))
      setQuitarAdjunto(false)
    } catch (e) {
      avisar(e instanceof Error ? e.message : tr("No se pudo leer el archivo."))
    }
  }

  const color = tipo === 'gasto' ? 'var(--rose)' : tipo === 'ingreso' ? 'var(--mint)' : 'var(--li)'
  const nombreMoneda = infoMoneda(moneda).nombre.toLowerCase()
  const gruposActivos = grupos.filter((g) => !g.archivado)

  return (
    <Modal titulo={editando ? tr("Editar movimiento") : tr("Nuevo movimiento")} alCerrar={() => alCerrar(false)}>
      <div className="editor-rapido" ref={editorRef}>
      <div className="editor-rapido-campos">
      <div className="botones segmentos">
        {(['gasto', 'ingreso', 'transferencia'] as const).map((t) => (
          <button type="button" key={t} className={`btn ${t} ${tipo === t ? 'on' : ''}`} aria-pressed={tipo === t} onClick={() => cambiarTipo(t)}>
            {t === 'gasto' ? tr("Gasto") : t === 'ingreso' ? tr("Ingreso") : tr("Transferencia")}
          </button>
        ))}
      </div>

      <div className="campo">
        <input
          type="text"
          className="monto-grande"
          style={{ color }}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="0"
          inputMode="decimal"
          autoFocus={!editando}
          aria-label={tr("Monto")}
        />
        <p className="lb" style={{ textAlign: 'center', minHeight: '1.4em' }}>
          {monto === null && texto
            ? tr("No entiendo ese monto")
            : montoUnidad > 0 && cuenta
              ? <>
                  <b className="num">{plata(montoUnidad, moneda)}</b>
                  {moneda !== BASE && ` · ≈ ${plata(enGuaranies)}`}
                  {horas && tr(" · ≈ {p0} de trabajo{p1}", { p0: horas, p1: cuotas > 1 ? tr(' por cuota') : grupo ? tr(' (tu parte)') : '' })}
                </>
              : tr("En {p0} · podés escribir cuentas, como 12000+8000", { p0: nombreMoneda })}
        </p>
      </div>

      {posibles.length > 0 && !aplicado && (
        <div className="beneficio-aviso">
          {posibles.slice(0, 2).map((s, i) => (
            <div key={s.beneficio.id} className="beneficio-fila">
              <span>
                <b>{s.beneficio.nombre}</b>: {s.beneficio.porcentaje}{" "}{tr("% de")}{" "}{s.beneficio.tipo === 'descuento' ? tr("descuento") : tr("reintegro")}
                {' → '}{s.beneficio.tipo === 'descuento' ? tr("ahorrás") : tr("te devuelven")} <b>{plata(s.monto, moneda)}</b>
                {s.recortado && tr(" (lo que queda del tope)")}
              </span>
              <button className="btn chico fuerte" onClick={() => aplicarBeneficio(i)}>{tr("Aplicar")}</button>
            </div>
          ))}
        </div>
      )}

      {tipo !== 'transferencia' && <SelectorCategoriaRapida key={tipo} categorias={categorias} movimientos={movsTodos}
        tipo={tipo} valor={categoriaId} cambiar={setCategoriaId} />}

      <div className={`grid dos ${tipo === 'gasto' ? 'editor-pago' : ''}`}>
        <label className="campo">
          <span className="lb">{tipo === 'gasto' ? tr('Método de pago') : tipo === 'transferencia' ? tr("Sale de") : tr("Cuenta")}</span>
          {tipo === 'gasto' ? <SelectorLila aria-label={tr('Método de pago')} value={metodoActual} onValueChange={valor => {
            if (valor === metodoActual) return
            setMetodoPago(valor as MetodoPago | '')
            setDetallePago('')
          }}>
            {editando && !inicial.metodoPago && <option value="">{tr('Método no indicado')}</option>}
            {METODOS_PAGO.map(metodo => <option key={metodo} value={metodo}>{nombreMetodoPago(metodo)}</option>)}
          </SelectorLila> : <SelectorLila value={cuenta?.id ?? ''} onValueChange={(e) => setCuentaId(Number(e))}>
              {activas.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.moneda !== BASE ? ` (${c.moneda})` : ''}</option>)}
            </SelectorLila>}
        </label>
        {tipo === 'transferencia' ? (
          <label className="campo">
            <span className="lb">{tr("Entra a")}</span>
            <SelectorLila value={destino?.id ?? ''} onValueChange={(e) => setDestinoId(Number(e))}>
              {activas.filter((c) => c.id !== cuenta?.id).map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}{c.moneda !== BASE ? ` (${c.moneda})` : ''}</option>
              ))}
            </SelectorLila>
          </label>
        ) : tipo === 'gasto' ? (
          <label className="campo">
            <span className="lb">{tr('Cuenta de pago')}</span>
            <SelectorLila aria-label={tr('Cuenta de pago')} value={cuenta?.id ?? ''} placeholder={tr('Elegí una cuenta')}
              disabled={cuentasDePago.length === 0} onValueChange={valor => setCuentaId(Number(valor))}>
              {cuentasDePago.map(c => <option key={c.id} value={c.id}>{c.nombre}{c.moneda !== BASE ? ` (${c.moneda})` : ''}</option>)}
            </SelectorLila>
          </label>
        ) : (
          <label className="campo">
            <span className="lb">{tr("Fecha")}</span>
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
        )}
        {tipo === 'gasto' && <small className="lb editor-pago-ayuda">{tr(cuentasDePago.length
          ? 'El gasto se registra en la cuenta que elijas.' : 'No hay cuentas disponibles para este método. Agregá una desde Cuentas.')}</small>}
      </div>

      {tipo === 'gasto' && <>
        {metodoActual === 'otro' && <label className="campo">
          <span className="lb">{tr('Especificá el método de pago')}</span>
          <input value={detallePago} onChange={e => setDetallePago(e.target.value)} maxLength={80} required
            placeholder={tr('Ej.: cheque, vale o enlace de pago')} aria-describedby="metodo-pago-ayuda" />
          <small className="lb" id="metodo-pago-ayuda">{tr('Escribí cómo pagaste (hasta 80 caracteres).')}</small>
        </label>}
        <label className="campo">
          <span className="lb">{tr('Fecha')}</span>
          <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
        </label>
      </>}

      {tipo === 'transferencia' && (
        <div className="grid dos">
          <label className="campo">
            <span className="lb">{tr("Fecha")}</span>
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          {entreMonedas && (
            <label className="campo">
              <span className="lb">{tr("Llegan (")}{infoMoneda(destino!.moneda).simbolo})</span>
              <input
                type="text"
                value={textoDestino}
                onChange={(e) => setTextoDestino(e.target.value)}
                placeholder={deUnidad(llegaCalculado, destino!.moneda)}
                inputMode="decimal"
              />
            </label>
          )}
        </div>
      )}
      {entreMonedas && montoUnidad > 0 && (
        <p className="lb" style={{ textAlign: 'center' }}>
          {plata(montoUnidad, cuenta!.moneda)} → {plata(llega, destino!.moneda)}
          {llegaEscrito === null && tr(" · con la cotización de Zirkel; escribí lo que te dieron en la casa de cambios")}
        </p>
      )}

      <label className="campo">
        <span className="lb">{tr("Nota")}</span>
        <input
          type="text"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          placeholder={tipo === 'transferencia' ? tr("Cajero, pago de tarjeta, compra de dólares") : tr("Qué fue")}
        />
      </label>

      <button type="button" className="btn mas-opciones" onClick={() => setMas(!mas)} aria-expanded={mas}>
        <span aria-hidden="true">{mas ? '−' : '+'}</span> {tr("Más detalles")}
      </button>

      {mas && (
        <div className="mas-caja">
          {tipo !== 'transferencia' && (
            <DetalleEditor titulo={tipo === 'gasto' ? tr('¿Dónde?') : tr('¿De quién?')} inicialmente={!!lugar}>
            <BuscarProveedor alElegir={p => setLugar(p.nombre)} />
            <label className="campo">
              <span className="lb">{tipo === 'gasto' ? tr("¿Dónde?") : tr("¿De quién?")}</span>
              <input
                type="text"
                value={lugar}
                onChange={(e) => setLugar(e.target.value)}
                placeholder={tipo === 'gasto' ? "Salemma, Biggie, Petropar" : tr("La empresa, un cliente")}
                list="lugares-usados"
              />
              <datalist id="lugares-usados">
                {sugerencias.lugares.slice(0, 30).map((l) => <option key={l} value={l} />)}
              </datalist>
            </label>
            </DetalleEditor>
          )}

          {tipo === 'gasto' && (
            <DetalleEditor key={beneficioId ?? 'manual'} titulo={tr('Descuento o reintegro')} inicialmente={descuento > 0 || reintegroMonto > 0}>
              <div className="grid dos">
                <label className="campo">
                  <span className="lb">{tr("Te descontaron en caja")}</span>
                  <input type="text" value={textoDescuento} onChange={(e) => setTextoDescuento(e.target.value)}
                         inputMode="decimal" placeholder="0" />
                </label>
                <label className="campo">
                  <span className="lb">{tr("Te van a devolver")}</span>
                  <input type="text" value={textoReintegro} onChange={(e) => setTextoReintegro(e.target.value)}
                         inputMode="decimal" placeholder="0" />
                </label>
              </div>
              {reintegroMonto > 0 && (
                <label className="campo">
                  <span className="lb">{tr("¿Cuándo debería llegar?")}</span>
                  <input type="date" value={esperado} onChange={(e) => setEsperado(e.target.value)} />
                </label>
              )}
              {(descuento > 0 || reintegroMonto > 0) && (
                <p className="lb">{tr("El monto de arriba es lo que pagaste.")}{descuento > 0 && tr(" Sin el descuento hubiera sido {p0}.", { p0: plata(montoUnidad + descuento, moneda) })}
                  {reintegroMonto > 0 && tr(" Cuando llegue el reintegro, te costó {p0}.", { p0: plata(Math.max(0, montoUnidad - reintegroMonto), moneda) })}
                </p>
              )}
            </DetalleEditor>
          )}

          <DetalleEditor titulo={tr('Etiquetas')} inicialmente={etiquetas.length > 0}>
            <CampoEtiquetas valor={etiquetas} cambiar={setEtiquetas} sugerencias={sugerencias.etiquetas} />
          </DetalleEditor>

          <DetalleEditor titulo={tr('Comprobante')} inicialmente={!!inicial.tieneAdjunto || !!adjunto}>
            {adjunto ? (
              <div className="adjunto">
                {adjunto.type.startsWith('image/')
                  ? <img src={vistaAdjunto} alt={tr('Comprobante')} />
                  : <a href={vistaAdjunto} target="_blank" rel="noreferrer">{tr("Ver archivo")}</a>}
                <button className="btn chico" onClick={() => { setArchivo(null); setQuitarAdjunto(true) }}>{tr("Quitar")}</button>
              </div>
            ) : (
              <label className="btn editor-adjunto" style={{ cursor: 'pointer', textAlign: 'center' }}>{tr("Sacar foto o elegir archivo")}<input className="editor-adjunto-input" type="file" accept="image/*,application/pdf"
                       onChange={(e) => elegirArchivo(e.target.files?.[0])} />
              </label>
            )}
          </DetalleEditor>

          {!editando && !base?.ritualId && tipo === 'gasto' && cuotas === 1 && gruposActivos.length > 0 && (
            <DetalleEditor titulo={tr('¿Lo pagaste por un grupo?')} inicialmente={!!grupo}>
              <SelectorLila aria-label={tr('¿Lo pagaste por un grupo?')} value={grupoId} onValueChange={(e) => { setGrupoId(Number(e)); setRepetir('no') }}>
                <option value={0}>{tr("No, es solo mío")}</option>
                {gruposActivos.map((g) => <option key={g.id} value={g.id}>{tr("Dividir en")}{" "}{g.nombre}</option>)}
              </SelectorLila>
              {grupo && (
                <>
                  <div className="botones">
                    {grupo.miembros.map((id) => (
                      <button key={id} className={`chip ${entre.includes(id) ? 'on' : ''}`}
                              onClick={() => setEntre(entre.includes(id) ? entre.filter((x) => x !== id) : [...entre, id])}>
                        {nombreDe(id)}
                      </button>
                    ))}
                  </div>
                  <p className="lb">{tr("Pagaste vos. Partes iguales:")}{" "}{partes.map((p) => `${nombreDe(p.personaId)} ${plata(p.monto, grupo.moneda)}`).join(' · ')}{tr(". Para otro reparto, cargalo desde Gefährten.")}</p>
                </>
              )}
            </DetalleEditor>
          )}

          {!editando && !base?.ritualId && tipo === 'gasto' && !grupo && (
            <DetalleEditor titulo={tr('¿En cuotas?')} inicialmente={cuotas > 1}>
              <SelectorLila aria-label={tr('¿En cuotas?')} value={cuotas} onValueChange={(e) => { setCuotas(Number(e)); setRepetir('no') }}>
                <option value={1}>{tr("No, un solo pago")}</option>
                {[2, 3, 4, 5, 6, 9, 10, 12, 18, 24, 36].map((n) => (
                  <option key={n} value={n}>
                    {n}{" "}{tr("cuotas")}{montoUnidad > 0 && cuenta ? tr(" de {p0}", { p0: plata(Math.floor(montoUnidad / n), moneda) }) : ''}
                  </option>
                ))}
              </SelectorLila>
              {cuotas > 1 && (
                <>
                  <label className="campo">
                    <span className="lb">{tr("¿Tiene interés? Escribí cuánto es cada cuota")}</span>
                    <input type="text" value={valorCuota} onChange={(e) => setValorCuota(e.target.value)}
                           inputMode="decimal" placeholder={montoUnidad ? deUnidad(Math.floor(montoUnidad / cuotas), moneda) : tr("sin interés")} />
                  </label>
                  {intereses > 0 && (
                    <p className="lb neg">{tr("Terminás pagando")}{" "}{plata(totalCuotas, moneda)}: {plata(intereses, moneda)}{" "}{tr("de interés (")}{((intereses / Math.max(1, montoUnidad)) * 100).toFixed(1).replace('.', ',')}{" "}{tr("% más).")}</p>
                  )}
                </>
              )}
            </DetalleEditor>
          )}

          {!editando && cuotas === 1 && !grupo && !base?.ritualId && (
            <DetalleEditor titulo={tr('¿Se repite?')} inicialmente={repetir !== 'no'}>
              <div className="botones">
                {(['no', 'semanal', 'mensual', 'anual'] as const).map((r) => (
                  <button type="button" key={r} className={`chip ${repetir === r ? 'on' : ''}`} aria-pressed={repetir === r} onClick={() => setRepetir(r)}>
                    {r === 'no' ? tr("No") : r === 'semanal' ? tr("Cada semana") : r === 'mensual' ? tr("Cada mes") : tr("Cada año")}
                  </button>
                ))}
              </div>
              {repetir !== 'no' && (
                <label className="check">
                  <input type="checkbox" checked={suscripcion} onChange={(e) => setSuscripcion(e.target.checked)} />{tr("Es una suscripción (Netflix, Spotify, el gimnasio)")}</label>
              )}
              {repetir !== 'no' && (
                <p className="lb">{tr("Se va a anotar solo cada vez que llegue la fecha. Lo manejás desde Rituale.")}</p>
              )}
            </DetalleEditor>
          )}

          {editando && movimiento?.cuota && (
            <p className="lb">{tr("Cuota")}{" "}{movimiento.cuota.n}{" "}{tr("de")}{" "}{movimiento.cuota.de}{tr(". Los cambios se aplican solo a esta cuota.")}</p>
          )}
        </div>
      )}

      {editando && (
        <button className="btn ancho peligro" onClick={borrar}>{tr("Borrar movimiento")}</button>
      )}
      </div>
      <footer className="editor-rapido-pie">
        <button type="button" className="btn fuerte ancho" disabled={!listo || guardando} aria-busy={guardando} onClick={guardar}>
          {editando ? tr("Guardar cambios") : grupo ? tr("Guardar y dividir en {p0}", { p0: grupo.nombre }) : cuotas > 1 ? tr("Guardar {p0} cuotas", { p0: cuotas }) : tr("Guardar movimiento")}
        </button>
      </footer>
      </div>
    </Modal>
  )
}

function DetalleEditor({ titulo, inicialmente = false, children }: { titulo: string; inicialmente?: boolean; children: ReactNode }) {
  const [abierto, setAbierto] = useState(inicialmente)
  const id = useId()
  return <section className="editor-detalle">
    <button type="button" className="editor-detalle-abrir" aria-expanded={abierto} aria-controls={id}
      onClick={() => setAbierto(!abierto)}><span>{titulo}</span><span aria-hidden="true">{abierto ? '−' : '+'}</span></button>
    {abierto && <div className="editor-detalle-campos" id={id}>{children}</div>}
  </section>
}

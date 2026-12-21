/** Presentación por código estable: nunca muestra texto arbitrario del servidor. */
export const CODIGOS_SYNC = [
  'cargando', 'sincronizado', 'pendiente', 'sin_conexion', 'conflicto', 'sesion_cambiada',
  'copia_grande', 'copia_invalida', 'version_incompatible', 'cache_otra_cuenta',
  'nube_sin_configurar', 'sin_permiso', 'confirmacion_pendiente', 'respuesta_invalida',
  'conflicto_actualizado', 'copia_conflicto_ausente', 'copia_remota_ausente',
  'espacio_insuficiente', 'almacenamiento_no_disponible', 'limite_temporal', 'error_desconocido',
] as const
export type CodigoSync = typeof CODIGOS_SYNC[number]
export type IdiomaSync = 'es' | 'pt' | 'en' | 'ja'
export type AccionSync = 'ninguna' | 'reintentar' | 'revisar_versiones' | 'iniciar_sesion' | 'exportar_copia' | 'reducir_adjuntos' | 'actualizar_app' | 'liberar_espacio' | 'reabrir_app'
type Texto = readonly [titulo: string, mensaje: string, paso: string]
type Catalogo = Record<CodigoSync, Texto>

const es: Catalogo = {
  cargando: ['Conectando tus datos', 'Estamos comprobando la copia de esta cuenta.', 'Esperá a que termine la comprobación.'],
  sincronizado: ['Datos sincronizados', 'La copia local coincide con la última revisión comprobada de la nube.', 'Podés seguir usando la app.'],
  pendiente: ['Cambios por sincronizar', 'Hay cambios guardados en este dispositivo que todavía deben confirmarse en la nube.', 'Mantené abierta esta cuenta y sincronizá cuando tengas conexión.'],
  sin_conexion: ['No se pudo conectar', 'Los cambios locales se conservan mientras la nube no responde.', 'Revisá tu conexión y volvé a intentar.'],
  conflicto: ['Hay dos versiones', 'Este equipo y la nube tienen cambios diferentes. Conservamos ambas copias en este navegador.', 'Descargá las dos copias y elegí con cuál continuar.'],
  sesion_cambiada: ['Revisá tu sesión', 'La sesión ya no corresponde a la cuenta que estaba sincronizando.', 'Volvé a iniciar sesión con esa misma cuenta para continuar.'],
  copia_grande: ['La copia supera 10 MiB', 'Los adjuntos también cuentan para el límite. Tus datos siguen en este dispositivo.', 'Exportá una copia de seguridad antes de reducir o retirar adjuntos y volvé a sincronizar.'],
  copia_invalida: ['La copia necesita revisión', 'Una copia no pasó la validación y no se restauró.', 'Exportá tus datos actuales y revisá la copia antes de volver a intentar.'],
  version_incompatible: ['Hace falta actualizar la app', 'La versión de esta copia no es compatible con la app abierta.', 'Guardá una copia de tus datos y actualizá la app antes de sincronizar.'],
  cache_otra_cuenta: ['La copia pertenece a otra cuenta', 'Se detuvo la sincronización para evitar mezclar datos de cuentas distintas.', 'Reabrí la app con la cuenta correcta. No borres los datos del navegador.'],
  nube_sin_configurar: ['La nube todavía no está lista', 'La conexión de datos requiere completar su configuración. Tus cambios locales se conservan.', 'Volvé a intentar más tarde. Si continúa, avisá a quien configura la app.'],
  sin_permiso: ['No se autorizó la sincronización', 'La cuenta no tiene permiso para completar esta operación en la nube.', 'Reintentá con la misma cuenta. Si continúa, avisá a quien administra la app.'],
  confirmacion_pendiente: ['Falta confirmar el envío', 'La nube no confirmó si recibió la última copia. El envío pendiente se conserva.', 'Sincronizá otra vez: la app comprobará el envío antes de repetirlo.'],
  respuesta_invalida: ['La respuesta no coincide', 'La nube devolvió una cuenta o revisión inesperada. No se aplicó esa respuesta.', 'Exportá tu copia local y volvé a intentar. Si continúa, avisá a quien administra la app.'],
  conflicto_actualizado: ['Las versiones cambiaron', 'La elección anterior ya no corresponde a las copias actuales.', 'Abrí otra vez las versiones y revisalas antes de elegir.'],
  copia_conflicto_ausente: ['No se encontró la copia guardada', 'No se pudo recuperar el archivo necesario para resolver esta diferencia.', 'Exportá tus datos actuales y reabrí las versiones. No borres los datos del navegador.'],
  copia_remota_ausente: ['No hay copia en la nube', 'La versión remota que intentabas restaurar ya no está disponible. Tu copia local se conserva.', 'Revisá las versiones; podés elegir continuar con la copia de este dispositivo.'],
  espacio_insuficiente: ['Falta espacio en el navegador', 'No se pudo guardar una copia necesaria para sincronizar con seguridad.', 'Exportá tus datos y liberá espacio en el dispositivo sin borrar los datos de esta app.'],
  almacenamiento_no_disponible: ['No se pudo abrir el almacenamiento', 'El navegador no permite leer o guardar las copias locales en este momento.', 'Reabrí la app y comprobá que el navegador permita guardar datos del sitio.'],
  limite_temporal: ['La nube pide esperar', 'Se recibieron demasiadas solicitudes en poco tiempo. Los cambios locales se conservan.', 'Esperá unos minutos y volvé a intentar.'],
  error_desconocido: ['No se pudo sincronizar', 'La operación no pudo completarse. Revisá el estado antes de cambiar de dispositivo.', 'Volvé a intentar. Si continúa, exportá una copia de seguridad y pedí ayuda.'],
}
const pt: Catalogo = {
  cargando: ['Conectando seus dados', 'Estamos verificando a cópia desta conta.', 'Aguarde a conclusão da verificação.'],
  sincronizado: ['Dados sincronizados', 'A cópia local corresponde à última revisão verificada na nuvem.', 'Você pode continuar usando o app.'],
  pendiente: ['Alterações a sincronizar', 'Há alterações salvas neste dispositivo que ainda precisam ser confirmadas na nuvem.', 'Mantenha esta conta aberta e sincronize quando houver conexão.'],
  sin_conexion: ['Não foi possível conectar', 'As alterações locais são preservadas enquanto a nuvem não responde.', 'Confira sua conexão e tente novamente.'],
  conflicto: ['Há duas versões', 'Este dispositivo e a nuvem têm alterações diferentes. As duas cópias foram preservadas neste navegador.', 'Baixe as duas cópias e escolha com qual continuar.'],
  sesion_cambiada: ['Confira sua sessão', 'A sessão não corresponde mais à conta que estava sincronizando.', 'Entre novamente nessa mesma conta para continuar.'],
  copia_grande: ['A cópia ultrapassa 10 MiB', 'Os anexos também contam para o limite. Seus dados continuam neste dispositivo.', 'Exporte uma cópia de segurança antes de reduzir ou remover anexos e sincronize novamente.'],
  copia_invalida: ['A cópia precisa ser revisada', 'Uma cópia não passou na validação e não foi restaurada.', 'Exporte seus dados atuais e revise a cópia antes de tentar novamente.'],
  version_incompatible: ['É preciso atualizar o app', 'A versão desta cópia não é compatível com o app aberto.', 'Salve uma cópia dos seus dados e atualize o app antes de sincronizar.'],
  cache_otra_cuenta: ['A cópia pertence a outra conta', 'A sincronização foi interrompida para evitar misturar dados de contas diferentes.', 'Reabra o app com a conta correta. Não apague os dados do navegador.'],
  nube_sin_configurar: ['A nuvem ainda não está pronta', 'A conexão de dados precisa ter sua configuração concluída. Suas alterações locais são preservadas.', 'Tente mais tarde. Se continuar, avise quem configura o app.'],
  sin_permiso: ['A sincronização não foi autorizada', 'A conta não tem permissão para concluir esta operação na nuvem.', 'Tente novamente com a mesma conta. Se continuar, avise quem administra o app.'],
  confirmacion_pendiente: ['Falta confirmar o envio', 'A nuvem não confirmou se recebeu a última cópia. O envio pendente foi preservado.', 'Sincronize novamente: o app verificará o envio antes de repeti-lo.'],
  respuesta_invalida: ['A resposta não corresponde', 'A nuvem retornou uma conta ou revisão inesperada. Essa resposta não foi aplicada.', 'Exporte sua cópia local e tente novamente. Se continuar, avise quem administra o app.'],
  conflicto_actualizado: ['As versões mudaram', 'A escolha anterior não corresponde mais às cópias atuais.', 'Abra novamente as versões e confira antes de escolher.'],
  copia_conflicto_ausente: ['A cópia salva não foi encontrada', 'Não foi possível recuperar o arquivo necessário para resolver esta diferença.', 'Exporte seus dados atuais e reabra as versões. Não apague os dados do navegador.'],
  copia_remota_ausente: ['Não há cópia na nuvem', 'A versão remota que você tentou restaurar não está mais disponível. Sua cópia local foi preservada.', 'Confira as versões; você pode escolher continuar com a cópia deste dispositivo.'],
  espacio_insuficiente: ['Falta espaço no navegador', 'Não foi possível salvar uma cópia necessária para sincronizar com segurança.', 'Exporte seus dados e libere espaço no dispositivo sem apagar os dados deste app.'],
  almacenamiento_no_disponible: ['Não foi possível abrir o armazenamento', 'O navegador não permite ler ou salvar as cópias locais neste momento.', 'Reabra o app e confira se o navegador permite salvar dados do site.'],
  limite_temporal: ['A nuvem pede para aguardar', 'Foram recebidas muitas solicitações em pouco tempo. As alterações locais são preservadas.', 'Aguarde alguns minutos e tente novamente.'],
  error_desconocido: ['Não foi possível sincronizar', 'A operação não pôde ser concluída. Confira o estado antes de mudar de dispositivo.', 'Tente novamente. Se continuar, exporte uma cópia de segurança e peça ajuda.'],
}
const en: Catalogo = {
  cargando: ['Connecting your data', 'We are checking this account’s copy.', 'Wait for the check to finish.'],
  sincronizado: ['Data synced', 'The local copy matches the latest cloud revision that was checked.', 'You can keep using the app.'],
  pendiente: ['Changes waiting to sync', 'Changes saved on this device still need to be confirmed in the cloud.', 'Keep this account open and sync when you have a connection.'],
  sin_conexion: ['Could not connect', 'Local changes are kept while the cloud is unavailable.', 'Check your connection and try again.'],
  conflicto: ['There are two versions', 'This device and the cloud have different changes. Both copies are kept in this browser.', 'Download both copies and choose which one to continue with.'],
  sesion_cambiada: ['Check your session', 'The session no longer matches the account that was syncing.', 'Sign in to that same account again to continue.'],
  copia_grande: ['The copy exceeds 10 MiB', 'Attachments count toward the limit. Your data remains on this device.', 'Export a backup before reducing or removing attachments, then sync again.'],
  copia_invalida: ['The copy needs review', 'A copy failed validation and was not restored.', 'Export your current data and review the copy before trying again.'],
  version_incompatible: ['The app needs an update', 'This copy’s version is not compatible with the app you have open.', 'Save a backup of your data and update the app before syncing.'],
  cache_otra_cuenta: ['The copy belongs to another account', 'Sync stopped to avoid mixing data from different accounts.', 'Reopen the app with the correct account. Do not clear browser data.'],
  nube_sin_configurar: ['The cloud is not ready yet', 'The data connection still needs to be configured. Your local changes are kept.', 'Try again later. If this continues, contact whoever sets up the app.'],
  sin_permiso: ['Sync was not authorized', 'The account does not have permission to complete this cloud operation.', 'Try again with the same account. If this continues, contact the app administrator.'],
  confirmacion_pendiente: ['The upload needs confirmation', 'The cloud did not confirm whether it received the latest copy. The pending upload is kept.', 'Sync again: the app will check the upload before repeating it.'],
  respuesta_invalida: ['The response does not match', 'The cloud returned an unexpected account or revision. That response was not applied.', 'Export your local copy and try again. If this continues, contact the app administrator.'],
  conflicto_actualizado: ['The versions have changed', 'The previous choice no longer matches the current copies.', 'Open the versions again and review them before choosing.'],
  copia_conflicto_ausente: ['The saved copy was not found', 'The file needed to resolve this difference could not be retrieved.', 'Export your current data and reopen the versions. Do not clear browser data.'],
  copia_remota_ausente: ['There is no cloud copy', 'The remote version you tried to restore is no longer available. Your local copy is kept.', 'Review the versions; you can choose to continue with this device’s copy.'],
  espacio_insuficiente: ['The browser needs more space', 'A copy needed for safe syncing could not be saved.', 'Export your data and free up device space without clearing this app’s data.'],
  almacenamiento_no_disponible: ['Storage could not be opened', 'The browser cannot read or save local copies right now.', 'Reopen the app and check that the browser allows this site to save data.'],
  limite_temporal: ['The cloud asks you to wait', 'Too many requests arrived in a short time. Your local changes are kept.', 'Wait a few minutes and try again.'],
  error_desconocido: ['Could not sync', 'The operation could not be completed. Check the status before switching devices.', 'Try again. If this continues, export a backup and ask for help.'],
}
const ja: Catalogo = {
  cargando: ['データに接続中', 'このアカウントのコピーを確認しています。', '確認が終わるまでお待ちください。'],
  sincronizado: ['同期済み', '端末のコピーは、最後に確認したクラウドの版と一致しています。', '引き続きアプリを使えます。'],
  pendiente: ['同期待ちの変更があります', 'この端末に保存した変更は、まだクラウドで確認されていません。', 'このアカウントを開いたまま、接続できるときに同期してください。'],
  sin_conexion: ['接続できませんでした', 'クラウドが応答しない間も、端末の変更は保存されています。', '接続を確認して、もう一度お試しください。'],
  conflicto: ['２つの版があります', 'この端末とクラウドに異なる変更があります。両方のコピーをこのブラウザーに保存しています。', '両方のコピーをダウンロードし、使う版を選んでください。'],
  sesion_cambiada: ['ログイン状態を確認してください', '現在のログイン状態は、同期中だったアカウントと一致しません。', '続けるには、同じアカウントで再度ログインしてください。'],
  copia_grande: ['コピーが10 MiBを超えています', '添付ファイルも上限に含まれます。データはこの端末に残っています。', 'バックアップを書き出してから添付ファイルを縮小・削除し、再度同期してください。'],
  copia_invalida: ['コピーの確認が必要です', 'コピーの検証に失敗したため、復元しませんでした。', '現在のデータを書き出し、コピーを確認してから再度お試しください。'],
  version_incompatible: ['アプリの更新が必要です', 'このコピーのバージョンは、開いているアプリに対応していません。', 'データのバックアップを保存し、アプリを更新してから同期してください。'],
  cache_otra_cuenta: ['別のアカウントのコピーです', '異なるアカウントのデータを混ぜないよう、同期を停止しました。', '正しいアカウントでアプリを開き直してください。ブラウザーのデータは消さないでください。'],
  nube_sin_configurar: ['クラウドの準備ができていません', 'データ接続の設定を完了する必要があります。端末の変更は保存されています。', '時間をおいて再度お試しください。続く場合は、アプリの設定担当者に連絡してください。'],
  sin_permiso: ['同期が許可されませんでした', 'このアカウントには、クラウドでこの操作を完了する権限がありません。', '同じアカウントで再度お試しください。続く場合は、アプリの管理者に連絡してください。'],
  confirmacion_pendiente: ['送信の確認が必要です', 'クラウドが最新のコピーを受け取ったか確認できませんでした。送信待ちのコピーは保存されています。', '再度同期してください。アプリは再送前に送信結果を確認します。'],
  respuesta_invalida: ['応答が一致しません', 'クラウドから予期しないアカウントまたは版が返されました。その応答は適用していません。', '端末のコピーを書き出して再度お試しください。続く場合は、アプリの管理者に連絡してください。'],
  conflicto_actualizado: ['版が変更されました', '前の選択は現在のコピーと一致しなくなりました。', '版の一覧を開き直し、確認してから選んでください。'],
  copia_conflicto_ausente: ['保存済みコピーが見つかりません', 'この違いの解決に必要なファイルを取得できませんでした。', '現在のデータを書き出し、版の一覧を開き直してください。ブラウザーのデータは消さないでください。'],
  copia_remota_ausente: ['クラウドにコピーがありません', '復元しようとしたクラウドの版は利用できなくなりました。端末のコピーは保存されています。', '版を確認してください。この端末のコピーを使い続けることもできます。'],
  espacio_insuficiente: ['ブラウザーの空き容量が不足しています', '安全な同期に必要なコピーを保存できませんでした。', 'データを書き出し、このアプリのデータを消さずに端末の空き容量を増やしてください。'],
  almacenamiento_no_disponible: ['保存領域を開けませんでした', '現在、ブラウザーで端末のコピーを読み書きできません。', 'アプリを開き直し、ブラウザーでこのサイトのデータ保存が許可されているか確認してください。'],
  limite_temporal: ['少しお待ちください', '短時間に多くのリクエストが届きました。端末の変更は保存されています。', '数分待ってから、もう一度お試しください。'],
  error_desconocido: ['同期できませんでした', '操作を完了できませんでした。別の端末に移る前に状態を確認してください。', '再度お試しください。続く場合は、バックアップを書き出してサポートを求めてください。'],
}

const ACCIONES: Record<CodigoSync, AccionSync> = {
  cargando: 'ninguna', sincronizado: 'ninguna', pendiente: 'reintentar', sin_conexion: 'reintentar',
  conflicto: 'revisar_versiones', sesion_cambiada: 'iniciar_sesion', copia_grande: 'reducir_adjuntos',
  copia_invalida: 'exportar_copia', version_incompatible: 'actualizar_app', cache_otra_cuenta: 'reabrir_app',
  nube_sin_configurar: 'reintentar', sin_permiso: 'reintentar', confirmacion_pendiente: 'reintentar',
  respuesta_invalida: 'exportar_copia', conflicto_actualizado: 'revisar_versiones',
  copia_conflicto_ausente: 'exportar_copia', copia_remota_ausente: 'revisar_versiones',
  espacio_insuficiente: 'liberar_espacio', almacenamiento_no_disponible: 'reabrir_app',
  limite_temporal: 'reintentar', error_desconocido: 'reintentar',
}
const ETIQUETAS: Record<IdiomaSync, Record<AccionSync, string>> = {
  es: { ninguna: '', reintentar: 'Sincronizar de nuevo', revisar_versiones: 'Revisar versiones', iniciar_sesion: 'Iniciar sesión', exportar_copia: 'Exportar copia de seguridad', reducir_adjuntos: 'Revisar adjuntos', actualizar_app: 'Actualizar la app', liberar_espacio: 'Revisar espacio disponible', reabrir_app: 'Reabrir la app' },
  pt: { ninguna: '', reintentar: 'Sincronizar novamente', revisar_versiones: 'Revisar versões', iniciar_sesion: 'Entrar', exportar_copia: 'Exportar cópia de segurança', reducir_adjuntos: 'Revisar anexos', actualizar_app: 'Atualizar o app', liberar_espacio: 'Verificar espaço disponível', reabrir_app: 'Reabrir o app' },
  en: { ninguna: '', reintentar: 'Sync again', revisar_versiones: 'Review versions', iniciar_sesion: 'Sign in', exportar_copia: 'Export backup', reducir_adjuntos: 'Review attachments', actualizar_app: 'Update the app', liberar_espacio: 'Check available space', reabrir_app: 'Reopen the app' },
  ja: { ninguna: '', reintentar: '再度同期', revisar_versiones: '版を確認', iniciar_sesion: 'ログイン', exportar_copia: 'バックアップを書き出す', reducir_adjuntos: '添付ファイルを確認', actualizar_app: 'アプリを更新', liberar_espacio: '空き容量を確認', reabrir_app: 'アプリを開き直す' },
}
export interface PresentacionSync {
  codigo: CodigoSync; titulo: string; mensaje: string; paso: string; accion: AccionSync; etiquetaAccion: string
}
function esCodigo(codigo: unknown): codigo is CodigoSync { return typeof codigo === 'string' && (CODIGOS_SYNC as readonly string[]).includes(codigo) }

export function presentarEstadoSync(estado: { fase: string; codigo?: CodigoSync; mensaje?: string }, idioma: IdiomaSync): PresentacionSync {
  const codigo = esCodigo(estado.codigo) ? estado.codigo : esCodigo(estado.fase) ? estado.fase : 'error_desconocido'
  const idiomaSeguro = ['es', 'pt', 'en', 'ja'].includes(idioma) ? idioma : 'es'
  const [titulo, mensaje, paso] = ({ es, pt, en, ja })[idiomaSeguro][codigo]
  const accion = ACCIONES[codigo]
  return { codigo, titulo, mensaje, paso, accion, etiquetaAccion: ETIQUETAS[idiomaSeguro][accion] }
}

/** Clasifica sólo propiedades técnicas conocidas; no interpreta mensajes privados. */
export function clasificarErrorSync(error: unknown, conectado = true): CodigoSync {
  if (error && typeof error === 'object') {
    const e = error as { codigo?: unknown; name?: string; inner?: unknown }
    if (esCodigo(e.codigo)) return e.codigo
    if (e.name === 'QuotaExceededError') return 'espacio_insuficiente'
    if (e.name && ['DatabaseClosedError', 'OpenFailedError', 'MissingAPIError', 'SecurityError', 'InvalidStateError'].includes(e.name)) return 'almacenamiento_no_disponible'
    if (e.inner && e.inner !== error) {
      const causa = e.inner as { name?: string }
      if (causa.name === 'QuotaExceededError') return 'espacio_insuficiente'
    }
  }
  return conectado ? 'error_desconocido' : 'sin_conexion'
}

/** Errores PostgREST/HTTP, sin mostrar message/details del servidor en pantalla. */
export function clasificarErrorRemoto(error: { code?: string }, status?: number): CodigoSync {
  const code = error.code ?? ''
  if (status === 429) return 'limite_temporal'
  if (status === 413) return 'copia_grande'
  if (status === 401 || ['PGRST301', 'PGRST302', 'PGRST303', '28000', '28P01'].includes(code)) return 'sesion_cambiada'
  if (status === 403 || code === '42501') return 'sin_permiso'
  if (['PGRST106', 'PGRST202', 'PGRST204', 'PGRST205', 'PGRST300', '42P01', '42883'].includes(code)) return 'nube_sin_configurar'
  if (code === '22023' || code.startsWith('23')) return 'copia_invalida'
  if (!code || (status !== undefined && status >= 500) || ['PGRST000', 'PGRST001', 'PGRST002', 'PGRST003'].includes(code)) return 'sin_conexion'
  return 'error_desconocido'
}

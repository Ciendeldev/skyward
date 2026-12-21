/** Formatos, monedas y textos de formularios. */
const filas: [string,string,string,string][] = [
["La copia no es válida ({detalle}). No se modificó ningún dato.","A cópia não é válida ({detalle}). Nenhum dado foi alterado.","The backup is invalid ({detalle}). No data was changed.","バックアップが無効です（{detalle}）。データは変更されていません。"],
["Esta versión de la copia no es compatible. No se modificó ningún dato.","Esta versão da cópia não é compatível. Nenhum dado foi alterado.","This backup version is not supported. No data was changed.","このバックアップのバージョンには対応していません。データは変更されていません。"],
[" por cuota"," por parcela"," per installment","／回"],
[" (tu parte)"," (sua parte)"," (your share)","（あなたの負担）"],
["sin movimientos","sem movimentações","no transactions","取引なし"],
["No existe el grupo.","O grupo não existe.","The group does not exist.","グループが存在しません。"],
["Elegí de qué cuenta salió la plata.","Escolha de qual conta saiu o dinheiro.","Choose the account the money came from.","支払元の口座を選択してください。"],
["Personas: {n}","Pessoas: {n}","People: {n}","人数：{n}"],
["Deudas: {n}","Dívidas: {n}","Debts: {n}","借入：{n}件"],
["Ocultar deudas saldadas ({n})","Ocultar dívidas quitadas ({n})","Hide settled debts ({n})","精算済みの貸し借りを隠す（{n}）"],
["Ver deudas saldadas ({n})","Ver dívidas quitadas ({n})","Show settled debts ({n})","精算済みの貸し借りを表示（{n}）"],
["Para montos fijos: se registra al abrir la app o volver a ella.","Para valores fixos: registrado ao abrir ou voltar ao app.","For fixed amounts: recorded when you open or return to the app.","定額用：アプリを開いたとき、または戻ったときに記録されます。"],
["Cambios guardados.","Alterações salvas.","Changes saved.","変更を保存しました。"],
["Anotado.","Registrado.","Recorded.","記録しました。"],
["Comprobante","Comprovante","Receipt","領収書"],
["No","Não","No","いいえ"],
["Guardar cambios","Salvar alterações","Save changes","変更を保存"],
["Guardar movimiento","Salvar movimentação","Save transaction","取引を保存"],
["Guardado en el tesoro.","Guardado na reserva.","Added to savings.","積み立てました。"],
["Sacado del tesoro.","Retirado da reserva.","Withdrawn from savings.","貯蓄から引き出しました。"],
["Meta guardada.","Meta salva.","Goal saved.","目標を保存しました。"],
["Meta creada.","Meta criada.","Goal created.","目標を作成しました。"],
["{n} reintegros en camino","{n} cashbacks pendentes","{n} cashback payments pending","還元待ち {n}件"],
["Ocultar cuentas archivadas ({n})","Ocultar contas arquivadas ({n})","Hide archived accounts ({n})","アーカイブ済み口座を隠す（{n}）"],
["Ver cuentas archivadas ({n})","Ver contas arquivadas ({n})","Show archived accounts ({n})","アーカイブ済み口座を表示（{n}）"],
["{p0}: {p1}","{p0}: {p1}","{p0}: {p1}","{p0}：{p1}"],
["{p0} {p1}","{p0} {p1}","{p0} {p1}","{p0} {p1}"],
  [
    "menos de un minuto",
    "menos de um minuto",
    "less than a minute",
    "1分未満"
  ],
  [
    "{n} minuto",
    "{n} minuto",
    "{n} minute",
    "{n}分"
  ],
  [
    "{n} minutos",
    "{n} minutos",
    "{n} minutes",
    "{n}分"
  ],
  [
    "{n} hora",
    "{n} hora",
    "{n} hour",
    "{n}時間"
  ],
  [
    "{n} horas",
    "{n} horas",
    "{n} hours",
    "{n}時間"
  ],
  [
    "{h} h {m} min",
    "{h} h {m} min",
    "{h} hr {m} min",
    "{h}時間{m}分"
  ],
  [
    "hoy",
    "hoje",
    "today",
    "今日"
  ],
  [
    "ayer",
    "ontem",
    "yesterday",
    "昨日"
  ],
  [
    "todos los días",
    "todos os dias",
    "every day",
    "毎日"
  ],
  [
    "cada semana",
    "toda semana",
    "every week",
    "毎週"
  ],
  [
    "cada año",
    "todo ano",
    "every year",
    "毎年"
  ],
  [
    "cada mes",
    "todo mês",
    "every month",
    "毎月"
  ],
  [
    "cada {n} semanas",
    "a cada {n} semanas",
    "every {n} weeks",
    "{n}週間ごと"
  ],
  [
    "cada {n} años",
    "a cada {n} anos",
    "every {n} years",
    "{n}年ごと"
  ],
  [
    "cada {n} meses",
    "a cada {n} meses",
    "every {n} months",
    "{n}か月ごと"
  ],
  [
    "Guaraní",
    "Guarani",
    "Paraguayan guaraní",
    "パラグアイ・グアラニー"
  ],
  [
    "Dólar estadounidense",
    "Dólar americano",
    "US dollar",
    "米ドル"
  ],
  [
    "Real brasileño",
    "Real brasileiro",
    "Brazilian real",
    "ブラジル・レアル"
  ],
  [
    "Peso argentino",
    "Peso argentino",
    "Argentine peso",
    "アルゼンチン・ペソ"
  ],
  [
    "Euro",
    "Euro",
    "Euro",
    "ユーロ"
  ],
  [
    "Peso uruguayo",
    "Peso uruguaio",
    "Uruguayan peso",
    "ウルグアイ・ペソ"
  ],
  [
    "Peso chileno",
    "Peso chileno",
    "Chilean peso",
    "チリ・ペソ"
  ],
  [
    "Boliviano",
    "Boliviano",
    "Bolivian boliviano",
    "ボリビア・ボリビアーノ"
  ],
  [
    "Sol peruano",
    "Sol peruano",
    "Peruvian sol",
    "ペルー・ソル"
  ],
  [
    "Peso colombiano",
    "Peso colombiano",
    "Colombian peso",
    "コロンビア・ペソ"
  ],
  [
    "Peso mexicano",
    "Peso mexicano",
    "Mexican peso",
    "メキシコ・ペソ"
  ],
  [
    "Libra esterlina",
    "Libra esterlina",
    "Pound sterling",
    "英ポンド"
  ],
  [
    "Yen japonés",
    "Iene japonês",
    "Japanese yen",
    "日本円"
  ],
  [
    "Yuan chino",
    "Yuan chinês",
    "Chinese yuan",
    "中国元"
  ],
  [
    "Efectivo",
    "Dinheiro",
    "Cash",
    "現金"
  ],
  [
    "Cuenta bancaria",
    "Conta bancária",
    "Bank account",
    "銀行口座"
  ],
  [
    "Tarjeta de crédito",
    "Cartão de crédito",
    "Credit card",
    "クレジットカード"
  ],
  [
    "Billetera electrónica",
    "Carteira digital",
    "Digital wallet",
    "電子ウォレット"
  ],
  [
    "Ahorro",
    "Poupança",
    "Savings",
    "貯蓄"
  ],
  [
    "Inversión",
    "Investimento",
    "Investment",
    "投資"
  ],
  [
    "Monto inválido. Revisá los separadores.",
    "Valor inválido. Confira os separadores.",
    "Invalid amount. Check the separators.",
    "金額が無効です。区切り記号を確認してください。"
  ],
  [
    "Yo",
    "Eu",
    "Me",
    "自分"
  ],
  [
    "Vos",
    "Você",
    "You",
    "あなた"
  ],
  [
    "Iguales",
    "Iguais",
    "Equal",
    "均等"
  ],
  [
    "Porcentajes",
    "Porcentagens",
    "Percentages",
    "割合"
  ],
  [
    "Montos",
    "Valores",
    "Amounts",
    "金額"
  ],
  [
    "Partes",
    "Partes",
    "Shares",
    "比率"
  ],
  [
    "lo pagó otro",
    "outra pessoa pagou",
    "paid by someone else",
    "他の人が支払い"
  ],
  [
    "tu parte {monto}",
    "sua parte {monto}",
    "your share {monto}",
    "あなたの負担 {monto}"
  ],
  [
    "Movimiento",
    "Movimentação",
    "Transaction",
    "取引"
  ],
  [
    " (lo que queda del tope)",
    " (o restante do limite)",
    " (remaining allowance)",
    "（上限の残り）"
  ],
  [
    " Cuando llegue el reintegro, te costó {p0}.",
    " Quando receber o cashback, o custo será {p0}.",
    " After cashback, the cost will be {p0}.",
    " 還元後の負担は{p0}です。"
  ],
  [
    " Sin el descuento hubiera sido {p0}.",
    " Sem o desconto, seria {p0}.",
    " Without the discount, it would be {p0}.",
    " 割引前は{p0}でした。"
  ],
  [
    " de {p0}",
    " de {p0}",
    " of {p0}",
    "／{p0}"
  ],
  [
    " · con la cotización de Zirkel; escribí lo que te dieron en la casa de cambios",
    " · pela cotação em Ajustes; informe o que recebeu na casa de câmbio",
    " · using the rate in Settings; enter what the exchange office gave you",
    " · 設定のレートを使用。両替所で受け取った額を入力"
  ],
  [
    " · ≈ {p0} de trabajo{p1}",
    " · ≈ {p0} de trabalho{p1}",
    " · ≈ {p0} of work{p1}",
    " · 労働時間 約{p0}{p1}"
  ],
  [
    "% de",
    "% de",
    "% of",
    "% ×"
  ],
  [
    "% más).",
    "% a mais).",
    "% more).",
    "%増）。"
  ],
  [
    ") ya pasó. Podés moverla.",
    ") já passou. Você pode alterá-la.",
    ") has passed. You can change it.",
    "）は過ぎています。変更できます。"
  ],
  [
    ", descuento o reintegro",
    ", desconto ou cashback",
    ", discount or cashback",
    "、割引・還元"
  ],
  [
    ", dividir, cuotas, repetir",
    ", dividir, parcelar, repetir",
    ", split, installments, repeat",
    "、分割・分担・繰り返し"
  ],
  [
    ". Los cambios se aplican solo a esta cuota.",
    ". As alterações valem só para esta parcela.",
    ". Changes apply only to this installment.",
    "。変更はこの支払い分のみに適用されます。"
  ],
  [
    ". Para otro reparto, cargalo desde Gefährten.",
    ". Para outra divisão, use Compartilhados.",
    ". For another split, use Shared expenses.",
    "。別の分け方は「共同支出」で入力してください。"
  ],
  [
    "Aplicar",
    "Aplicar",
    "Apply",
    "適用"
  ],
  [
    "Borrar meta",
    "Excluir meta",
    "Delete goal",
    "目標を削除"
  ],
  [
    "Borrar movimiento",
    "Excluir movimentação",
    "Delete transaction",
    "取引を削除"
  ],
  [
    "Cada año",
    "Todo ano",
    "Every year",
    "毎年"
  ],
  [
    "Cada mes",
    "Todo mês",
    "Every month",
    "毎月"
  ],
  [
    "Cada semana",
    "Toda semana",
    "Every week",
    "毎週"
  ],
  [
    "Cajero, pago de tarjeta, compra de dólares",
    "Saque, pagamento de cartão, compra de dólares",
    "ATM, card payment, currency exchange",
    "現金引出、カード支払い、両替"
  ],
  [
    "Cuota",
    "Parcela",
    "Installment",
    "分割払い"
  ],
  [
    "Descuento o reintegro",
    "Desconto ou cashback",
    "Discount or cashback",
    "割引・還元"
  ],
  [
    "Dividir en",
    "Dividir em",
    "Split into",
    "分割回数"
  ],
  [
    "Editar meta",
    "Editar meta",
    "Edit goal",
    "目標を編集"
  ],
  [
    "Editar movimiento",
    "Editar movimentação",
    "Edit transaction",
    "取引を編集"
  ],
  [
    "El monto de arriba es lo que pagaste.",
    "O valor acima é o que você pagou.",
    "The amount above is what you paid.",
    "上の金額は実際に支払った額です。"
  ],
  [
    "En",
    "Em",
    "In",
    "通貨"
  ],
  [
    "En {p0} · podés escribir cuentas, como 12000+8000",
    "Em {p0} · pode escrever cálculos, como 12000+8000",
    "In {p0} · you can enter calculations, like 12000+8000",
    "{p0} · 12000+8000 のような計算式も入力できます"
  ],
  [
    "Es la cuota {p0} de {p1}. ¿Borrar también las demás cuotas?",
    "Esta é a parcela {p0} de {p1}. Excluir também as outras parcelas?",
    "This is installment {p0} of {p1}. Delete the other installments too?",
    "全{p1}回のうち{p0}回目です。他の支払い分も削除しますか？"
  ],
  [
    "Es una suscripción (Netflix, Spotify, el gimnasio)",
    "É uma assinatura (Netflix, Spotify, academia)",
    "This is a subscription (Netflix, Spotify, the gym)",
    "定期購読・会費（Netflix、Spotify、ジムなど）"
  ],
  [
    "Guardar para {p0}",
    "Guardar para {p0}",
    "Save for {p0}",
    "{p0}に積み立て"
  ],
  [
    "Guardar plata",
    "Guardar dinheiro",
    "Add savings",
    "積み立てる"
  ],
  [
    "Guardar y dividir en {p0}",
    "Salvar e dividir em {p0}",
    "Save and split in {p0}",
    "保存して{p0}で分担"
  ],
  [
    "Guardar {p0} cuotas",
    "Salvar {p0} parcelas",
    "Save {p0} installments",
    "{p0}回払いで保存"
  ],
  [
    "La empresa, un cliente",
    "A empresa, um cliente",
    "Your employer, a client",
    "勤務先、取引先"
  ],
  [
    "La fecha (",
    "A data (",
    "The date (",
    "期日（"
  ],
  [
    "Llegan (",
    "Recebe (",
    "Received (",
    "受取額（"
  ],
  [
    "Meta borrada.",
    "Meta excluída.",
    "Goal deleted.",
    "目標を削除しました。"
  ],
  [
    "Movimiento borrado.",
    "Movimentação excluída.",
    "Transaction deleted.",
    "取引を削除しました。"
  ],
  [
    "Más detalles",
    "Mais detalhes",
    "More details",
    "詳細"
  ],
  [
    "No entiendo ese monto",
    "Não foi possível interpretar esse valor",
    "This amount could not be understood",
    "金額を読み取れません"
  ],
  [
    "No se pudo leer el archivo.",
    "Não foi possível ler o arquivo.",
    "Could not read the file.",
    "ファイルを読み込めませんでした。"
  ],
  [
    "No, es solo mío",
    "Não, é só meu",
    "No, just mine",
    "いいえ、自分のみ"
  ],
  [
    "No, un solo pago",
    "Não, pagamento único",
    "No, one payment",
    "いいえ、一括払い"
  ],
  [
    "Nueva meta",
    "Nova meta",
    "New goal",
    "新しい目標"
  ],
  [
    "Nuevo movimiento",
    "Nova movimentação",
    "New transaction",
    "新しい取引"
  ],
  [
    "Pagaste vos. Partes iguales:",
    "Você pagou. Partes iguais:",
    "You paid. Equal shares:",
    "あなたが支払いました。均等負担："
  ],
  [
    "Para el",
    "Até",
    "By",
    "期限"
  ],
  [
    "Quitar",
    "Remover",
    "Remove",
    "削除"
  ],
  [
    "Qué fue",
    "O que foi",
    "What was it",
    "内容"
  ],
  [
    "Sacar",
    "Retirar",
    "Withdraw",
    "引き出す"
  ],
  [
    "Sacar de {p0}",
    "Retirar de {p0}",
    "Withdraw from {p0}",
    "{p0}から引き出す"
  ],
  [
    "Sacar foto o elegir archivo",
    "Tirar foto ou escolher arquivo",
    "Take a photo or choose a file",
    "撮影またはファイル選択"
  ],
  [
    "Se va a anotar solo cada vez que llegue la fecha. Lo manejás desde Rituale.",
    "Será registrado ao abrir o app na data prevista ou depois dela. Gerencie em Pagamentos recorrentes.",
    "It will be recorded when you open the app on or after its date. Manage it in Recurring payments.",
    "予定日以降にアプリを開くと記録されます。「定期支払い」で管理できます。"
  ],
  [
    "Te descontaron en caja",
    "Desconto no caixa",
    "Discount at checkout",
    "会計時の割引"
  ],
  [
    "Te van a devolver",
    "Você receberá de volta",
    "Cashback expected",
    "還元予定"
  ],
  [
    "Terminás pagando",
    "Você paga no total",
    "Total you pay",
    "支払総額"
  ],
  [
    "Todavía no hay metas",
    "Ainda não há metas",
    "No goals yet",
    "目標はまだありません"
  ],
  [
    "Una meta es un viaje largo con un número al final. Poné la primera y la app calcula cuánto juntar por mes.",
    "Uma meta tem um valor como destino. Crie a primeira e o app calcula quanto guardar por mês.",
    "A goal has a target amount. Add your first one and the app calculates how much to save each month.",
    "目標には必要な金額があります。最初の目標を作ると、毎月の積立額を計算します。"
  ],
  [
    "Ver archivo",
    "Ver arquivo",
    "View file",
    "ファイルを見る"
  ],
  [
    "Viaje al norte",
    "Viagem para o norte",
    "Trip north",
    "北への旅行"
  ],
  [
    "Ya tenés",
    "Você já tem",
    "Already saved",
    "現在の貯蓄"
  ],
  [
    "ahorrás",
    "você economiza",
    "you save",
    "節約"
  ],
  [
    "cuotas",
    "parcelas",
    "installments",
    "回払い"
  ],
  [
    "de interés (",
    "de juros (",
    "interest (",
    "利息（"
  ],
  [
    "de trabajo",
    "de trabalho",
    "of work",
    "の労働時間"
  ],
  [
    "descuento",
    "desconto",
    "discount",
    "割引"
  ],
  [
    "faltan",
    "faltam",
    "remaining",
    "残り"
  ],
  [
    "reintegro",
    "cashback",
    "cashback",
    "還元"
  ],
  [
    "sin interés",
    "sem juros",
    "interest-free",
    "無利息"
  ],
  [
    "te devuelven",
    "você recebe de volta",
    "cashback",
    "還元"
  ],
  [
    "{p0} cuotas borradas.",
    "{p0} parcelas excluídas.",
    "{p0} installments deleted.",
    "{p0}回分を削除しました。"
  ],
  [
    "· hay",
    "· há",
    "· available",
    "· 現在"
  ],
  [
    "· lugar, etiquetas, comprobante",
    "· local, etiquetas, comprovante",
    "· place, tags, receipt",
    "· 場所、タグ、領収書"
  ],
  [
    "¿Borrar la meta \"{p0}\"?",
    "Excluir a meta \"{p0}\"?",
    "Delete the goal \"{p0}\"?",
    "目標「{p0}」を削除しますか？"
  ],
  [
    "¿Cuándo debería llegar?",
    "Quando deve chegar?",
    "When should it arrive?",
    "還元予定日"
  ],
  [
    "¿Cuánto necesitás?",
    "Quanto você precisa?",
    "How much do you need?",
    "必要な金額"
  ],
  [
    "¿De quién?",
    "De quem?",
    "From whom?",
    "受取先"
  ],
  [
    "¿Dónde?",
    "Onde?",
    "Where?",
    "場所"
  ],
  [
    "¿En cuotas?",
    "Em parcelas?",
    "In installments?",
    "分割払い"
  ],
  [
    "¿Lo pagaste por un grupo?",
    "Você pagou por um grupo?",
    "Did you pay for a group?",
    "グループのために支払いましたか？"
  ],
  [
    "¿Para cuándo? (opcional)",
    "Para quando? (opcional)",
    "By when? (optional)",
    "期限（任意）"
  ],
  [
    "¿Para qué estás juntando?",
    "Para que você está guardando?",
    "What are you saving for?",
    "貯蓄の目的"
  ],
  [
    "¿Se repite?",
    "Repete?",
    "Does it repeat?",
    "繰り返し"
  ],
  [
    "¿Tiene interés? Escribí cuánto es cada cuota",
    "Tem juros? Informe o valor de cada parcela",
    "Interest? Enter each installment amount",
    "利息がある場合は各回の金額を入力"
  ],
  [
    "Anotado y dividido en {grupo}.",
    "Registrado e dividido em {grupo}.",
    "Recorded and split in {grupo}.",
    "{grupo}に記録し、分担しました。"
  ],
  [
    "Anotado en {cuotas} cuotas.",
    "Registrado em {cuotas} parcelas.",
    "Recorded in {cuotas} installments.",
    "{cuotas}回払いで記録しました。"
  ],
  [
    "¡Meta cumplida! Cada aporte contó.",
    "Meta alcançada! Cada contribuição contou.",
    "Goal reached! Every contribution mattered.",
    "目標達成！積み重ねが実りました。"
  ],
  [
    "Meta cumplida.",
    "Meta alcançada.",
    "Goal reached.",
    "目標を達成しました。"
  ],
  [
    "SKYWARD · GASTOS COMPARTIDOS",
    "SKYWARD · DESPESAS COMPARTILHADAS",
    "SKYWARD · SHARED EXPENSES",
    "SKYWARD · 共同支出"
  ],
  [
    "{monto} en {n} gastos",
    "{monto} em {n} despesas",
    "{monto} across {n} expenses",
    "{n}件の支出 · {monto}"
  ],
  [
    "Lo que puso cada uno",
    "O que cada pessoa pagou",
    "What each person paid",
    "各自の支払額"
  ],
  [
    "Para quedar a mano",
    "Para acertar as contas",
    "To settle up",
    "精算するには"
  ],
  [
    "Están todos a mano",
    "Todos estão acertados",
    "Everyone is settled up",
    "全員精算済み"
  ],
  [
    "Nadie le debe a nadie",
    "Ninguém deve a ninguém",
    "Nobody owes anyone",
    "未精算の残高はありません"
  ],
  [
    "Actualizado el {fecha}",
    "Atualizado em {fecha}",
    "Updated on {fecha}",
    "更新日：{fecha}"
  ],
  [
    "Resumen de {grupo}",
    "Resumo de {grupo}",
    "Summary of {grupo}",
    "{grupo}の集計"
  ],
  [
    "No se pudo armar la imagen.",
    "Não foi possível gerar a imagem.",
    "Could not generate the image.",
    "画像を作成できませんでした。"
  ]
]
export const complementos: Record<string,{pt:string;en:string;ja:string}> = Object.fromEntries(filas.map(([es,pt,en,ja]) => [es,{pt,en,ja}]))

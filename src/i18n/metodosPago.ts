/** Efectivo y Elegí una cuenta reutilizan las traducciones existentes. */
export const metodosPago: Record<string, { pt: string; en: string; ja: string }> = {
  'Método de pago': { pt: 'Método de pagamento', en: 'Payment method', ja: '支払い方法' },
  'QR': { pt: 'QR', en: 'QR', ja: 'QRコード' },
  'Crédito': { pt: 'Crédito', en: 'Credit', ja: 'クレジットカード' },
  'Débito': { pt: 'Débito', en: 'Debit', ja: 'デビットカード' },
  'Giro': { pt: 'Transferência', en: 'Money transfer', ja: '送金' },
  'Otro': { pt: 'Outro', en: 'Other', ja: 'その他' },
  'Especificá el método de pago': { pt: 'Especifique o método de pagamento', en: 'Specify the payment method', ja: '支払い方法を入力してください' },
  'Ej.: cheque, vale o enlace de pago': { pt: 'Ex.: cheque, vale ou link de pagamento', en: 'E.g. check, voucher or payment link', ja: '例：小切手、商品券、決済リンク' },
  'Cuenta de pago': { pt: 'Conta de pagamento', en: 'Payment account', ja: '支払い口座' },
  'No hay cuentas disponibles para este método. Agregá una desde Cuentas.': { pt: 'Não há contas disponíveis para este método. Adicione uma em Contas.', en: 'No accounts are available for this method. Add one in Accounts.', ja: 'この方法に対応する口座がありません。「口座」から追加してください。' },
  'El gasto se registra en la cuenta que elijas.': { pt: 'A despesa será registrada na conta que você escolher.', en: 'The expense is recorded in the account you choose.', ja: '支出は選択した口座に記録されます。' },
  'Escribí cómo pagaste (hasta 80 caracteres).': { pt: 'Descreva como você pagou (até 80 caracteres).', en: 'Describe how you paid (up to 80 characters).', ja: '支払い方法を80文字以内で入力してください。' },
  'Método no indicado': { pt: 'Método não informado', en: 'Method not specified', ja: '方法未指定' },
  'Detalle del método de pago': { pt: 'Detalhe do método de pagamento', en: 'Payment method details', ja: '支払い方法の詳細' },
  '{cantidad} filas quedan afuera por un método de pago inválido o datos de pago incompatibles.': { pt: '{cantidad} linhas serão excluídas por método de pagamento inválido ou dados de pagamento incompatíveis.', en: '{cantidad} rows are excluded because of an invalid payment method or incompatible payment details.', ja: '支払い方法が無効、または支払い情報に整合性がないため、{cantidad}行が除外されます。' },
  'En CSV, usá efectivo, qr, credito, debito, giro u otro sólo en gastos. «otro» requiere un detalle de 1 a 80 caracteres; los demás no llevan detalle.': { pt: 'No CSV, use efectivo, qr, credito, debito, giro ou otro apenas em despesas. «otro» exige um detalhe de 1 a 80 caracteres; os demais não aceitam detalhe.', en: 'In CSV files, use efectivo, qr, credito, debito, giro or otro only for expenses. «otro» requires details of 1 to 80 characters; the others must have no details.', ja: 'CSVでは、支出にのみ efectivo、qr、credito、debito、giro、otro を使用してください。«otro» には1〜80文字の詳細が必要です。他の方法の詳細欄は空にしてください。' },
}

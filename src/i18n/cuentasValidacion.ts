export const cuentasValidacion: Record<string, { pt: string; en: string; ja: string }> = {
  'Agregá una cuenta desde la que pagar la tarjeta.': {
    pt: 'Adicione uma conta para pagar o cartão.', en: 'Add an account to pay the card from.', ja: 'カードの支払い元口座を追加してください。',
  },
  'Pago de {nombre}': { pt: 'Pagamento de {nombre}', en: 'Payment to {nombre}', ja: '{nombre}への支払い' },
  'No hay una cotización válida. Indicá cuánto sale de la cuenta.': {
    pt: 'Não há uma cotação válida. Informe quanto sai da conta.', en: 'There is no valid exchange rate. Enter the amount leaving the account.', ja: '有効な為替レートがありません。支払い元口座から出金する金額を入力してください。',
  },
  'La moneda queda fija porque esta cuenta tiene registros vinculados. Creá otra cuenta para usar una moneda diferente.': {
    pt: 'A moeda não pode ser alterada porque esta conta tem registros vinculados. Crie outra conta para usar uma moeda diferente.',
    en: 'The currency cannot be changed because this account has linked records. Create another account to use a different currency.',
    ja: 'この口座には関連する記録があるため、通貨を変更できません。別の通貨を使う場合は、新しい口座を作成してください。',
  },
  'No se pudo guardar la cuenta. Intentá de nuevo.': {
    pt: 'Não foi possível salvar a conta. Tente novamente.', en: 'Could not save the account. Try again.', ja: '口座を保存できませんでした。もう一度お試しください。',
  },
  'Comprobando los registros de esta cuenta…': {
    pt: 'Verificando os registros desta conta…', en: 'Checking this account’s records…', ja: 'この口座の記録を確認しています…',
  },
}

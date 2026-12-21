export const cuentasRevision: Record<string, { pt: string; en: string; ja: string }> = {
  'Esta cuenta tiene registros vinculados. Archivala en vez de borrarla.': {
    pt: 'Esta conta tem registros vinculados. Arquive-a em vez de excluí-la.',
    en: 'This account has linked records. Archive it instead of deleting it.',
    ja: 'この口座には関連する記録があります。削除せず、アーカイブしてください。',
  },
  'No se pudo borrar la cuenta. Intentá de nuevo.': {
    pt: 'Não foi possível excluir a conta. Tente novamente.',
    en: 'Could not delete the account. Try again.',
    ja: '口座を削除できませんでした。もう一度お試しください。',
  },
  'El saldo inicial queda fijo porque esta cuenta tiene registros. Usá Ajustar saldo para corregir el saldo de hoy.': {
    pt: 'O saldo inicial não pode ser alterado porque esta conta tem registros. Use Ajustar saldo para corrigir o saldo de hoje.',
    en: 'The opening balance cannot be changed because this account has records. Use Adjust balance to correct today’s balance.',
    ja: 'この口座には記録があるため、開始残高は変更できません。今日の残高を訂正するには「残高を調整」を使ってください。',
  },
  'El ajuste se registra con la fecha de hoy. No cambia los saldos anteriores ni cuenta como ingreso o gasto.': {
    pt: 'O ajuste é registrado com a data de hoje. Não altera os saldos anteriores nem conta como receita ou despesa.',
    en: 'The adjustment is recorded with today’s date. It does not change earlier balances or count as income or spending.',
    ja: '調整は今日の日付で記録されます。過去の残高は変わらず、収入や支出にも含まれません。',
  },
  'Fecha del ajuste': { pt: 'Data do ajuste', en: 'Adjustment date', ja: '調整日' },
  'No se pudo ajustar el saldo. Intentá de nuevo.': {
    pt: 'Não foi possível ajustar o saldo. Tente novamente.',
    en: 'Could not adjust the balance. Try again.',
    ja: '残高を調整できませんでした。もう一度お試しください。',
  },
  'La moneda de la cuenta cambió. Cerrá este ajuste y volvé a abrirlo.': {
    pt: 'A moeda da conta mudou. Feche este ajuste e abra-o novamente.',
    en: 'The account’s currency changed. Close this adjustment and reopen it.',
    ja: '口座の通貨が変更されました。この調整画面を閉じて、もう一度開いてください。',
  },
  'El saldo ya coincide. No se agregó un ajuste.': {
    pt: 'O saldo já corresponde ao valor informado. Nenhum ajuste foi adicionado.',
    en: 'The balance already matches. No adjustment was added.',
    ja: '残高はすでに一致しています。調整は追加されませんでした。',
  },
  'Ajustes anteriores': { pt: 'Ajustes anteriores', en: 'Previous adjustments', ja: '過去の残高調整' },
}

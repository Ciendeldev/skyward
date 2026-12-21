import type { Idioma } from '../i18n'

export const TEXTOS_REACCION: Record<Idioma, {
  titulo: string; inicial: string; otro: string; grupo: string; automatico: string;
  pista: string; proporcion: string; anotado: string; sinCategoria: string;
}> = {
  es: {
    titulo: 'Una pausa con el grupo', inicial: 'Elegí una categoría del gráfico. El grupo tiene algo que contar sobre ese tramo del viaje.',
    otro: 'Otra frase', grupo: 'Elegir quién comenta el gráfico', automatico: 'Todo el grupo',
    pista: 'Tocá un sector del gráfico o una categoría para escuchar al grupo.',
    proporcion: '{porcentaje} del gasto personal de {periodo}', anotado: 'Registrado en {periodo}', sinCategoria: 'Sin categoría',
  },
  pt: {
    titulo: 'Uma pausa com o grupo', inicial: 'Escolha uma categoria do gráfico. O grupo tem algo para contar sobre esse trecho da viagem.',
    otro: 'Outra frase', grupo: 'Escolher quem comenta o gráfico', automatico: 'Todo o grupo',
    pista: 'Toque em uma parte do gráfico ou em uma categoria para ouvir o grupo.',
    proporcion: '{porcentaje} dos gastos pessoais de {periodo}', anotado: 'Registrado em {periodo}', sinCategoria: 'Sem categoria',
  },
  en: {
    titulo: 'A moment with the party', inicial: 'Choose a category in the chart. The party has a story for this part of the journey.',
    otro: 'Another line', grupo: 'Choose who comments on the chart', automatico: 'The whole party',
    pista: 'Tap a chart segment or a category to hear from the party.',
    proporcion: '{porcentaje} of personal spending in {periodo}', anotado: 'Recorded in {periodo}', sinCategoria: 'Uncategorized',
  },
  ja: {
    titulo: '仲間とひと休み', inicial: 'グラフのカテゴリーを選んでください。この旅の一場面について、仲間が話してくれます。',
    otro: '別のひとこと', grupo: 'グラフについて話す仲間を選ぶ', automatico: '仲間全員',
    pista: 'グラフの区分やカテゴリーをタップすると、仲間の話が聞けます。',
    proporcion: '{periodo}の自己負担支出の{porcentaje}', anotado: '{periodo}の記録', sinCategoria: '未分類',
  },
}

export function textoReaccion(texto: string, valores: Record<string, string>): string {
  return texto.replace(/\{([^}]+)\}/g, (original, clave: string) => valores[clave] ?? original)
}

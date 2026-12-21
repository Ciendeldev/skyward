/** Entrada regional: no depende de la moneda ni ejecuta código escrito por el usuario. */
export function interpretarImporte(texto: string, locale: string): number | null {
  const entrada = texto.trim()
  if (!entrada || entrada.length > 200 || !/^[\d\s+\-*/().,]+$/.test(entrada)) return null
  const decimal = /^(es|pt)(-|$)/i.test(locale) ? ',' : '.'
  const miles = decimal === ',' ? '.' : ','
  const tokens = entrada.match(/\d[\d.,]*|[+\-*/()]/g) ?? []
  let posicion = 0
  function numero(token: string): number {
    if (!/^\d[\d.,]*$/.test(token)) throw new Error('número')
    const tieneDecimal = token.includes(decimal)
    const tieneMiles = token.includes(miles)
    let normalizado = token
    if (tieneDecimal && tieneMiles) {
      const partes = token.split(decimal)
      const grupos = partes[0].split(miles)
      if (partes.length !== 2 || !/^\d{1,2}$/.test(partes[1]) ||
        !/^\d{1,3}$/.test(grupos[0]) || grupos.slice(1).some((g) => !/^\d{3}$/.test(g))) throw new Error('formato')
      normalizado = grupos.join('') + '.' + partes[1]
    } else if (tieneDecimal) {
      const partes = token.split(decimal)
      if (partes.length !== 2 || !/^\d+$/.test(partes[0]) || !/^\d{1,2}$/.test(partes[1])) throw new Error('decimales')
      normalizado = partes.join('.')
    } else if (tieneMiles) {
      const partes = token.split(miles)
      // Los campos sin agrupación admiten ambos separadores decimales.
      if (partes.length === 2 && /^\d{1,2}$/.test(partes[1])) normalizado = partes.join('.')
      else {
        if (!/^\d{1,3}$/.test(partes[0]) || partes.slice(1).some((g) => !/^\d{3}$/.test(g))) throw new Error('agrupación')
        normalizado = partes.join('')
      }
    }
    const valor = Number(normalizado)
    if (!Number.isFinite(valor) || valor > Number.MAX_SAFE_INTEGER) throw new Error('rango')
    return valor
  }
  function primario(): number {
    const token = tokens[posicion++]
    if (token === '+') return primario()
    if (token === '-') return -primario()
    if (token === '(') {
      const valor = suma()
      if (tokens[posicion++] !== ')') throw new Error('paréntesis')
      return valor
    }
    if (!token) throw new Error('vacío')
    return numero(token)
  }
  function producto(): number {
    let valor = primario()
    while (tokens[posicion] === '*' || tokens[posicion] === '/') {
      const operador = tokens[posicion++]
      const otro = primario()
      valor = operador === '*' ? valor * otro : valor / otro
    }
    return valor
  }
  function suma(): number {
    let valor = producto()
    while (tokens[posicion] === '+' || tokens[posicion] === '-') {
      const operador = tokens[posicion++]
      const otro = producto()
      valor = operador === '+' ? valor + otro : valor - otro
    }
    return valor
  }
  try {
    if (tokens.join('') !== entrada.replace(/\s/g, '')) return null
    const valor = suma()
    return posicion === tokens.length && Number.isFinite(valor) && valor >= 0 && valor <= Number.MAX_SAFE_INTEGER / 100
      ? Math.round((valor + Number.EPSILON) * 100) / 100 : null
  } catch { return null }
}

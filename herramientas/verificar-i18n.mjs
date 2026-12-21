import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { build } from 'esbuild'

const compilado = await build({ entryPoints: ['src/i18n/catalogo.ts'], bundle: true, write: false, format: 'esm', platform: 'node' })
const { catalogo } = await import(`data:text/javascript;base64,${Buffer.from(compilado.outputFiles[0].text).toString('base64')}`)
const fallos = []
const parametros = (s) => [...new Set(s.match(/\{[\w]+\}/g) ?? [])].sort().join(',')
for (const [clave, traducciones] of Object.entries(catalogo)) {
  for (const idioma of ['pt', 'en', 'ja']) {
    if (!traducciones[idioma]?.trim()) fallos.push(`${idioma}: falta traducción de ${clave}`)
    else if (parametros(clave) !== parametros(traducciones[idioma])) fallos.push(`${idioma}: parámetros diferentes en ${clave}`)
  }
}

const archivos = (carpeta) => fs.readdirSync(carpeta, { withFileTypes: true }).flatMap((d) => {
  const ruta = path.join(carpeta, d.name)
  return d.isDirectory() ? archivos(ruta) : /\.tsx?$/.test(ruta) && !ruta.includes(`${path.sep}i18n${path.sep}`) ? [ruta] : []
})
const usadas = new Set()
for (const archivo of archivos('src')) {
  const fuente = ts.createSourceFile(archivo, fs.readFileSync(archivo, 'utf8'), ts.ScriptTarget.Latest, true)
  function revisar(n) {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['t', 'tr'].includes(n.expression.text)) {
      const argumento = n.arguments[0]
      if (argumento && ts.isStringLiteralLike(argumento)) {
        usadas.add(argumento.text)
        if (!catalogo[argumento.text]) fallos.push(`${archivo}: falta clave ${JSON.stringify(argumento.text)}`)
      }
    }
    ts.forEachChild(n, revisar)
  }
  revisar(fuente)
}
if (fallos.length) {
  console.error([...new Set(fallos)].join('\n'))
  process.exitCode = 1
} else {
  console.log(`${Object.keys(catalogo).length} claves en 3 traducciones; ${usadas.size} llamadas literales verificadas; parámetros completos.`)
}

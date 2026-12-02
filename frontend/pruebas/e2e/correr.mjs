// Recorridos en el navegador de la maqueta (rediseño del 02-12-2026).
//
// Uso: npm run build && npm run e2e
// Levanta `vite preview` sobre dist/, abre el Chrome instalado (playwright-core, canal «chrome»:
// no descarga navegadores) y recorre los casos de pruebas/e2e/casos/*.mjs con la fecha fija
// del 25-11-2026 y los datos de prueba recién sembrados. Sale con 1 si algo falla o si la página
// tira un error.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'

const AQUI = dirname(fileURLToPath(import.meta.url))
const FECHA = new Date('2026-11-25T10:00:00-03:00')
const PUERTO = 4190

const servidor = await preview({ preview: { port: PUERTO, strictPort: true, open: false }, logLevel: 'warn' })
const BASE = `http://localhost:${PUERTO}`
const navegador = await chromium.launch({ channel: 'chrome' })
const fallas = []
let total = 0

/** Una página nueva, con datos recién sembrados y sin sesión. */
async function paginaNueva(ancho = 1366, alto = 900) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-CL' })
  const pagina = await contexto.newPage()
  await pagina.clock.setFixedTime(FECHA)
  pagina.errores = []
  pagina.on('pageerror', (e) => pagina.errores.push(String(e)))
  await pagina.goto(BASE + '/ingreso')
  await pagina.evaluate(() => localStorage.clear())
  await pagina.goto(BASE + '/ingreso')
  return pagina
}

const comprobar = (ok, que) => {
  total += 1
  console.log(ok ? '  OK   ' : '  FALLA', que)
  if (!ok) fallas.push(que)
}

const herramientas = { BASE, paginaNueva, comprobar }
const casos = readdirSync(join(AQUI, 'casos')).filter((f) => f.endsWith('.mjs')).sort()
for (const archivo of casos) {
  console.log(`\n${archivo}`)
  const modulo = await import(pathToFileURL(join(AQUI, 'casos', archivo)).href)
  await modulo.default(herramientas)
}

await navegador.close()
await servidor.close()
console.log(`\n${total - fallas.length} de ${total} comprobaciones en verde`)
if (fallas.length) {
  console.log('Fallas:\n- ' + fallas.join('\n- '))
  process.exit(1)
}

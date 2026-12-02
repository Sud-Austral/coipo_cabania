// Capturas del manual de usuario (docs/manual/capturas/).
//
// Uso: npm run build && npm run manual:capturas   (o `npm run manual`: capturas y PDF)
// Levanta `vite preview` sobre dist/, recorre la maqueta con el Chrome instalado (playwright-core,
// canal «chrome»: no descarga navegadores) con la fecha fija del 25-11-2026 y los datos de prueba
// recién sembrados, y guarda una captura JPEG por pantalla. Mismo código, misma fecha, mismas
// capturas. Rediseño del 02-12-2026 (jubilados/as y otros servicios sin ingreso propio).
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const AQUI = dirname(fileURLToPath(import.meta.url))
const SALIDA = join(AQUI, '..', '..', '..', 'docs', 'manual', 'capturas')
const FECHA = new Date('2026-11-25T10:00:00-03:00')
const PUERTO = 4179
const SESION = 'reserva_veraneo_sesion_v3'
const ID = { maria: 1, paula: 2, encargada: 5, central: 6 }

const servidor = await preview({ preview: { port: PUERTO, strictPort: true, open: false }, logLevel: 'warn' })
const BASE = `http://localhost:${PUERTO}`
const navegador = await chromium.launch({ channel: 'chrome' })
const errores = []

rmSync(SALIDA, { recursive: true, force: true })
mkdirSync(SALIDA, { recursive: true })

async function paginaNueva(ancho = 1366, alto = 860) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: 'es-CL', colorScheme: 'light' })
  const p = await contexto.newPage()
  await p.clock.setFixedTime(FECHA)
  p.on('pageerror', (e) => errores.push(String(e)))
  await p.goto(BASE + '/ingreso')
  await p.evaluate(() => localStorage.clear())
  return p
}

const ir = async (p, ruta) => {
  await p.goto(BASE + ruta)
  await p.waitForLoadState('networkidle')
}

async function como(p, quien, ruta) {
  await p.evaluate(([k, id]) => localStorage.setItem(k, JSON.stringify({ id })), [SESION, ID[quien]])
  await ir(p, ruta)
}

async function capturar(p, nombre, { completa = false, elemento = null } = {}) {
  await p.waitForTimeout(400)
  const opciones = { path: join(SALIDA, `${nombre}.jpg`), type: 'jpeg', quality: 80 }
  if (elemento) await elemento.screenshot(opciones)
  else await p.screenshot({ ...opciones, fullPage: completa })
  console.log('  ', nombre)
}

const boton = (p, nombre) => p.getByRole('button', { name: nombre })

/** Llegada y salida en el calendario de la casa o de la reserva (días de diciembre de 2026). */
async function elegirNoches(p, llegada = 7, salida = 10) {
  const dia = (d) => p.getByRole('button', { name: new RegExp(`^[a-záéíóú]+ ${d} de diciembre`, 'i') }).first()
  await dia(llegada).click()
  await dia(salida).click()
}

// ---------- 1. Ingreso ----------
let p = await paginaNueva()
await ir(p, '/ingreso')
await capturar(p, '01-ingreso')
await p.getByLabel('RUT').fill('11.111.111-1')
await p.getByLabel('Nombre y apellidos').fill('María Fuentes Rojas')
await boton(p, 'Continuar').click()
await capturar(p, '02-codigo')
await ir(p, '/ingreso')
await p.getByLabel('RUT').fill('33.333.333-3')
await p.getByLabel('Nombre y apellidos').fill('Hernán Soto Valenzuela')
await boton(p, 'Continuar').click()
await capturar(p, '03-sin-ingreso')

// ---------- 2. Solicitante ----------
await como(p, 'paula', '/')
await capturar(p, '10-buscar')
await p.locator('a[href^="/casa/"]').first().click()
await p.waitForLoadState('networkidle')
await elegirNoches(p)
await capturar(p, '11-casa', { completa: false })
await boton(p, 'Reservar estas fechas').click()
await capturar(p, '12-quienes')
await boton(p, 'Continuar').click()
await p.getByRole('radio', { name: /Descuento por planilla/ }).click()
await capturar(p, '13-pago', { completa: true })
await p.getByRole('checkbox', { name: /Autorizo el descuento/ }).check()
await p.getByRole('checkbox', { name: /Conozco y acepto/ }).check()
await boton(p, 'Confirmar reserva').click()
await p.waitForURL(/\/reserva\//)
await capturar(p, '14-comprobante')
await como(p, 'maria', '/mis-reservas')
await capturar(p, '15-mis-reservas')
await como(p, 'paula', '/sorteo')
await capturar(p, '16-sorteo')

// ---------- 3. Encargada regional ----------
p = await paginaNueva()
await como(p, 'encargada', '/encargada')
await capturar(p, '20-encargada-inicio')
await ir(p, '/encargada/reservas')
await capturar(p, '21-encargada-reservas')
await p.locator('tbody tr').first().locator('button').first().click()
await capturar(p, '22-detalle-reserva')
await ir(p, '/encargada/inventario')
await capturar(p, '23-inventario')

// Reserva asistida de un jubilado/a.
await ir(p, '/gestion/reservar')
await p.getByLabel('RUT de la persona').fill('33.333.333-3')
await boton(p, 'Buscar en la nómina').click()
await p.getByLabel('Casa').selectOption({ index: 1 })
await capturar(p, '30-asistida-persona')
await boton(p, 'Ver calendario y reservar').click()
await elegirNoches(p, 14, 17)
await boton(p, 'Continuar').click()
await boton(p, 'Continuar').click()
await p.getByRole('radio', { name: /Transferencia electrónica/ }).click()
await boton(p, 'Entendido, cerrar').click()
await p.getByRole('radio', { name: 'Por teléfono' }).check()
await p.getByLabel('Tipo de respaldo').selectOption('correo')
await p.getByLabel('Referencia').fill('Correo del 24-11, asunto «Reserva de verano»')
await p.getByRole('checkbox', { name: /me pidió esta reserva/ }).check()
await p.getByRole('heading', { name: 'Cómo le pidió la reserva' }).scrollIntoViewIfNeeded()
await capturar(p, '31-asistida-formalizacion', { elemento: p.getByRole('heading', { name: 'Cómo le pidió la reserva' }).locator('xpath=..') })
await boton(p, 'Confirmar reserva').click()
await p.waitForURL(/\/gestion\/reserva\//)
await capturar(p, '32-asistida-comprobante', { completa: true })
const gestion = p.getByRole('region', { name: 'Gestionar a nombre de la persona' })
await gestion.getByRole('button', { name: 'Desistir a su nombre' }).click()
await gestion.getByRole('radio', { name: 'Por correo' }).check()
await capturar(p, '33-desistir', { elemento: gestion.locator('xpath=..') })

// Postulación asistida al sorteo.
await ir(p, '/gestion/postular')
await p.getByLabel('RUT del afiliado/a jubilado/a').fill('33.333.333-3')
await boton(p, 'Buscar en la nómina').click()
await capturar(p, '34-postular-jubilado')
await ir(p, '/gestion/ingresadas')
await capturar(p, '35-ingresadas')

// ---------- 4. Oficina Central ----------
p = await paginaNueva()
await como(p, 'central', '/central')
await capturar(p, '40-central-inicio')
await ir(p, '/central/cobros')
await capturar(p, '41-cobros')
await ir(p, '/central/casas')
await capturar(p, '42-casas')
await ir(p, '/central/sorteo')
await capturar(p, '43-temporadas')
await ir(p, '/central/dashboard')
const panel = p.getByRole('heading', { name: 'Reservas asistidas' }).locator('xpath=ancestor::section[1]')
await panel.scrollIntoViewIfNeeded()
await capturar(p, '44-dashboard-asistidas', { elemento: panel })
await ir(p, '/central/dashboard')
await capturar(p, '45-dashboard')

// ---------- 5. Vista celular ----------
p = await paginaNueva(390, 844)
await como(p, 'encargada', '/gestion/reservar')
await capturar(p, '50-celular-asistida')

await navegador.close()
await servidor.close()
if (errores.length) {
  console.error('Errores de página:\n' + errores.join('\n'))
  process.exit(1)
}

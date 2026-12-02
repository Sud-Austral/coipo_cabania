// Etapa 5 · Tableros: «Ingresadas por mí» y el conteo de reservas asistidas en el Dashboard.
import { PERSONAS, ingresar } from '../ayudas.mjs'

const anchoSobrante = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

export default async function ({ BASE, paginaNueva, comprobar }) {
  const p = await paginaNueva(390, 844)
  await ingresar(p, PERSONAS.encargada.rut, PERSONAS.encargada.nombre)
  comprobar(await p.getByRole('link', { name: 'Ingresadas por mí' }).isVisible(), 'la encargada tiene «Ingresadas por mí» en el menú')
  await p.getByRole('link', { name: 'Ingresadas por mí' }).click()
  const filas = p.locator('main ul').first().locator('li')
  const n = await filas.count()
  comprobar(n > 0, 'lista las reservas que ingresó')
  comprobar(await p.getByText(/pedida por teléfono · ingresada el/).first().isVisible(), 'cada reserva dice cómo se pidió y cuándo se ingresó')
  comprobar((await anchoSobrante(p)) <= 0, '«Ingresadas por mí» cabe en 390 px')
  await filas.first().locator('a').click()
  await p.waitForURL(/\/gestion\/reserva\//)
  comprobar(await p.getByRole('region', { name: 'Gestionar a nombre de la persona' }).isVisible(), 'desde la lista se abre la reserva para gestionarla')
  comprobar(p.errores.length === 0, 'ingresadas: sin errores de página')

  const q = await paginaNueva()
  await ingresar(q, PERSONAS.central.rut, PERSONAS.central.nombre)
  await q.goto(BASE + '/central/dashboard')
  const panel = q.getByRole('heading', { name: 'Reservas asistidas' })
  comprobar(await panel.isVisible(), 'el Dashboard tiene el panel de reservas asistidas')
  comprobar(await q.getByText(/Ingresadas por un encargado en el período: \d+/).isVisible(), 'muestra cuántas reservas se ingresaron asistidas')
  comprobar(await q.getByRole('heading', { name: 'Por calidad de la persona' }).isVisible(), 'las cuenta por calidad')
  comprobar(await q.getByRole('heading', { name: 'Por encargado' }).isVisible(), 'las cuenta por encargado')
  comprobar(await q.getByRole('listitem', { name: /Carolina Núñez Vidal: \d+/ }).isVisible(), 'aparece la encargada de prueba con su número')
  comprobar(await q.getByRole('listitem', { name: /Patricia Herrera Muñoz: \d+/ }).isVisible(), 'en todo el país aparece también Oficina Central')
  await q.getByLabel('Región').selectOption('05')
  comprobar(!(await q.getByRole('listitem', { name: /Patricia Herrera Muñoz: \d+/ }).isVisible()), 'filtrado por Valparaíso, solo cuenta las de casas de esa región')
  comprobar(q.errores.length === 0, 'dashboard: sin errores de página')
}

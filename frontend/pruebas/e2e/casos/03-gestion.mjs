// Etapa 3 · Gestión posterior: el encargado reenvía, desiste a nombre de la persona y registra
// el acta firmada; todo queda en el historial.
import { PERSONAS, ingresar } from '../ayudas.mjs'

const anchoSobrante = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** La encargada registra una reserva asistida de un jubilado/a y queda en su comprobante. */
async function reservaDeJubilado(p, BASE) {
  await p.goto(BASE + '/gestion/reservar')
  await p.getByLabel('RUT de la persona').fill(PERSONAS.jubilado.rut)
  await p.getByRole('button', { name: 'Buscar en la nómina' }).click()
  await p.getByLabel('Casa').selectOption({ index: 1 })
  await p.getByRole('button', { name: 'Ver calendario y reservar' }).click()
  await p.locator('button[aria-pressed]:enabled').first().click()
  await p.locator('button[aria-pressed="false"]:enabled').first().click()
  await p.getByRole('button', { name: 'Continuar' }).click()
  await p.getByRole('button', { name: 'Continuar' }).click()
  await p.getByRole('radio', { name: /Transferencia electrónica/ }).click()
  await p.getByRole('button', { name: 'Entendido, cerrar' }).click()
  await p.getByRole('radio', { name: 'Por teléfono' }).check()
  await p.getByLabel('Tipo de respaldo').selectOption('correo')
  await p.getByLabel('Referencia').fill('Correo del 24-11, asunto Reserva')
  await p.getByRole('checkbox', { name: /me pidió esta reserva/ }).check()
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  await p.waitForURL(/\/gestion\/reserva\//)
}

export default async function ({ BASE, paginaNueva, comprobar }) {
  const p = await paginaNueva(390, 844)
  await ingresar(p, PERSONAS.encargada.rut, PERSONAS.encargada.nombre)
  await reservaDeJubilado(p, BASE)
  const gestion = p.getByRole('region', { name: 'Gestionar a nombre de la persona' })
  comprobar(await gestion.isVisible(), 'el comprobante ofrece gestionar a nombre de la persona')
  comprobar(await p.getByText(/la ingresó Carolina Núñez Vidal \(encargada regional\); la persona la pidió por teléfono/).isVisible(), 'el historial dice quién la ingresó y por qué vía')
  comprobar(await p.getByText(/Respaldo: Correo de la persona: Correo del 24-11/).isVisible(), 'el historial muestra el respaldo')

  // Reenviar
  await gestion.getByRole('button', { name: 'Reenviar' }).click()
  const opciones = await gestion.getByLabel('¿Qué reenviar?').locator('option').allInnerTexts()
  comprobar(opciones.join('|') === 'Comprobante de reserva|Datos para la transferencia', 'por confirmar y sin acta: se reenvía el comprobante o los datos para transferir')
  await gestion.getByLabel('¿Qué reenviar?').selectOption('transferencia')
  await gestion.getByRole('button', { name: 'Reenviar' }).last().click()
  comprobar(await p.getByText(/Reenvío: datos para la transferencia a hsoto/).isVisible(), 'el reenvío queda en el historial')

  // Desistir a su nombre
  await gestion.getByRole('button', { name: 'Desistir a su nombre' }).click()
  comprobar(await gestion.getByText(/se cobra la estadía completa/).isVisible(), 'a pocos días de la llegada se advierte el cobro de la estadía')
  comprobar((await anchoSobrante(p)) <= 0, 'el panel de gestión cabe en 390 px')
  await gestion.getByRole('button', { name: 'Confirmar desistimiento' }).click()
  comprobar(await gestion.getByText('Indique por qué vía le pidió desistir.').isVisible(), 'desistir pide la vía')
  await gestion.getByRole('radio', { name: 'Por correo' }).check()
  await gestion.getByRole('button', { name: 'Confirmar desistimiento' }).click()
  comprobar(await p.getByText(/Reserva desistida a nombre de Hernán Soto Valenzuela: cargo de \$/).isVisible(), 'queda desistida con su cargo')
  comprobar(await p.getByText(/Aviso de desistimiento con cargo de .*por correo; registró Carolina/).isVisible(), 'el desistimiento queda en el historial con vía y quién')
  comprobar(!(await gestion.getByRole('button', { name: 'Desistir a su nombre' }).isVisible()), 'una reserva desistida ya no se puede desistir')
  comprobar(p.errores.length === 0, 'reenviar y desistir: sin errores de página')

  // Acta firmada, desde «Reservas de la región»
  const q = await paginaNueva()
  await ingresar(q, PERSONAS.encargada.rut, PERSONAS.encargada.nombre)
  await q.goto(BASE + '/encargada/reservas')
  await q.getByRole('tab', { name: /Finalizada/ }).click()
  const filas = q.locator('tbody tr')
  let encontrada = false
  for (let i = 0; i < Math.min(await filas.count(), 15) && !encontrada; i++) {
    await filas.nth(i).locator('button').first().click()
    const boton = q.getByRole('button', { name: 'Registrar acta firmada' })
    if (await boton.isVisible()) {
      encontrada = true
      await boton.click()
      await q.getByRole('button', { name: 'Registrar', exact: true }).click()
    } else await q.getByRole('button', { name: 'Cerrar', exact: true }).click()
  }
  comprobar(encontrada, 'una estadía terminada de la región ofrece registrar el acta firmada')
  comprobar(await q.getByText(/Se registró la recepción del acta firmada/).isVisible(), 'se confirma el registro del acta firmada')
  comprobar(await q.getByText(/Carolina Núñez Vidal registró el acta firmada, recibida el/).isVisible(), 'el acta firmada queda en el historial con quién la recibió')
  comprobar(q.errores.length === 0, 'acta firmada: sin errores de página')
}

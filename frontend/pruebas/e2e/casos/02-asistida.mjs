// Etapa 2 · Reserva asistida: vía en toda reserva; respaldo y «por confirmar» sin enlace de
// aceptación para jubilados/as y otros servicios; el personal de CONAF sigue igual.
import { PERSONAS, ingresar } from '../ayudas.mjs'

/** Desde «Reservar para otra persona», con la persona ya elegida: casa, noches y datos del grupo. */
async function hastaElPago(p) {
  await p.getByLabel('Casa').selectOption({ index: 1 })
  await p.getByRole('button', { name: 'Ver calendario y reservar' }).click()
  // Primera noche disponible y la siguiente como salida.
  await p.locator('button[aria-pressed]:enabled').first().click()
  await p.locator('button[aria-pressed="false"]:enabled').first().click()
  await p.getByRole('button', { name: 'Continuar' }).click()
  await p.getByRole('button', { name: 'Continuar' }).click()
}

async function elegirTransferencia(p) {
  await p.getByRole('radio', { name: /Transferencia electrónica/ }).click()
  await p.getByRole('button', { name: 'Entendido, cerrar' }).click()
}

const anchoSobrante = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

export default async function ({ BASE, paginaNueva, comprobar }) {
  // --- Jubilado/a, en el celular ---
  let p = await paginaNueva(390, 844)
  await ingresar(p, PERSONAS.encargada.rut, PERSONAS.encargada.nombre)
  await p.goto(BASE + '/gestion/reservar')
  await p.getByLabel('RUT de la persona').fill(PERSONAS.jubilado.rut)
  await p.getByRole('button', { name: 'Buscar en la nómina' }).click()
  comprobar(await p.getByText('Hernán Soto Valenzuela').isVisible(), 'la encargada encuentra al jubilado por RUT')
  await hastaElPago(p)
  comprobar(await p.getByText(/Por ser afiliado\/a jubilado\/a, paga por transferencia/).isVisible(), 'jubilado: el pago es por transferencia, dicho en tercera persona')
  comprobar(!(await p.getByRole('radio', { name: /Descuento por planilla/ }).isVisible()), 'jubilado: sin planilla')
  comprobar(await p.getByText('Cómo le pidió la reserva').isVisible(), 'aparece la formalización')
  comprobar(await p.getByLabel('Tipo de respaldo').isVisible(), 'jubilado: se pide el respaldo')
  await elegirTransferencia(p)
  await p.getByRole('checkbox', { name: /me pidió esta reserva/ }).check()
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  comprobar(await p.getByText('Indique por qué vía se lo pidió la persona.').isVisible(), 'sin vía no se puede confirmar')
  comprobar(await p.getByText('Indique el tipo de respaldo.').isVisible(), 'sin respaldo no se puede confirmar (jubilado)')
  comprobar((await anchoSobrante(p)) <= 0, 'la formalización cabe en 390 px sin desplazamiento lateral')
  await p.getByRole('radio', { name: 'Por teléfono' }).check()
  await p.getByLabel('Tipo de respaldo').selectOption('correo')
  await p.getByLabel('Referencia').fill('Correo del 24-11, asunto Reserva de verano')
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  await p.waitForURL(/\/gestion\/reserva\//)
  const textoJubilado = await p.locator('main').innerText()
  comprobar(/Reserva por confirmar a nombre de Hernán Soto Valenzuela/.test(textoJubilado), 'jubilado: queda por confirmar')
  comprobar(!/enlace para aceptar/.test(textoJubilado), 'jubilado: no se menciona enlace de aceptación')
  comprobar(/vía: por teléfono/.test(textoJubilado), 'el comprobante registra la vía')
  comprobar(/Respaldo de la solicitud/.test(textoJubilado) && /Reserva de verano/.test(textoJubilado), 'el comprobante muestra el respaldo a quien gestiona')
  comprobar(p.errores.length === 0, 'jubilado asistido: sin errores de página')

  // --- Otro servicio público, con la vía «otra» ---
  p = await paginaNueva()
  await ingresar(p, PERSONAS.central.rut, PERSONAS.central.nombre)
  await p.goto(BASE + '/gestion/reservar')
  await p.getByRole('radio', { name: /otro servicio público/ }).click()
  await p.getByRole('button', { name: /Maqueta: completar con datos de prueba/ }).click()
  await p.getByRole('button', { name: 'Continuar' }).click()
  comprobar(await p.getByText(/solo puede reservar fechas dentro de los próximos 15 días/).isVisible(), 'otro servicio: se advierte el límite de 15 días')
  await hastaElPago(p)
  await elegirTransferencia(p)
  await p.getByRole('radio', { name: 'Otra' }).check()
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  comprobar(await p.getByText('Indique cuál fue la vía.').isVisible(), '«otra» pide decir cuál')
  await p.getByLabel('¿Cuál?').fill('Oficio del servicio')
  await p.getByLabel('Tipo de respaldo').selectOption('formulario')
  await p.getByLabel('Referencia').fill('Formulario firmado el 24-11')
  await p.getByRole('checkbox', { name: /me pidió esta reserva/ }).check()
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  await p.waitForURL(/\/gestion\/reserva\//)
  const textoExterno = await p.locator('main').innerText()
  comprobar(/Reserva por confirmar a nombre de Andrea Molina Pizarro/.test(textoExterno) && !/enlace para aceptar/.test(textoExterno), 'otro servicio: por confirmar y sin enlace')
  comprobar(/vía: oficio del servicio/.test(textoExterno), 'la vía «otra» queda con su detalle')
  comprobar(p.errores.length === 0, 'otro servicio asistido: sin errores de página')

  // --- Afiliada de CONAF: no se pide respaldo y sigue el enlace de aceptación ---
  p = await paginaNueva()
  await ingresar(p, PERSONAS.encargada.rut, PERSONAS.encargada.nombre)
  await p.goto(BASE + '/gestion/reservar')
  await p.getByLabel('RUT de la persona').fill(PERSONAS.plazoFijo.rut)
  await p.getByRole('button', { name: 'Buscar en la nómina' }).click()
  await hastaElPago(p)
  comprobar(await p.getByText('Cómo le pidió la reserva').isVisible(), 'personal de CONAF: también se registra la vía')
  comprobar(!(await p.getByLabel('Tipo de respaldo').isVisible()), 'personal de CONAF: no se pide respaldo')
  await p.getByRole('radio', { name: /Descuento por planilla/ }).click()
  await p.getByRole('radio', { name: 'En persona' }).check()
  await p.getByRole('checkbox', { name: /me pidió esta reserva/ }).check()
  await p.getByRole('button', { name: 'Confirmar reserva' }).click()
  await p.waitForURL(/\/gestion\/reserva\//)
  const textoAfiliada = await p.locator('main').innerText()
  comprobar(/Reserva confirmada a nombre de Paula Ortiz Cárcamo/.test(textoAfiliada), 'plazo fijo con planilla: confirmada al instante')
  comprobar(/enlace para aceptar el reglamento y autorizar el descuento/.test(textoAfiliada), 'personal de CONAF: recibe el enlace para aceptar y autorizar')
  comprobar(/vía: en persona/.test(textoAfiliada), 'la vía queda en el comprobante')
  comprobar(p.errores.length === 0, 'afiliada asistida: sin errores de página')
}

// Etapa 4 · Sorteo: el encargado postula a nombre de un jubilado/a y retira su postulación. La
// respuesta a una oferta y las vacantes de otro servicio están en pruebas/unitarias.
import { PERSONAS, ingresar } from '../ayudas.mjs'

const anchoSobrante = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function buscar(p, rut) {
  await p.getByLabel('RUT del afiliado/a jubilado/a').fill(rut)
  await p.getByRole('button', { name: 'Buscar en la nómina' }).click()
}

export default async function ({ BASE, paginaNueva, comprobar }) {
  const p = await paginaNueva(390, 844)
  await ingresar(p, PERSONAS.encargada.rut, PERSONAS.encargada.nombre)
  comprobar(await p.getByRole('link', { name: 'Postular al sorteo por un jubilado/a' }).isVisible(), 'el inicio de la encargada ofrece postular por un jubilado/a')
  await p.getByRole('link', { name: 'Postular al sorteo por un jubilado/a' }).click()

  await buscar(p, PERSONAS.afiliada.rut)
  comprobar(await p.getByText(/es personal de CONAF: postula por su cuenta/).isVisible(), 'el personal de CONAF no se postula por esta vía')

  await buscar(p, PERSONAS.jubilado.rut)
  comprobar(await p.getByText(/Postulación P-V27-\d{4}/).isVisible(), 'muestra la postulación vigente del jubilado')
  comprobar(await p.getByText(/La ingresó .*; la persona la pidió por teléfono/).isVisible(), 'la postulación de prueba aparece ingresada por un encargado')

  await p.getByRole('button', { name: 'Retirar a su nombre' }).click()
  await p.getByRole('button', { name: 'Confirmar retiro' }).click()
  comprobar(await p.getByText('Indique la vía.').isVisible(), 'retirar pide la vía')
  await p.getByRole('radio', { name: 'Por teléfono' }).check()
  await p.getByRole('button', { name: 'Confirmar retiro' }).click()
  comprobar(await p.getByText(/Postulación retirada/).isVisible(), 'la postulación queda retirada y se avisa')

  // Vuelve a postular, ahora a otro turno.
  comprobar(await p.getByText('Postula a nombre de').isVisible(), 'aparece el formulario para postular a su nombre')
  await p.getByLabel('Casa').selectOption({ index: 1 })
  await p.getByRole('radio', { name: /Sin postulantes|postulante/ }).first().click()
  comprobar(!(await p.getByRole('radio', { name: /Descuento por planilla/ }).isVisible()), 'jubilado/a: sin planilla en el sorteo')
  await p.getByRole('button', { name: 'Enviar postulación' }).click()
  comprobar(await p.getByText('Indique por qué vía se lo pidió la persona.').isVisible(), 'postular pide la vía')
  comprobar(await p.getByText('Indique el tipo de respaldo.').isVisible(), 'postular pide el respaldo')
  comprobar((await anchoSobrante(p)) <= 0, 'el formulario cabe en 390 px')
  await p.getByRole('radio', { name: 'Por correo' }).check()
  await p.getByLabel('Tipo de respaldo').selectOption('correo')
  await p.getByLabel('Referencia').fill('Correo del 24-11, asunto Postulación verano')
  await p.getByRole('checkbox', { name: /me pidió postular/ }).check()
  await p.getByRole('button', { name: 'Enviar postulación' }).click()
  comprobar(await p.getByText(/Postulación P-V27-\d{4} registrada/).isVisible(), 'la postulación queda registrada')
  comprobar(await p.getByText(/La ingresó Carolina Núñez Vidal; la persona la pidió por correo/).isVisible(), 'la nueva postulación dice quién la ingresó y por qué vía')
  comprobar(p.errores.length === 0, 'postulación asistida: sin errores de página')

  // El jubilado/a no tiene acceso a «Temporadas»; el personal de CONAF sigue postulando solo.
  const q = await paginaNueva()
  await ingresar(q, PERSONAS.plazoFijo.rut, PERSONAS.plazoFijo.nombre)
  await q.goto(BASE + '/sorteo')
  comprobar(await q.getByRole('button', { name: 'Enviar postulación' }).isVisible(), 'el personal de CONAF sigue postulando por su cuenta')
  comprobar(!(await q.getByText('Cómo le pidió postular').isVisible()), 'sin formalización cuando postula la persona misma')
}

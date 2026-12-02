// Etapa 1 · Ingreso: solo personal de CONAF y perfiles de Bienestar; jubilados/as y otros
// servicios reciben el mismo mensaje genérico que un RUT desconocido.
import { PERSONAS, ingresar } from '../ayudas.mjs'

const GENERICO = /No encontramos a una persona con ese RUT y ese nombre/

export default async function ({ paginaNueva, comprobar }) {
  let p = await paginaNueva()
  comprobar(!(await p.getByText('¿Es usted funcionario/a de CONAF?').isVisible()), 'ya no se pregunta si es de CONAF')
  comprobar(!(await p.getByRole('button', { name: 'Jubilado' }).isVisible()), 'sin acceso rápido de jubilado')
  comprobar(!(await p.getByRole('button', { name: 'Otro servicio público' }).isVisible()), 'sin acceso rápido de otro servicio')

  const entroJubilado = await ingresar(p, PERSONAS.jubilado.rut, PERSONAS.jubilado.nombre)
  const textoJubilado = await p.getByText(GENERICO).innerText().catch(() => '')
  comprobar(!entroJubilado && GENERICO.test(textoJubilado), 'un jubilado/a no llega al código y ve el mensaje genérico')

  await p.goto(p.url())
  const entroExterno = await ingresar(p, '99.999.999-9', 'Andrea Molina Pizarro')
  const textoExterno = await p.getByText(GENERICO).innerText().catch(() => '')
  comprobar(!entroExterno && textoExterno === textoJubilado, 'un RUT fuera de la nómina ve exactamente el mismo mensaje')

  await p.goto(p.url())
  const entroOtroNombre = await ingresar(p, PERSONAS.afiliada.rut, 'Otra Persona Cualquiera')
  comprobar(!entroOtroNombre && (await p.getByText(GENERICO).isVisible()), 'un nombre que no coincide ve el mismo mensaje')
  comprobar(p.errores.length === 0, 'sin errores de página en el ingreso rechazado')

  for (const [quien, destino, texto] of [
    ['afiliada', '/', /Hola, María/],
    ['plazoFijo', '/', /Hola, Paula/],
    ['noAfiliado', '/', /Hola, Jorge/],
    ['encargada', '/encargada', /Región de/],
    ['central', '/central', /Panel nacional/],
  ]) {
    p = await paginaNueva()
    await ingresar(p, PERSONAS[quien].rut, PERSONAS[quien].nombre)
    const enDestino = new URL(p.url()).pathname === destino
    comprobar(enDestino && (await p.getByText(texto).first().isVisible()), `${quien} ingresa y llega a ${destino}`)
    comprobar(p.errores.length === 0, `${quien}: sin errores de página`)
  }

  // Una sesión de jubilado/a guardada antes del cambio no conserva el acceso.
  p = await paginaNueva()
  await p.evaluate(() => localStorage.setItem('reserva_veraneo_sesion_v3', JSON.stringify({ id: 3 })))
  await p.goto(p.url().replace('/ingreso', '/mis-reservas'))
  await p.waitForTimeout(400)
  comprobar(new URL(p.url()).pathname === '/ingreso', 'una sesión de jubilado/a guardada vuelve al ingreso')
}

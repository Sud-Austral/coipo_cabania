// Pasos que comparten los recorridos.

/** Ingresa con RUT y nombre; si el sistema pide el código, lo copia del aviso de la maqueta. */
export async function ingresar(pagina, rut, nombre) {
  await pagina.getByLabel('RUT').fill(rut)
  await pagina.getByLabel('Nombre y apellidos').fill(nombre)
  await pagina.getByRole('button', { name: 'Continuar' }).click()
  const aviso = pagina.locator('#codigo-demo strong')
  if (!(await aviso.isVisible({ timeout: 1500 }).catch(() => false))) return false
  await pagina.getByLabel('Código').fill(await aviso.innerText())
  await pagina.getByRole('button', { name: 'Ingresar' }).click()
  await pagina.waitForTimeout(400)
  return true
}

/** Las personas de la nómina de demostración (datos/usuarios.js). */
export const PERSONAS = {
  afiliada: { rut: '11.111.111-1', nombre: 'María Fuentes Rojas' },
  plazoFijo: { rut: '22.222.222-2', nombre: 'Paula Ortiz Cárcamo' },
  jubilado: { rut: '33.333.333-3', nombre: 'Hernán Soto Valenzuela' },
  noAfiliado: { rut: '44.444.444-4', nombre: 'Jorge Pavez Contreras' },
  encargada: { rut: '55.555.555-5', nombre: 'Carolina Núñez Vidal' },
  central: { rut: '66.666.666-6', nombre: 'Patricia Herrera Muñoz' },
}

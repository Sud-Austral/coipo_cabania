// Quién puede ingresar (rediseño del 02-12-2026). Con la nómina de demostración de la maqueta.
// Correr: npm test  (node --test, sin dependencias)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MENSAJE_SIN_INGRESO, resolverIngreso } from '../../src/lib/ingreso.js'
import { NOMINA, buscarEnNomina, nombreCoincide } from '../../src/datos/usuarios.js'

const intentar = (rut, nombre) => resolverIngreso({ rut, nombre }, buscarEnNomina, nombreCoincide)
const persona = (calidad, perfil = 'solicitante') => NOMINA.find((p) => p.calidad === calidad && p.perfil === perfil)

test('ingresan las tres calidades del personal de CONAF', () => {
  const afiliada = persona('afiliado')
  const plazoFijo = NOMINA.find((p) => p.perfil === 'solicitante' && p.plazo_fijo)
  const noAfiliado = persona('no_afiliado')
  for (const p of [afiliada, plazoFijo, noAfiliado]) assert.equal(intentar(p.rut, p.nombre).persona?.id, p.id, p.nombre)
})

test('ingresan los perfiles de Bienestar y la UIA', () => {
  for (const perfil of ['encargada', 'central', 'uia']) {
    const p = NOMINA.find((x) => x.perfil === perfil)
    assert.equal(intentar(p.rut, p.nombre).persona?.perfil, perfil)
  }
})

test('un jubilado/a de la nómina no ingresa, y recibe el mensaje genérico', () => {
  const jubilado = persona('jubilado')
  assert.deepEqual(intentar(jubilado.rut, jubilado.nombre), { error: MENSAJE_SIN_INGRESO })
})

test('un RUT fuera de la nómina (otro servicio, o cualquiera) recibe el mismo mensaje', () => {
  assert.deepEqual(intentar('99.999.999-9', 'Andrea Molina Pizarro'), { error: MENSAJE_SIN_INGRESO })
})

test('un nombre que no coincide recibe el mismo mensaje: no revela que el RUT existe', () => {
  const afiliada = persona('afiliado')
  assert.deepEqual(intentar(afiliada.rut, 'Otra Persona Cualquiera'), { error: MENSAJE_SIN_INGRESO })
})

test('el mensaje orienta al encargado regional sin nombrar a nadie', () => {
  assert.match(MENSAJE_SIN_INGRESO, /encargado regional de Bienestar/)
  for (const p of NOMINA) assert.ok(!MENSAJE_SIN_INGRESO.includes(p.nombre))
})
